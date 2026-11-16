## 背景与已确认约束

- 日期为2026-11-10，线上后端版本1.0.1。
- 当前服务器43.142.59.122具备4核CPU、约3.6GiB内存、约50GiB剩余磁盘。
- 当前数据库为D1，应用通过HTTP网关调用。已有39张应用表和2张平台/迁移表。
- 用户确认先采用同机主从，并预留异机复制。
- PC与小程序共用账号、作品、客户、档期、选片和消息等业务实体。
- 媒体文件与异机备份使用腾讯COS，生命周期管理覆盖反馈图片。
- 本次设计同时处理数据访问路径与业务模型。本文中的目标参数和性能指标属于待压测验证的起始值。

## 目标与验收边界

项目生产访问、构建、测试、迁移、定时任务与恢复流程统一使用本机PostgreSQL和Redis。项目专属Cloudflare资源在迁移验收后退出。共享账号和共享DNS区域的操作边界由资源清单逐项限定。

同机部署覆盖容器故障恢复、主从复制、有限读分流和迁移至异机的准备。整台主机或共享磁盘故障通过异机备份恢复。同机主从具备共同故障域。

## 1. Compose拓扑

```text
微信小程序 / PC
        |
      Nginx
        |
  +-----+-----+
  |           |
API-1       API-2
  |           |
  +-----+-----+
        |
        +-- PostgreSQL primary  写入、鉴权、强一致读取
        |          |
        |          +-- WAL streaming --> PostgreSQL replica
        |                                   只读统计、受控展示查询
        +-- Redis state  限流、登录过程、上传票据
        +-- Redis cache  可重建的展示缓存

Worker -- PostgreSQL primary -- 通知、订阅额度、业务任务
Backup -- 基础备份与WAL归档 --> 腾讯COS
```

Compose服务定义为 `postgres-primary`、`postgres-replica`、`redis-state`、`redis-cache`、`api-1`、`api-2`、`worker`、`backup`、`ingress`。主从角色使用独立连接配置，应用通过读写路由明确选择连接池。

数据库与Redis加入内部数据网络。公网流量经Nginx的80/443进入。复制、迁移、应用读写、只读统计分别使用最小权限数据库角色。密码由宿主机受限文件提供给Compose secrets，应用读取文件内容。

### 物理数据路径

| 服务 | 宿主机绑定源 | 容器内目标 |
|---|---|---|
| 主库 | `/opt/onefolio/data/postgres-primary` | `/var/lib/postgresql` |
| 从库 | `/opt/onefolio/data/postgres-replica` | `/var/lib/postgresql` |
| 状态Redis | `/opt/onefolio/data/redis-state` | `/data` |
| 缓存Redis | `/opt/onefolio/data/redis-cache` | `/data` |
| 本机备份暂存 | `/opt/onefolio/backups/postgres` | `/backups` |
| 运行配置 | `/opt/onefolio/deploy/data-platform` | 对应配置路径，只读 |
| 密码文件 | `/opt/onefolio/deploy/secrets` | `/run/secrets`，只读 |

选择PostgreSQL18受支持版本，实施时固定补丁版本和镜像digest。官方镜像的PGDATA采用版本化子目录 `/var/lib/postgresql/18/docker`，因此主库实际数据文件位于 `/opt/onefolio/data/postgres-primary/18/docker`，从库位于独立路径。实施时核对镜像运行UID并设置目录所有权，目录权限按0700配置。

容器重建与Compose服务停止使用宿主机已有数据目录。初始化流程先校验PG_VERSION、数据目录归属和集群标识，主从引导脚本按空目录和已有目录分别处理。

### 起始资源预算

| 服务 | 容器内存上限 | 主要起始参数 |
|---|---:|---|
| 主库 | 768MiB | shared_buffers=128MiB，work_mem=2MiB，max_connections=30 |
| 从库 | 512MiB | shared_buffers=64MiB，work_mem=2MiB，max_connections=30 |
| API-1、API-2 | 每个320MiB | 每实例主库池4连接、从库池2连接 |
| Redis state | 256MiB | maxmemory=128MiB，noeviction，AOF everysec |
| Redis cache | 128MiB | maxmemory=64MiB，allkeys-lru，使用TTL |
| Worker | 128MiB | 主库池2连接，任务并发按业务限制 |
| Nginx | 合计约128MiB | 入口与内部代理 |

常驻服务的配置上限合计约2.5GiB，其他内存供系统、Docker、页缓存和备份峰值使用。备份安排在低峰，并结合实测调整资源上限。镜像拉取、AOF重写和主从初次同步纳入峰值验证。

## 2. 主从复制与切换

采用物理流复制、独立复制账号和复制槽。主从使用同一PostgreSQL大版本与经过验证的镜像。起始设置为异步复制，主库保留本地提交刷盘。

- 从库的max_connections及其他热备共享内存相关参数保持大于或等于主库配置。

- 起始配置采用 `wal_level=replica`、`max_wal_senders=4`、`max_replication_slots=4`、`max_slot_wal_keep_size=1GB`、`wal_keep_size=256MB`。
- 通过基础备份建立从库，写入standby.signal和复制连接配置。
- 启动验收检查主库 `pg_is_in_recovery()=false`、从库 `pg_is_in_recovery()=true`、复制处于streaming及LSN持续推进。
- 采集发送、刷盘、重放LSN，监测复制槽保留WAL、磁盘空间与断链时间。
- 起始副本路由阈值设为延迟2秒、未重放WAL 16MiB，任一超限或采样失效均回主库。阈值需压测调整。
- 计划切换先冻结写入、暂停Worker、排空连接，等待从库重放到主库确认的LSN，再隔离旧主库并提升从库。
- 旧主库恢复时按新时间线执行pg_rewind或重新基础备份，作为从库加入。
- 异步复制存在尚未复制事务的恢复边界。主库故障且无法核对提交位置时，升主流程输出待恢复范围，由操作人员处理数据边界。
- 异机扩展时将从库Compose及数据路径迁到新主机，通过受限内网/VPN和TLS建立复制，并重新验证延迟、吞吐和切换流程。

### 读写分流规则

| 读取或操作 | 路由 |
|---|---|
| 所有写事务、登录与会话撤销 | 主库 |
| 黑名单、作品私密权限、密码版本、注销状态 | 主库 |
| 配额、奖励结算、选片提交及提交后刷新 | 主库 |
| 通知领取、订阅额度预占与发送结果 | 主库 |
| 统计报表、案例、历史列表 | 健康从库 |
| 公开主页和作品列表 | 通过权限版本与复制进度校验后使用从库，校验失败回主库 |

公开缓存和副本结果须携带内容版本。主库返回的发布状态及内容/权限版本构成读取栅栏，副本在一致快照中验证版本后返回展示数据。安全判断使用主库当前状态。

## 3. 统一账号模型

`tenants`承载账号的一对一资料、会员配额、微信身份、手机号密码和安全状态。初始结构采用以下字段组。

- 身份与状态包含 `id`、`status`、`auth_version`、`created_at`、`updated_at`。
- 登录身份包含 `wechat_app_id`、`wechat_open_id`、`phone`、`password_hash`。
- 会员配额包含 `plan`、`member_status`、`membership_expires_at`、`quota_bytes`、`used_bytes`、`reserved_bytes`。
- 安全状态包含 `password_changed_at`、`closure_requested_at`、`closure_due_at`、`published_before_closure`、`closed_at`。
- 小型设置包含 `business_settings`、`notification_settings`，类型为JSONB，按领域校验内容。

为微信身份 `(wechat_app_id,wechat_open_id)` 和手机号建立唯一约束，未绑定字段使用NULL。实际导入先统计账号的绑定基数。旧结构允许同一账号关联多条微信或手机号记录，迁移器遇到这种情况生成冲突清单并中止该账号的切换，数据完整保留在迁移快照中。账号绑定策略需在验收中明确后逐项迁移。

认证查询按用途投影必要列，主页和大体积业务内容由对应服务读取。

### sessions的职责

`sessions`保存应用登录会话。微信或密码登录完成后，手机与PC各自持有应用token，后续请求通过token_hash查找账号。每条会话可以单独撤销，改密或注销可以提升auth_version并撤销全部会话。

建议字段为 `token_hash`、`tenant_id`、`auth_version`、`login_ticket_hash`、`ticket_expires_at`、`created_at`、`expires_at`、`revoked_at`。login_ticket_hash建立条件唯一索引，承担一次性登录票据的最终消费去重。待确认扫码票据取消时，sessions写入已撤销的占位记录，tenant_id允许为空且受revoked_at>0约束，避免Redis恢复旧快照后重新开放已取消票据。已撤销会话保留到关联票据过期并经过清理缓冲窗口，认证读取同时检查撤销、账号状态、认证版本和有效期。

### desktop_commits的职责

保留 `desktop_commits`，用于既有提交协议中的版本校验。两端都调用统一提交服务。作品、主页和选片等实体分别维护版本，事务更新对应实体并返回新版本，避免无关内容编辑共用大JSON版本冲突。

## 4. 作品与主页

### homesettings

`home_settings`一账号一行，字段包括 `tenant_id`、`profile`、`appearance`、`categories`、`collections`、`navigation`、`hero_media`、`content_version`、`permission_version`、`published`、`updated_at`。

JSONB承载小型、有明确校验规则的配置。首页轮播和主视觉封面位于hero_media。每件作品的封面位于works，首页按页读取作品摘要。

### works

`works`每个作品一行，主要字段为 `id`、`tenant_id`、`collection_id`、`name`、`description`、`cover_upload_id`、`cover_object_key`、`published`、`pinned`、`sort_order`、`access_password_hash`、`access_version`、`display_settings`、`created_at`、`updated_at`、`version`、`request_key`。

作品ID和账号共同参与隔离约束。按 `(tenant_id,published,pinned,sort_order,id)` 等实际查询组合建立B-tree索引，列表采用稳定游标分页。

### 媒体与分类关联

`work_media`一条作品媒体关联一行，字段包括 `id`、`tenant_id`、`work_id`、`upload_id`、`kind`、`object_key`、`sort_order`、`metadata`。视频号媒体可使用有类型约束的外部引用。共享上传文件通过多条作品媒体关联保留引用，文件配额和最后引用回收沿用既有语义。

`work_category_links`保存 `tenant_id`、`work_id`、`category_id`、`sort_order`，支持当前已有的作品多分类和分类内独立排序。分类定义位于home_settings，写入事务验证分类和作品的账号归属。按 `(tenant_id,category_id,sort_order,work_id)` 建立分页索引。

### work_access的判断

作品密码配置合并到works。work_access当前记录每个访客对每个作品的解锁授权，基数为多对多。本方案保留该关联表，改为关联works并记录access_version，延续跨会话记住解锁的体验。Redis可缓存授权提示，最终访问校验检查主库密码版本。

### 首页方案比较

| 方案 | 读取规模 | 更新与一致性 | 决策 |
|---|---|---|---|
| home_settings保存全部作品封面 | 随账号作品总量增长 | 每次作品变化都需修改聚合内容 | 迁移时将作品清单拆出 |
| 主页配置加作品索引分页 | 随配置和当前页大小增长 | 作品独立更新，事务内更新内容版本 | 默认读取路径 |
| 固定数量首页摘要缓存 | 读取固定摘要 | 配合内容版本与失效机制 | 热点优化 |

同一API可以通过一次数据库批次读取配置和当前页封面，避免逐作品往返。比较基准使用每账号100、1000、10000个作品及真实媒体分布，在独立验收库测量冷缓存、热缓存、P50/P95、读字节和锁等待。本文没有将新结构的速度推断作为线上实测结果。

## 5. 目标应用表清单

目标为38张应用表，按8个领域组织，另有一张自托管迁移记录表。原有39张表中，用户明确保留的访客互动、文件与存储、选片分享提交、邀请、案例协议合计20张。账户、临时流程和通知合并节省的表，被从通用JSON容器拆出的实体部分抵消。

| 领域 | 目标表 |
|---|---|
| 账号与事务，4张 | tenants、sessions、desktop_commits、work_access |
| 主页与作品，4张 | home_settings、works、work_media、work_category_links |
| 日常业务，5张 | service_packages、customers、customer_ledger、schedules、bookings |
| 选片，5张 | selection_projects、selection_photos、selection_links、selection_access、selection_submissions |
| 访客互动，7张 | visitors、visitor_events、visitor_accounts、visitor_settings、visitor_blocks、resource_likes、likes_shares |
| 文件与存储，3张 | uploads、media_deletions、storage_expansion_requests |
| 消息与反馈，3张 | notifications、wechat_subscriptions、feedbacks |
| 邀请与内容，7张 | referral_codes、referrals、referral_purchases、referral_rewards、example_categories、example_entries、legal_documents |

### 旧物理表逐项映射

| 旧表 | 目标与处理 |
|---|---|
| tenants | 拆出主页和作品，保留账号、配额并吸收身份与安全字段 |
| wechat_accounts | 合并到tenants的微信身份字段，迁移前检查绑定基数 |
| password_accounts | 合并到tenants的手机号、密码及账号状态 |
| account_security | 合并到tenants的安全和注销字段 |
| sessions | 保留并增加认证版本、撤销和票据去重字段 |
| access_codes | Redis state的auth:code，最终消费由sessions唯一键确认 |
| auth_attempts | Redis state的auth:attempt，Lua原子计数与TTL |
| desktop_wechat_logins | Redis state的auth:desktop，最终会话由PostgreSQL确认 |
| desktop_records | 按下方20类集合映射到统一业务实体 |
| desktop_commits | 保留统一版本校验能力 |
| work_access | 保留访客授权关系，关联works及access_version |
| visitors | 保留 |
| visitor_events | 保留 |
| visitor_accounts | 保留 |
| visitor_settings | 保留 |
| visitor_blocks | 保留 |
| resource_likes | 保留并关联稳定作品/套餐ID |
| likes_shares | 保留分享键 |
| uploads | 保留，校准配额触发器及媒体引用 |
| media_deletions | 保留代次和幂等回收语义 |
| storage_expansion_requests | 保留申请、开通、历史容量 |
| selection_links | 保留分享键及有效期，关联selection_projects |
| selection_access | 保留访问凭证及密码版本 |
| selection_submissions | 保留提交幂等键、张数及加片金额 |
| account_notifications | 合并到notifications，保留未读状态 |
| wechat_events | 合并到notifications的微信投递字段 |
| wechat_grants | 迁入wechat_subscriptions |
| wechat_preferences | 合并进tenants.notification_settings |
| wechat_reminder_settings | 合并进tenants.notification_settings |
| wechat_source_state | 由事务内业务事件及唯一event_key替代，迁移保留既有通知边界 |
| referral_codes | 保留邀请码 |
| referrals | 保留邀请关系 |
| referral_purchases | 保留用于奖励的付费记录 |
| referral_rewards | 保留到账与会员天数语义 |
| feedbacks | 保留并吸收图片元数据和处理状态 |
| feedback_uploads | 已提交图片并入feedbacks，临时上传状态进入Redis |
| example_categories | 保留 |
| example_entries | 保留 |
| legal_documents | 保留版本和内容 |

D1的d1_migrations和_cf_KV属于旧平台元数据。新环境通过schema_migrations记录PostgreSQL迁移，项目临时键使用Redis。

### desktop_records各集合去向

| 旧collection | 目标 |
|---|---|
| opus | works及work_media |
| opusClassify | home_settings.categories和work_category_links |
| opusCollection | home_settings.collections |
| servicePackage | service_packages |
| servicePackageClassify | home_settings中的套餐分类 |
| userCustomer | customers |
| userCustomerChannelSet、userCustomerLevelSet | tenants.business_settings中的客户配置 |
| customerLedger | customer_ledger |
| schedule | schedules |
| scheduleType、scheduleTodaySetting | tenants.business_settings中的档期配置 |
| onlineBooking | bookings |
| selectPhoto | selection_projects |
| selectPhotoDetail | selection_photos |
| selectPhotoPreset | tenants.business_settings中的选片预设 |
| navigationMenu | home_settings.navigation |
| imageText | home_settings中的品牌介绍 |
| homeCoverVideo | home_settings.hero_media |
| userConfig | 按配置用途进入home_settings或tenants.business_settings |
| $profile、$settings | 按字段白名单进入对应目标实体和设置 |

配置迁移逐字段记录去向，遇到未知字段输出完整保留清单。现有接口通过兼容层转换旧字段命名和0/1开关，业务数据统一写入目标实体。

## 6. Redis键、TTL和持久性

两个Redis实例分别配置身份和访问权限。状态实例使用AOF everysec和noeviction，缓存实例使用allkeys-lru和可重建TTL缓存。

| 键格式 | 主要值 | 生命周期 | 一致性与失败处理 |
|---|---|---|---|
| auth:code:{code_hash} | tenant_id、auth_version、purpose、expires_at | 保留原票据剩余期限，新签发按用途限制 | 验证后原子领取，PostgreSQL唯一消费 |
| auth:desktop:{ticket_id} | poll_hash、nonce、状态、账号、auth_version、expires_at | 扫码票据默认5分钟 | Lua条件状态迁移，PG确认最终session |
| auth:attempt:{scope}:{hash} | 次数和窗口 | 沿用各场景60秒/300秒窗口 | Lua同时完成计数与首次TTL |
| upload:feedback:{ticket_id} | 账号、对象键、类型、大小、提交关联 | 上传票据默认10分钟 | 上传与提交校验绑定，消费状态原子更新 |
| cache:home:{tenant_id}:{version} | 有限主页摘要及对象键 | 起始30秒，加抖动 | 版本校验，缓存故障回主库 |
| cache:works:{tenant_id}:{category}:{version}:{cursor} | 当前页摘要 | 起始30秒，加抖动 | 有界页大小，版本校验 |
| cache:examples:{version} | 案例配置摘要 | 起始300秒 | 更新触发失效 |

### 消费凭证的一致性

Redis读删或Lua领取解决正常并发中的单次领取。AOF everysec仍有最近约一秒状态回退的边界。最终会话在主库事务中校验账号状态和auth_version，并通过唯一login_ticket_hash确认消费。

sessions的撤销记录保留至ticket_expires_at之后的缓冲窗口。Redis恢复出的旧票据会命中已有消费记录。旧会话被撤销后，票据重复提交维持失效状态。扫码轮询重试只向拥有原poll_secret且匹配nonce的客户端返回同一有效会话。

权限、配额、奖励、选片提交和订阅额度由主库事务校验。状态Redis错误时敏感操作受控失败，展示缓存错误时回源数据库。限流错误采用收紧策略，记录告警。

## 7. 通知与微信提醒精简

采用两张表承载消息与授权。

- notifications保存业务事件、消息中心内容、read_at、visible_at、微信发送状态、到期时间、attempts、lease_token、lease_until、sent_at和result_code。
- wechat_subscriptions保存每次授权的幂等请求、template_id、open_id、可用/预占/消耗状态和关联通知。
- 账号的12类开关、各类启用边界和lead_minutes位于tenants.notification_settings。

已读状态与微信发送状态分别维护。未来提醒通过visible_at控制消息中心展示，通过due_at控制发送。网络发送结果未确认时记录uncertain，并保持授权消耗边界。

业务变更在同一PostgreSQL事务内产生notifications，唯一键采用 `(tenant_id,event_key)`。会员到期、空间阈值和拍摄提醒由可重建业务条件生成稳定event_key。Worker使用行锁和受限批次领取，授权预占与事件领取处于同一事务，外部微信请求在事务外执行，结果在后续条件事务确认。

迁移归并历史消息时，匹配business前缀和业务唯一键，保留read_at、发送状态、原created_at与授权映射。后台发送在冻结窗口暂停，既有sending任务先排空或转为可核对状态。

## 8. feedbacks单表与COS生命周期

feedbacks保存 `id`、`tenant_id`、`request_key`、`fingerprint`、`content`、`images`、`status`、`diagnostics`、`created_at`、`updated_at`。images使用有类型约束的JSONB数组，记录object_key、规范URL、大小、类型和上传时间。短期签名在读取时生成。

上传授权及未提交状态存Redis。服务器签发固定对象键和用途明确的COS授权，提交时验证票据账号、对象归属、文件类型及大小。已提交对象采用不可覆盖写入或等价的对象版本绑定，具体约束需结合桶版本控制状态验收。

反馈图片进入专用前缀或携带受控标签，由COS生命周期统一清理。上传时选择受生命周期规则覆盖的对象路径或标签。HTTP Expires用于缓存过期，自动删除由COS生命周期负责。未提交图片也进入受生命周期覆盖的反馈临时前缀。

保留反馈提交幂等、上传次数限制、诊断脱敏和图片归属校验。用户的反馈处理状态与文件生命周期分别管理，过期后的图片展示采用可恢复的缺失状态。

## 9. 数据类型与约束

- 标识符保留旧ID，对带账号归属的实体建立复合唯一键及相应外键。
- 业务时间在兼容阶段采用BIGINT保存既有秒级时间戳，resource_likes.liked_at保留毫秒并明确标注。迁移记录等新运维时间使用timestamptz。该选择减少现有API的单位转换风险，日期计算通过显式单位辅助函数处理。
- 存储字节采用bigint并校验非负与总配额约束。
- 金额采用整数分或明确精度numeric，迁移以十进制定点规则核对旧REAL值。
- JSON配置采用JSONB，常用查询条件使用实体列和合适索引。
- result_code采用text，兼容已有数字和字符串错误码。
- 迁移SQLite的json_extract/json_set/json_each、INSERT OR IGNORE/REPLACE、自增字段和触发器为明确的PostgreSQL实现。
- 数据访问批次复用同一连接完成BEGIN、顺序执行和COMMIT，错误时ROLLBACK。
- 身份合并、共享媒体回收和授权边界分别通过真实PostgreSQL集成测试验证。

## 10. 全面退出Cloudflare

退出清单按本项目资源归属核对。2026-11-10只读查询确认账号中存在项目Worker `onefolio-db-gateway` 和 `yingji-api`，Custom Domain `onefolio-db.xyyamsz.cn` 绑定到数据库网关。源码配置中的D1为 `yingji-db`，对应ID `a6bd1127-3936-4bda-8f48-1118959f0e23`。切换前再次核对实时资源与cron清单。

1. 应用将HttpDatabase改为PostgreSQL原生连接池，健康接口报告自托管数据库及角色。
2. 定时任务运行在Compose worker，业务入口和复制链路通过本机网络访问数据平台。
3. 开发与CI使用Node、PostgreSQL和Redis，替换Miniflare测试环境及Cloudflare Worker相关构建产物。
4. 移除项目的Wrangler配置、D1迁移入口、DB网关构建入口、Workers类型依赖及部署凭据引用。
5. 数据冻结、导出、校验、恢复演练和新环境切换完成后，停用项目旧Worker与cron，解除项目专属Custom Domain和路由。
6. 若项目正式域名以Cloudflare担任权威DNS，将对应域名迁移到腾讯云DNSPod，并完成解析、TLS、小程序域名白名单和客户端入口验收。共享区域中的资源按项目归属操作。
7. 本机和COS保存可恢复的数据快照与结构映射，再完成D1资源退役及项目专用凭据清理。
8. 在受控阻断Cloudflare访问的环境验证构建、测试、启动、业务请求、定时任务与恢复流程。

## 11. 备份和故障恢复

主从流复制与备份分别验收。基础备份和连续WAL归档写入COS，备份配置保存在受限文件，备份包含版本、校验和、时间线和LSN清单。实施时选择支持COS S3接口的备份工具并验证上传、下载和恢复。

主机恢复流程在独立目录恢复新集群，校验账号、作品、授权、配额与通知消费边界。恢复后按既定策略撤销跨恢复点的认证凭证，复核未确认的外部投递。备份保留和恢复目标在演练后记录实测结果。

## 12. 迁移与切换计划

1. 审核资源清单、账号绑定基数、旧JSON字段分布、单位、媒体引用及通知重复键。
2. 在独立宿主机目录部署空主库和从库，验证复制、持久化、权限、磁盘告警和备份恢复。
3. 建立目标schema、原生驱动、统一领域服务及旧接口兼容层，迁移测试使用真实PostgreSQL和Redis。
4. 执行可重复的D1导出和离线转换，生成逐表/逐账号行数、字段哈希、媒体引用、配额和状态核对报告。
5. 在影子库回放真实请求形状，完成两端、作品大数据量、故障、恢复和并发验收。
6. 切换窗口冻结全部写入口，暂停并排空两个旧实例中的后台任务，等待在途事务和外部发送结果收敛。
7. 导出最终快照，导入主库，恢复必要Redis临时票据，校验最终差异并等待从库重放完成。
8. 两个API统一切至主库连接，先完成鉴权与只读检查，再开启写入和新Worker。
9. 观察主从延迟、数据库调用P50/P95、锁等待、缓存命中率、消息状态和错误日志。
10. 完成Cloudflare退出清单与阻断访问验收，记录最终资源状态。

### 回退边界

新环境开放写入之前，可以在冻结窗口恢复旧入口。开放新写入之后，回退依赖增量同步或新库前向修复，须先冻结写入并确认新增数据的去向。回退包包含代码、数据版本、LSN、迁移清单和明确的写入边界。

## 13. 实施前核对项

- 同账号多手机号、多微信身份的实际数量及产品归并策略。
- 项目域名的权威DNS与注册商控制入口。
- COS桶版本控制状态及防覆盖约束。
- 历史隐藏字段、作品多分类、类别内排序和私密访问授权的迁移覆盖。
- 当前38张应用表的实体拆分取舍。此方案优先保留现有业务语义与查询能力，表数量已按旧表合并与隐藏实体展开重新计算。
- 同机主从、缓存策略和初始资源预算的压测及恢复实测结果。

## 参考资料

- [PostgreSQL流复制和备用服务器](https://www.postgresql.org/docs/current/warm-standby.html)
- [PostgreSQL复制参数](https://www.postgresql.org/docs/current/runtime-config-replication.html)
- [PostgreSQL持续归档和时间点恢复](https://www.postgresql.org/docs/current/continuous-archiving.html)
- [Docker宿主机目录绑定](https://docs.docker.com/engine/storage/bind-mounts/)
- [PostgreSQL官方镜像目录约定](https://hub.docker.com/_/postgres)
- [Redis GETDEL](https://redis.io/docs/latest/commands/getdel/)
- [Redis持久化](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
- [腾讯COS生命周期](https://cloud.tencent.com/document/product/436/17028)
- [腾讯COS对象上传与缓存元数据](https://cloud.tencent.com/document/product/436/7749)
