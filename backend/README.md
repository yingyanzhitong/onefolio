# Onefolio API

后端使用Node24、Fastify、PostgreSQL18和Redis。PC与微信小程序使用同一组领域表。生产由两个API实例、独立后台Worker、主从数据库、两种Redis实例和Nginx组成。文件保存在腾讯COS。

## 开发与验证

```sh
npm ci
npm run check
npm run build:node
PG_TEST_CONFIG=/绝对路径/验收连接.json npm test
PG_TEST_CONFIG=/绝对路径/验收连接.json npm run dev:local
```

PG_TEST_CONFIG连接到独立验收平台，测试自动创建隔离schema与Redis命名空间。连接文件权限0600，不能提交。`dev:local:cos`从`.dev.vars`读取测试桶配置，产生真实COS请求。默认本地服务模拟媒体传输，数据库与Redis使用相同原生驱动。

公开主页提供`GET /v1/public/homes/:id?view=cards`，作品列表提供`GET /v1/public/homes/:id/works?limit=30&category=&cursor=&query=`，作品详情提供`GET /v1/public/homes/:id/works/:workId`。列表游标绑定账号版本和过滤条件，内容变更后返回PAGE_CHANGED，客户端重新加载。旧版聚合接口保留兼容响应。

一次性登录口令通过Redis原子消费，并在PostgreSQL保存唯一票据记录。扫码状态、临时上传与限流使用Redis-state。主页缓存使用Redis-cache，缓存键绑定数据库版本，失效或不可用时回源。鉴权及写操作连接主库，公开读取经过WAL进度校验后可使用副本。

## 部署和维护

[数据平台与主从运维](deploy/data-platform/README.md)包含目录、资源限制、角色、迁移、切换、异机TLS复制、备份及恢复步骤。生产入口和日常代码部署见[服务器部署说明](deploy/README.md)。

```sh
npm run deploy:server -- --check
npm run deploy:server -- --dry-run
npm run deploy:server
```

首次从旧数据平台切换必须冻结全部写源，执行最终导出、导入和对账。日常部署脚本只允许当前PostgreSQL后端的兼容代码更新，失败时逐实例回滚代码。

运维脚本在受限容器内使用当前数据库和Redis凭据。

- `node scripts/feedback.mjs --list`查看最新反馈。
- `node scripts/feedback.mjs --id <编号>`查看反馈及图片元数据。
- `node scripts/storage-expansion.mjs --list`查看扩容申请。
- `node scripts/storage-expansion.mjs --tenant <账号> --request <申请>`预览开通，`--apply`执行事务并保存操作前记录。
- `node scripts/provision.mjs <已有账号>`签发一次性登录口令并保存到私有文件。

数据库迁移由migrations-postgres及schema_migrations校验和控制。历史SQL快照转换工具仅用于离线迁移，运行服务无需旧云平台SDK、网关或凭据。

## 未保存上传文件回收

上传成功的图片和视频保留 24 小时保存时间。现有 worker 每小时扫描一批最多 30 个过期未引用文件，事务内锁定账号并重新检查作品、主页、套餐、选片、客户、档期、示例和反馈等业务引用，再释放容量并排入 COS 删除队列。此类回收会自动执行。COS 删除失败保留队列记录并在后续轮次重试。历史上传记录同样参与检查。已回收的文件再次保存到作品或主页时返回 `MEDIA_RELEASED`，需要重新选择文件。
