# 正式域名与 CDN 迁移验收

日期：2026-11-16（北京时间）。本次未执行 Git 提交、推送或标签操作。

## 已上线

| 用途 | 正式入口 | 验证 |
| --- | --- | --- |
| 业务 API | https://folio.one-folio.cloud | HTTPS 200，后端 1.1.25，连续八次健康检查覆盖 api-1/api-2 |
| PC Web | https://folio-pc.one-folio.cloud/ | 已发布 0.1.13，备案链接可见，浏览器可生成微信登录码 |
| 图片与视频 | https://media.one-folio.cloud | 腾讯云 CDN → 上海私有 COS，已启用 HTTPS、TypeD 和 Referer 防盗链 |
| 小程序 | 官方 CLI 开发版 1.0.8 | 上传成功，主包 1,541,138 字节；未提交微信正式审核或发布 |

PC 底部显示 `粤ICP备2026133185号-3` 并链接工信部。公安联网备案尚未完成，未添加虚构的公安备案号。API 和 PC 域名的 A 记录为 `43.142.59.122`，媒体 CNAME 为 `media.one-folio.cloud.cdn.dnsv1.com`。旧域名保留兼容。微信 request/downloadFile 新域名已由用户确认保存，uploadFile 仍使用 COS。

## 数据迁移

迁移前在服务器创建受限备份 `/opt/onefolio/backups/domain-cdn-20261116/before.dump`，已通过 `pg_restore --list` 检查。环境备份、完整迁移 SQL 和结果日志也保存在同目录。

自有 COS URL 替换为 CDN 域名，保留对象路径和查询参数。另将旧系统的八张公有 COS 图片复制到自有桶 `yingji/published/_legacy/`，逐个核对原图 SHA-256 与 CDN 读取内容一致，再替换对应完整 URL。共享素材保留原有公开可见范围，并通过短时签名访问；其他工作台媒体与暂存区仍不签发。

事务修改 example_entries.image_url、home_settings.profile/categories/hero_media、selection_photos.metadata、service_packages.metadata、uploads.url、work_media.metadata、works.metadata。事务内比较全部账号存储额度、已用容量和预占容量，确认未改变。迁移后扫描全部 public 表的文本及 JSON 字段，没有 COS URL 残留；仍为 76 条上传记录，其中 74 张图片、2 个视频。

应用先滚动启用兼容 COS/CDN 混合链接的签名代码，再执行数据库事务；没有将短时访问签名写入数据库。新上传继续直传私有 COS，确认完成后保存规范 CDN 链接。

## 验证结果

- 后端 348 项测试全部通过，包含独立 PostgreSQL 主从、只读角色、Redis 状态/缓存实例及 CDN 访问边界；PC 57 项测试通过。
- PC Vite 构建和小程序 Taro 构建通过。小程序上传最初因主包超过 2 MiB 受阻，正式 API 构建排除离线示例图片后，官方 CLI 上传成功；保留无接口构建中的示例素材。
- 实际上传图片：原图 200；200/400 像素宽缩放分别为 200×267、400×533；100×100 裁剪为 100×100；水印返回不同图片内容；相同缩略图请求内容一致，没有尺寸缓存混淆。
- 已缓存原图可命中 CDN；允许来自 PC、小程序及空 Referer 的有效签名请求。无签名、篡改签名、过期签名、外站 Referer 均为 403；未签名 COS 源站访问仍为 403。
- 八张旧系统素材迁移后 CDN 原图内容哈希全部一致。生产 `/v1/public/guide` 和 `/v1/public/examples` 返回的 CDN 链接带签名，追加缩放参数后实际读取为 200。
- 实际视频 Range 请求为 206，读取 bytes=0-1023 正好返回 1,024 字节。
- 新 PC origin 的 API CORS 预检为 204；COS 上传 CORS 已增加两个正式 origin；Web/Tauri CSP 已允许正式 API 与媒体域名。

## 后续边界

本轮未进行手机扫码登录和真机上传验收，不把构建、上传或二维码生成成功当成真机验证。小程序是已上传的开发版，未擅自提交正式审核。

API/PC TLS 自动续期已配置；CDN 腾讯云证书 cPes9ClT 有效期至 2027-02-14，需要在到期前续签和部署。公安备案审核的网站访问地址可填写 `https://folio-pc.one-folio.cloud/`，当前根域名没有另行配置网站。

若回退数据库，应先进入维护状态，将受限备份恢复至独立实例核验，再切换数据源；不要在数据库已经保存 CDN URL 时仅关闭 CDN 配置。域名迁移后的服务端保留 COS/CDN 混合链接读取兼容，避免旧链接在切换时失效。
