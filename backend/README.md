# 映集 API：腾讯轻量 Docker 双实例＋Cloudflare D1，媒体保留腾讯COS＋CDN

业务API使用 Fastify 5.12.8＋Pino 10.4.0，已部署到 `43.142.59.122` 的两个Docker容器，经Nginx分流；数据库继续使用原Cloudflare D1，受鉴权保护的数据库网关为 `onefolio-db.xyyamsz.cn`。当前小程序服务器构建直连 `http://43.142.59.122`，本地构建仅在模拟器连接本机，真机仍连接服务器IP。HTTP IP用于调试，公网 `https://api.one-folio.cloud` 待备案及HTTPS配置后启用。部署、更新和故障测试见 [Docker部署说明](deploy/README.md)。

腾讯云API处理JSON业务请求、登录会话、配额及COS控制操作；Cloudflare数据库网关只转发鉴权后的参数化数据库操作，D1保存业务记录。图片/视频不存入D1或R2，不经API容器转发大文件。媒体流程是：预占空间→签名直传COS暂存区→服务端HEAD核验→复制到发布区→事务确认配额→返回短时COS签名链接；备案通过并接入CDN后再使用腾讯CDN URL。

两个腾讯云API容器已配置受限COS密钥，真实图片、MP4上传联调通过。旧Cloudflare业务Worker保留用于回退，其COS配置仍未开通；不要与新数据库网关混用。微信AppID尚未取得，微信登录尚未开通。一次性口令用于受控联调，不是匿名管理员接口。

## 2026-11-05 账号迁移已完成

当前本机真实COS联调与工程默认桶已切换至腾讯云尾号7911账号的 `onefolio-dev-1319909213`（上海、单AZ、私有读写）。仅编程访问用户 `onefolio-media-dev`（28020894）仅关联 `OnefolioDevCosMediaAccess`（292736907）；密钥保存在权限600且Git忽略的 `backend/.dev.vars`。策略副本已更新。腾讯云API容器已配置该受限密钥；旧Cloudflare业务Worker仍未配置COS密钥，新Cloudflare数据库网关只连接D1。

COS 50GB/1年（1元）及CDN 150GB/6个月（1元）已到账，另已领取COS首开50GB/180天免费存储额度。CDN两包于2027-05-05 14:00:00（北京时间）到期，按用户要求待域名备案后接入；`CDN_BASE_URL`为空，当前使用COS签名直出，不能用CDN流量包抵扣。请求、直出/回源及其他未覆盖计费项另计。

22个旧媒体（671659字节）全部迁移，逐个SHA-256一致且匿名访问403。新账号PNG与MP4上传、核验、复制发布、签名下载、重复确认、作品创建及配额检查通过，隔离测试数据已清理。原62个工作室、22条上传记录和20个会话均保留，除媒体域名替换外逐行一致；已用671659字节、预占0。旧桶及其文件保留。详见 `../reports/总进度与截图对比报告.html`。

## 先做零云费用的本地联调

工程根目录的两个终端分别运行：

```sh
npm run backend:local
npm run dev:weapp:local
```

或一次性构建小程序：

```sh
npm run build:weapp:local
npm run verify:weapp
```

开发者工具打开根工程，读取dist/。本机API地址127.0.0.1:8787；登录口令见backend/.owner-access.local.json，不能重复使用。输入作品名称后可选择图片或MP4视频，模拟上传、发布并在各模板查看。**本地媒体与D1数据重启清空；单次HTTP请求上限10MiB，适合小样测试。** 本地构建在Mac模拟器连接本机，在真机自动连接服务器IP，服务器与本地数据独立，本机口令不能用于服务器。

本地模式把COS控制操作拦截到内存模拟服务，文件不出本机；不使用生产腾讯云凭据，不调用线上D1，因此不消耗生产COS/CDN用量。模拟服务不是COS协议的完整实现；真实媒体联调还要单独验证权限、回源、签名、视频播放、CDN缓存和账单。

project.private.config.json仅供开发工具关闭合法域名校验；正式发布仍需自有AppID、合法HTTPS业务/媒体域名和平台相应配置。不要把正式小程序发布等同于已经完成。

## 本机API＋真实私有COS

已创建仅编程访问的onefolio-media-dev用户，唯一关联策略为OnefolioDevCosMediaAccess，受限密钥已保存到本机backend/.dev.vars（权限600，已Git忽略）。配置COS_BUCKET、COS_REGION、COS_SECRET_ID、COS_SECRET_KEY，CDN_BASE_URL暂留空。停掉原本的本地模拟服务后，在根目录运行：

```sh
npm run backend:local:cos
```

小程序仍连接127.0.0.1:8787，无需重新部署Cloudflare。API和D1留在本机，图片/MP4直传私有COS；无域名阶段使用1小时有效的COS签名读取链接，界面明确标记该模式。这里没有经过腾讯CDN，不能使用CDN流量包抵扣COS直出流量，也不能据此验收CDN。真实模式会产生COS实际存储、请求及下载用量。

此模式数据库保存在backend/.wrangler/state/local-cos，重启保留作品及用量记录；一次性口令在backend/.owner-access.local-cos.json，每次启动重新生成。临时读取签名只存在于HTTP响应，不写入数据库，过期需刷新主页。该入口仅面向demo测试租户。当前本地服务未定时触发云端的过期上传清理任务，测试暂存对象会留在测试桶，不能把这个调试入口当作生产服务。

真实COS冒烟命令（会上传小样并创建两条测试作品，消耗一次性口令）：

```sh
cd backend
node scripts/smoke.mjs http://127.0.0.1:8787 --real-cos
```

结果写入evidence/cloudflare/local-cos-smoke.json；只有真实上传、发布和下载逐字节核对通过才会标记cosVerified。不要把默认的local-smoke.json当作腾讯云实测证据。

2026-11-03已通过真实PNG和MP4上传→HEAD核验→复制发布→作品创建→签名读取，下载内容与原文件逐字节一致；两种文件的无签名地址均返回403。服务重启后两条测试作品保留，已生成新的未使用口令。证据见local-cos-smoke.json、local-cos-private-access.json与local-cos-ready.json。小程序模拟器交互、真机播放和CDN仍未验收。

## 云端联调

原版公开案例的结构对照仅在本机调试服务中提供：工程根目录执行node scripts/build-reference-fixture.mjs生成快照映射，然后本机服务可读取/v1/public/homes/reference-3。它不写D1、不替换demo账号、不在Workers线上提供代理；当前内容来自原版模板3公开预览案例，仍缺对应原版同尺寸截图，不等于一比一验收通过。

默认npm run build:weapp目标为待启用的api.one-folio.cloud；当前用npm run backend:server:tunnel和npm run build:weapp:server连接腾讯云双容器。生成对应原Cloudflare D1中1小时有效、使用一次即失效的管理联调口令：

```sh
cd backend
node scripts/provision.mjs --remote
```

口令只写入backend/.owner-access.json（600权限，Git忽略）；兑换后会话有效7天，可退出撤销。脚本不会覆盖已有工作室主页，只在缺少demo租户时创建高级联调账号，逻辑配额40GiB，用于测试视频。此配额不代表已购买40GiB存储或已接入会员支付。

## 接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | /health | 数据库与配置状态，不返回凭据 |
| GET | /v1/public/homes/:id | 已发布主页，未发布返回404 |
| POST | /v1/auth/access-code | 一次性口令兑换会话 |
| POST | /v1/auth/wechat | 微信登录；需先配置AppID/Secret和账号绑定 |
| POST | /v1/auth/logout | 撤销当前会话 |
| GET | /v1/me | 自己的主页、配额和上传能力 |
| PATCH | /v1/me/home | 修改模板、基础资料或发布状态 |
| POST | /v1/me/uploads | 原子预占、单文件限制、幂等授权 |
| POST | /v1/me/uploads/:id/complete | 核验COS、复制发布、幂等确认 |
| POST | /v1/me/works | 从本人已完成媒体创建图片/视频作品 |
| POST | /v1/public/homes/:id/visits | 记录已发布主页的一次匿名浏览；访客标识＋请求标识去重 |
| GET | /v1/me/visitors?page=1&pageSize=10 | 当前账号的主页访问统计、按日分组及访客累计次数 |

作品创建可传可选 `coverMediaId`：必须是当前账号已经确认完成的图片。视频文件仍单独通过 `mediaIds` 关联；视频和封面按各自实际字节计入空间。未传封面的旧请求继续支持。该分支通过隔离D1＋模拟COS的9项后端回归，尚未完成真实微信视频选取、缩略图上传和播放验证，也尚未部署到线上。

访客统计使用 `0002_visitors.sql`，按北京时间划分日期。公开上报只接收匿名 `visitorId` 和每次浏览的 `requestKey`，数据库保存按工作室隔离的哈希，不接收昵称、手机号、IP或客户端时间。私有统计接口按管理会话确定工作室，覆盖总访问、今日访问、今日独立访客、新访客及与昨日的差值。当前范围为主页浏览，返回 `scope: home-views`；作品访问、分享/点赞统计、微信实名资料、黑名单和访客详情尚未实现。

本机脚本下次启动会补建访客表并保留已有数据；本轮没有主动重启当前COS联调进程。访客功能开发时仅修改与测试代码；2026-11-05部署腾讯云双容器时已应用全部现有D1迁移。全部12项后端回归通过，包含跨日、并发去重、租户隔离、取消发布和非法参数检查；不代表微信页面操作已通过。

所有/v1/me接口要求Bearer会话。临时上传表单只允许一个服务端生成的暂存key、精确大小和类型，不能写其他客户的对象。确认前不返回公开媒体URL；发布区由后端复制，不给客户端直接覆盖权限。过期上传每15分钟清理，清理成功后释放预占。尚未实现完整会员支付、管理员扩容界面、作品编辑删除和私密交付，发布区当前只用于公开作品。

## 后续COS/CDN接入

域名 `one-folio.cloud` 已由用户提交个人网站备案，网站名“片刻留光”，备案订单 `30179386469252314`，当前腾讯云初审中。媒体域名计划为 `media.one-folio.cloud`，备案通过后再配置CDN、HTTPS、私有COS回源和CNAME；当前 `CDN_BASE_URL`继续为空，本机保持COS签名访问。

- 当前桶 `onefolio-dev-1319909213`，`ap-shanghai`，私有读写、单AZ，策略仅覆盖暂存与发布对象路径。
- 当前账号已开通经典CDN，资源包已到账；域名备案后再配置私有COS回源与HTTPS，仅分发发布区，暂存区不公开。
- 普通配置为COS_BUCKET、COS_REGION、CDN_BASE_URL；密钥只保存本机忽略文件，后续线上接入使用Cloudflare Secrets，不能写入小程序。
- 配置用量与费用告警，分别核对存储、请求、直出/回源、CDN下行等计费项；告警不是硬性停费阀门。
- 旧账号桶 `yingji-dev-1256521393` 及原文件保留用于回退，不再作为当前本机联调桶。

## 扩容

用户20G、40G等是tenants.quota_bytes中的逻辑额度，使用GiB（1024进制）；视频单文件限制使用MiB。提高配额不会预先创建或购买相同大小的COS空间。降低配额不能低于已用＋预占，否则数据库约束拒绝。

COS按实际用量增长，不需要迁移桶或改前端URL；在腾讯云购买/叠加适用地域和存储类型的容量包用于账单抵扣。CDN主要扩的是分发流量，按用量购买/叠加适用加速区域的流量包；缓存命中下降时另外评估COS回源费用和请求。资源包耗尽/到期通常转按量，不是自动停止服务。

## 检查和部署

```sh
npm run check
npm test
python3 scripts/cf.py whoami
python3 scripts/cf.py d1 migrations apply yingji-db --remote
python3 scripts/cf.py deploy
```

cf.py只在本机从用户全局AGENTS配置加载授权的Cloudflare凭据，不打印或写入工程。后续每次部署按用户规则更新CHANGELOG并递增版本，未经明确授权不提交/推送Git。

测试使用本机workerd、真实D1 SQL语义及模拟COS，覆盖一次性口令并发、租户隔离、并发配额、幂等授权/确认、大小/类型校验、签名、套餐限制和未配置失败。另有scripts/smoke.mjs验证实际HTTP链路，结果在evidence/cloudflare。小程序已编译，尚未在微信模拟器/真机中完成交互和播放验收。


## OneFolio PC接口兼容层

新增 `/v1/desktop/*`，沿用原版1.2.8客户端的接口名称和 `{code,data,msg}` 返回结构。密码登录 `/v1/desktop/user/login` 接受原版的 `loginType=0`、`phone`、`passWord` 字段，复用现有密码账号、限流和普通会话。其余业务接口使用Bearer会话确定租户，不采信请求中的userId。

作品、分类、套餐、主页、导航、文字水印和全局布局复用 `tenants.home_json`。PC扩展字段、客户、档期、选片照片、预设、作品集和储值流水使用 `desktop_records` 逐行保存。上线前需应用 `migrations/0006_desktop.sql`。`desktop_commits` 触发器在同一D1事务内检查租户版本，失败返回409并整体回滚，兼容Node双实例经D1网关访问。

客户储值接口只登记线下收款和消费。金额按整数分计算，余额不足不落账，`requestKey`可用于重试去重，普通客户编辑接口禁止直接改余额。它不调用微信或支付宝支付。

媒体沿用 `/v1/me/uploads` 的预占、签名表单直传及确认流程。PC上传适配器不接收COS长期密钥。保存作品、套餐和选片照片时检查媒体归属与完成状态，清除临时COS读取签名后保存引用。删除业务记录保留媒体对象和已计费用量，与现有媒体生命周期保持一致。

Tauri来源默认支持 `tauri://localhost`、`http://tauri.localhost`、`https://tauri.localhost`。非生产环境允许本机浏览器端口。额外网页来源可通过 `DESKTOP_ORIGINS` 配置逗号分隔的精确Origin。开发用本机API端口可通过 `ONEFOLIO_LOCAL_PORT`调整。

短信、子账号权限、在线支付、分享二维码及客户远程选片入口尚未接入，返回503。0006与0007迁移及腾讯云双容器更新已于2026-11-06完成，当前后端0.4.15。正式域名配置与手机扫码验收见部署记录。隔离HTTP、D1、模拟COS和原版配对证据保存在同级 `../onefolio-pc/reports/backend-fidelity/`。

选片项目详情只返回项目字段和照片总数，照片通过getByIdPage独立分页。客户端每批最多提交20张照片元数据，重复提交同一项目的同一媒体引用复用已有照片ID。项目删除按集合批量清理照片记录，避免逐张SQL超出网关批次上限。一万条元数据的分页、备注保存和删除清理已有回归覆盖，未进行一万张RAW实际解码或导入性能测试。


## PC微信扫码确认

`POST /v1/auth/desktop-wechat` 接受 `{agreementAccepted:true}` 并返回小程序码、4位电脑确认码、5分钟有效期和仅本PC持有的领取密钥。手机通过 `POST /v1/auth/desktop-wechat/:id/scan` 读取请求，使用已有Bearer会话调用 `confirm` 并提交 `{approve:true,agreementAccepted:true,verificationCode}`。PC使用 `poll` 加 `{secret}` 领取7天会话。`deny` 用于手机取消，`cancel` 加领取密钥用于PC退出二维码页面或刷新。

公开扫码响应不含确认码、领取密钥或登录Token。数据库只保存领取密钥和会话Token的散列，确认后重复轮询返回同一会话，注销后不会重新签发。确认码最多尝试8次，每IP每分钟最多生成10张码。

上线需应用 `0007_desktop_wechat_login.sql`，部署API并发布包含 `pages/desktop-login/index` 的小程序。二维码复用现有微信AppID/Secret，`WECHAT_CODE_ENV` 决定开发版、体验版或正式版，与手机上可访问的版本一致。微信密钥仅留在后端。手机与PC须指向同一后端，手机无法访问电脑的127.0.0.1或SSH本地隧道。

2026-11-06后端0.4.15已发布至腾讯云两个API容器，0006与0007迁移已应用，136项后端回归通过。发布后通过真实微信取码、跨实例确认与同一账号会话领取等7组检查，Tauri跨域预检经Nginx返回204。此前PC三组浏览器流程及手机确认页三项模拟交互通过，手机请求使用模拟响应并回放至后端。当前扫码页上传、真机扫码和公网HTTPS配置待完成，当前联调使用SSH隧道8788。证据见 `../evidence/wechat-desktop/2026-11-06/deployment.json`。
