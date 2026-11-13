# 本地 PostgreSQL 与 Redis 数据平台

## 运行结构

当前服务器4核、约4GB内存。两个API共用PostgreSQL主库、只读从库和Redis。后台Worker独立运行。38张应用表之外，schema_migrations记录结构版本。媒体与加密备份存入腾讯COS。

主库768MiB、从库512MiB、状态Redis256MiB、缓存Redis128MiB、两个API各384MiB、Worker256MiB。PostgreSQL最多30连接，应用账号最多12连接，只读账号最多8连接。Compose数据网络不发布数据库或Redis端口。API主池每实例4连接，从池每实例2连接，Worker主池2连接。

宿主目录如下。

|目录|用途|
|---|---|
|`/opt/onefolio/data/postgres-primary`|主库真实数据目录|
|`/opt/onefolio/data/postgres-replica`|从库真实数据目录|
|`/opt/onefolio/data/redis-state`|临时状态AOF|
|`/opt/onefolio/data/redis-cache`|可丢弃缓存|
|`/opt/onefolio/backups/postgres`|基础备份、WAL、加密待上传文件与恢复目录|
|`/opt/onefolio/deploy/data-platform/secrets`|0700目录内的独立凭据|

PGDATA为宿主父目录内的`18/docker`。容器重建复用原目录。停止后重新初始化从库前，先将旧目录改名归档，保留故障证据。

## 领域表与临时状态

账号、单个手机号密码绑定、微信绑定、会员和配额归入tenants。sessions保存哈希会话、认证版本、撤销时间及登录票据去重键。一次性票据即使从旧Redis备份恢复，也需通过数据库持久去重。

主页小配置归入home_settings，作品每条写works，媒体每条写work_media，多分类排序写work_category_links。套餐、客户、账本、档期、预约、选片项目及照片均为独立实体，PC与小程序复用同一套事务。历史接口按需重组旧响应，数据库不保存账号级作品大JSON。公开主页卡片、作品游标分页和详情接口分开读取。

通知归入notifications。站内已读与微信投递状态分别保存。授权额度归入wechat_subscriptions。业务事件使用稳定event_key，Worker通过行锁与租约领取。微信发送结果未知时进入uncertain，授权额度记为已消耗，避免重复推送。需要在核实微信侧记录后人工处理。

feedbacks保存正文、图片元数据、诊断和处理状态。正式反馈对象由COS的30天规则过期，反馈临时上传目录为1天。上传确认不重复复制正式对象，数据库限制图片二次绑定及提交后改写。

Redis-state使用noeviction和AOF everysec，保存短期登录票据、扫码状态、登录限流及反馈临时上传。Redis-cache使用allkeys-lru并关闭持久化，只存可回源数据。两者均使用用途隔离键和TTL。Redis状态不可用时票据与限流请求失败，缓存不可用时读主库。

## 初始化与日常部署

在服务器`/opt/onefolio/deploy/data-platform`执行。

```sh
sudo python3 prepare-host.py
sudo docker compose -f compose.yaml up -d --wait
sudo sh install-services.sh
sudo python3 health.py
```

prepare-host重复执行保留已有密码。基础备份每日上海03:30，WAL上传每分钟，健康采集每分钟。systemd日志记录复制进度、槽保留WAL、磁盘和Redis内存。磁盘可用低于15%、从库落后16MiB或状态Redis内存达到90%时健康失败。

应用Compose位于上级目录。`.env.server`的DATA_BACKEND必须为postgresql，API_IMAGE固定为本机镜像sha256 ID。常规发布通过`npm run deploy:server`执行，先核对本地测试与版本，再应用校验和迁移，逐个更新API，最后更新Worker。代码回滚仍连接当前PostgreSQL。迁移脚本不自动撤销DDL。

## 同机主从与计划切换

当前使用异步流复制。读请求先取得主库WAL位置，从库回放达到该位置且仍为恢复角色才使用副本，否则回主库。鉴权、写操作及私密授权使用主库。同机副本提供复制和切换验证，宿主故障需依赖异机备份恢复。

计划切换必须在维护窗口执行以下顺序，不能将未追平的副本直接提升并开放写入。

1. 入口切换为503维护页，停止两个API、Worker及运维写脚本。等待在途任务退出，确认所有项目写源已冻结。
2. 主库查询`SELECT pg_current_wal_lsn()`并记录LSN，确认从库`pg_last_wal_replay_lsn()`不小于该值。检查租约无在途微信发送，复制槽无lost状态。
3. 停止并隔离旧主容器，保持其数据目录原样。确认旧主进程退出，撤除旧主网络和应用访问。故障切换时若无法确认旧主已隔离，保持冻结。
4. 在从库执行`SELECT pg_promote(true,60)`。确认`pg_is_in_recovery()`为false，并核对记录的LSN。异步副本缺失已提交WAL时，先记录损失边界并由操作者决定恢复位置。
5. 停止提升后的容器，调整主库宿主挂载到已提升的数据目录，使用带归档配置的主库服务启动。归档旧主数据目录，为新从库准备空目录。更新应用主库地址，核对角色、可写性、schema校验和及会话。
6. 新主创建`onefolio_replica`复制槽，从空目录通过pg_basebackup重建从库。复制追平后先启动API只读验收，再开放写入并启动Worker。切换后立即制作新基础备份。
7. 若第3步之前失败，可保持冻结后继续旧主。提升后产生新写入时，旧主必须重新引导为副本或从新主备份恢复，禁止同时作为主库启动。

## 从库断链与重建

先检查网络、磁盘、密码与复制槽状态。短时断链由WAL保留和复制槽恢复。超过槽上限导致WAL缺失时，停止从库，将旧数据目录改名为带时间戳的故障归档，在主库确认旧slot不再活跃后重建slot，再从空PGDATA启动postgres-replica。引导失败保留bootstrap临时目录以便调查，重新引导前先归档该目录。API在此期间使用主库。

## 异机复制

第二台机器准备相同PostgreSQL18固定镜像，只传复制账号密码、CA及受限数据目录。主机之间使用VPN或专线，安全组只允许从机私网IP访问5432。

主库加载compose.remote-primary.yaml，PG_PRIVATE_IP设置为VPN地址，安装匹配私网DNS名称SAN的服务端证书。server.key由postgres用户读取，权限0600。在pg_hba.conf中删除允许任意来源的复制规则，增加`hostssl replication folio_replicator <从机私网IP>/32 scram-sha-256`，并限制普通业务连接到应用内网。

主库先执行`SELECT pg_create_physical_replication_slot('onefolio_remote_replica')`，异机副本使用独立槽，避免与同机副本争用。

从机设置PG_PRIMARY_HOST为证书SAN中的私网DNS名称，PG_PRIMARY_PORT为5432，加载compose.remote-replica.yaml并只启动postgres-replica。该覆盖配置取消本地主库依赖，使用verify-full和独立CA。远端只读应用连接也设置PGSSL_ROOT_CERT_FILE。证书过期、主机名错误或CA不匹配必须阻断连接，不降级为明文。

## 备份与恢复

全量备份每天北京时间03:30生成，使用pg_basebackup压缩。WAL每分钟上传新增归档。备份用AES-256-GCM加密，上传携带Content-MD5，并核对COS对象大小和SHA256元信息，远端保存恢复清单。

上传成功且原文件SHA256与回执一致后，删除服务器上的全量备份、独立WAL归档和加密临时副本。上传失败或校验不匹配时保留文件重试。历史gzip归档按解压内容核验。服务器保留35天的小型清单，COS按备份前缀保留30天。数据库正在使用的数据目录和pg_wal由PostgreSQL管理。

备份子账号的对象访问限定在`yingji/backups/postgres/*`，列举权限要求prefix等于`yingji/backups/postgres/`。解密密钥及COS凭据应在服务器之外保存。当前电脑已保存0600私密副本`~/.config/onefolio/database-backup-recovery.json`，禁止提交到仓库。

在项目根目录或backend目录运行以下命令。

```sh
# 从COS列出完整备份
npm run db:backups

# 恢复最新备份并回放可用WAL，创建独立数据库实例
npm run db:restore

# 指定备份编号
npm run db:restore -- --snapshot 20261113T034958Z

# 指定恢复时间，必须包含时区
npm run db:restore -- --target-time 2026-11-13T11:50:00+08:00

# 将已验证的恢复实例显式切换为线上数据库
npm run db:restore -- --activate 恢复命令输出的restoreId
```

默认SSH连接43.142.59.122。可通过`ONEFOLIO_SSH_HOST`指定另一台已安装数据平台配置和密钥的服务器。恢复直接从COS发现备份、读取远端清单、校验解密，执行pg_verifybackup后在无网络容器中回放WAL，输出恢复编号、容器、数据目录及业务表计数。失败保留现场和日志。

`--activate`进入维护状态，停止API及Worker，归档原主从目录，接入恢复数据，执行当前迁移，撤销恢复出来的旧会话并清理应用缓存，重建从库后验证API。用户需重新登录。切换失败时还原原主从目录和服务，原服务恢复失败则保持维护状态。成功后自动触发新全量备份，原目录保存在`/opt/onefolio/data/postgres-*.before-恢复编号`供核查。

在服务器运行恢复演练。演练创建全量备份之后的恢复点，从COS还原并验证标记，成功后清理演练数据。

```sh
sudo python3 /opt/onefolio/deploy/data-platform/restore-drill.py
```

## 独立验收

本机验收加载compose.qa.yaml，DATA_ROOT和BACKUP_ROOT必须指向独立目录。连接仅发布到127.0.0.1。初始化后建立folio_shadow验收数据库及同名最小权限账号。PG_TEST_CONFIG指定0600连接JSON，字段为pg_host、pg_port、pg_replica_host、pg_replica_port、pg_admin、pg_app、pg_read、redis_state_host、redis_state_port、redis_state、redis_cache_host、redis_cache_port、redis_cache。密码从对应secrets文件读取。

`npm test`串行运行，每组测试创建独立schema与Redis命名空间，清理仅触及该范围。`scripts/local.mjs`及各seed脚本使用同一连接配置下的local_dev schema，保留本地联调数据。生产连接文件不提供给验收脚本。

复制配置依据[PostgreSQL流复制说明](https://www.postgresql.org/docs/18/warm-standby.html)及[复制参数文档](https://www.postgresql.org/docs/18/runtime-config-replication.html)。
