## 正式域名与 CDN · 2026-11-16

- API：`https://folio.one-folio.cloud`；电脑端：`https://folio-pc.one-folio.cloud/`；两者 DNS 指向 `43.142.59.122`，Nginx 转发至现有双 API 和网页容器。
- 图片 CDN：`https://media.one-folio.cloud`，CNAME 指向 `media.one-folio.cloud.cdn.dnsv1.com`，HTTPS 回源到上海私有 COS。仅给本账号 CDN 服务授予 `yingji/published/*` 的读取权限。
- CDN 启用一小时 TypeD 签名和 Referer 白名单；保留全部图片处理参数参与缓存，鉴权参数由 CDN 自动排除。允许空 Referer 以支持小程序、原生端和下载，未签名链接仍返回 403。
- 生产环境同时设置 `CDN_BASE_URL` 和 `CDN_AUTH_KEY`；密钥仅存在服务器受限环境文件，不进入客户端、数据库或 Git。
- API/PC 证书由 Certbot webroot 自动续期，钩子 `/etc/letsencrypt/renewal-hooks/deploy/onefolio-domains` 更新 Nginx 证书。CDN 使用腾讯云证书 `cPes9ClT`，有效期至 2027-02-14，后续需在腾讯云续签并更新 CDN。
- 详细数据迁移、回退备份和验证结果见 [正式域名与CDN迁移验收](../../docs/正式域名与CDN迁移验收.md)。以下为此前部署历史。

## 网页域名 · 2026-11-11

## CloudBase 内网中转 · 2026-11-11

当前网页与小程序入口为 `https://live-raven-d3g1uj3v29f48b29d-1319909213.ap-shanghai.app.tcloudbase.com`，微信 request 合法域名已由用户保存确认。使用用户新开通的上海免费环境 `live-raven-d3g1uj3v29f48b29d`，HTTP 云函数 `onefolio-relay` 经 VPC `vpc-6g0am12e`、子网 `subnet-itb8f4mt` 和云联网 `ccn-fvx732eb` 访问 `http://10.0.0.14:8082`。服务器抓包已确认来源 `192.168.64.9`，健康接口返回真实 PostgreSQL 后端状态。

私网入口由 `compose.cloudbase.yaml` 管理，绑定 `10.0.0.14:8082`，轻量服务器防火墙和 Nginx 仅放行 `192.168.64.0/24`。云函数固定转发到该私网入口，公网出口已禁用，业务鉴权继续由后端处理。函数源代码和配置见 `../cloudbase-relay/`。私网 Nginx 将 `/v1/*`、`/api/v1/*`、健康接口转给 API，其余路径转给网页服务 `web:8080`。网页同域名调用 `/api`，CloudBase HTTPS origin 已加入 COS 上传 CORS。默认域名首次浏览会显示平台访问提示，确认后进入后台。

CloudBase 默认域名用于临时联调，后续正式域名恢复需完成备案。环境到期时间为 2027-05-11，后续可用期以腾讯云控制台为准。

- 网页入口 `https://folio-web.xyyamsz.cn`，Cloudflare 仅 DNS 的 A 记录指向 `43.142.59.122`，HTTP 自动跳转 HTTPS。
- 入口 Nginx 配置在 `nginx-ip-tls.conf`，网页继续转发到 `web:8080`。证书挂载目录为 `tls/api.one-folio.cloud/folio-web.xyyamsz.cn/`。
- Certbot 通过 `/opt/onefolio/deploy/control/acme` 的 HTTP challenge 自动续期，部署钩子 `/etc/letsencrypt/renewal-hooks/deploy/onefolio-web` 更新挂载证书并重载 Nginx。
- 生产 `.env.server` 的 `DESKTOP_ORIGINS` 包含网页 HTTPS origin，两个 API 实例依次重建并检查健康。COS 既有 CORS 规则增加同一 origin。
- 网页发布通过同级 PC 项目的 `npm run deploy:web` 完成，资源保留当前和上一版。

# 服务器部署

## folio.xyyamsz.cn 正式接口 · 2026-11-11

Cloudflare A 记录以仅 DNS 模式直连 `43.142.59.122`。小程序默认接口为 `https://folio.xyyamsz.cn`。线上 Nginx 的 `nginx-ip-tls.conf` 为该域名配置独立 TLS 虚拟主机，使用 Let's Encrypt 证书。证书由服务器 `certbot.timer` 自动续期，部署钩子 `/etc/letsencrypt/renewal-hooks/deploy/onefolio-folio` 复制更新后的证书并校验、重载 Nginx。HTTP 验证文件由 `control/acme/.well-known/acme-challenge/` 提供。

微信公众平台的 request 合法域名已添加 `https://folio.xyyamsz.cn`，由用户于 2026-11-11 在微信后台保存并确认成功。下文旧域名与 HTTP IP 的描述属于此前部署记录。

当前使用自托管PostgreSQL主从和Redis，服务器4核、约4GB内存，应用版本1.1.1。两个API与后台Worker独立运行，数据库和Redis绑定宿主真实目录。

完整安装、备份恢复、计划切换和异机复制配置见[data-platform/README.md](data-platform/README.md)。生产Compose固定应用镜像sha256 ID，凭据通过受限文件挂载。部署脚本先核对DATA_BACKEND=postgresql，拒绝将代码发布隐式当作数据后端切换。

2026-11-10已完成正式数据切换、恢复演练及项目Cloudflare资源退役。当前公网IP调试入口可用，域名尚未备案，公网域名HTTPS待验收。数据核对、验证范围及外部待办见[迁移验收记录](../../docs/自托管数据平台迁移验收.md)。

## 常规发布

在backend目录运行`npm run deploy:server -- --check`检查版本，`--dry-run`检查计划，`npm run deploy:server`执行发布。发布要求更新backend版本和中文CHANGELOG。本地测试必须连接独立PostgreSQL及Redis验收平台。脚本应用追加迁移，逐个更新两个API并核对实例、版本、代码校验和及入口，最后更新Worker。失败时回滚应用镜像，数据库保留已提交状态。

服务器目录为`/opt/onefolio`。数据配置位于`deploy/data-platform`，应用环境文件为`deploy/.env.server`。该文件权限0600，API_IMAGE填写镜像ID，DATA_BACKEND填写postgresql。应用仅使用最小权限账号，不挂载数据库管理密码。

## 历史部署记录

以下内容为迁移前的发布记录。当前操作以上述说明及数据平台手册为准。

# 腾讯云轻量服务器 Docker 部署

发布版本由`backend/package.json`管理，线上状态通过`npm run deploy:server -- --check`核对。服务器 `43.142.59.122`（上海、2核4GB），目录 `/opt/onefolio`。使用Docker Compose运行两个 Fastify＋Pino API容器和一个Nginx入口，没有安装Kubernetes。

## 两端扩容申请（0.4.26 · 2026-11-08）

新增0012扩容申请表，小程序与电脑端共用申请和配额。内测通过运维脚本手动开通；原版20/50/100/500G月价只作参考，不自动支付。两个API实例已逐个部署0.4.26，8次公网健康检查均200并覆盖两个实例。真实D1隔离账号完成申请、重复开通、取消及两端配额同步，测试记录和账号已清理；未给真实用户新增容量。开通命令和限制见[扩容验收与开通](../../docs/扩容空间验收与开通.md)。

## 电脑端会员套餐补全（0.4.24 · 2026-11-08）

`member/homeV2`独立返回原版需要的套餐数组，不再复用账号资料对象。目录与小程序同源：初级版199元/12个月、20G，高级版329元/12个月、40G，专业版499元/12个月、60G；包含12个月购买时长及完整权益对比。账号资料继续由`home/homeChild1`返回，并显示真实到期状态和中文等级。未配置支付时继续返回503，桌面显示“支付服务尚未开通”并禁用购买及升级。

两个API实例已逐个部署0.4.24，8次公网健康请求全200且覆盖两个实例，运行代码SHA256与本机构建一致。181项后端回归、18项桌面单测及两个窗口尺寸的4组原版/新版界面检查通过。本次没有数据库迁移、订单或会员写入，没有部署小程序或数据库网关。验收记录见 [电脑端会员套餐验收](../../../onefolio-pc/reports/2026-11-08-membership/README.md)。

2026-11-07 0.4.22同步邀请规则中的“初级版”名称，两个API逐个更新且健康；本次没有数据库迁移或网关部署。前端0.4.29登录与会员目录调整见 [验收记录](../../docs/登录与会员目录收敛验收.md)。

2026-11-07 已应用 `0011_referrals.sql` 并逐个更新两个API实例。邀请注册3天、奖励暂存、自动领取、跨实例幂等及老账号拒绝补绑均通过真实D1隔离账号验证，测试账号已清理。数据库网关本轮未部署。完整范围与限制见 [推荐好友得会员验收](../../docs/推荐好友得会员验收.md)。

## 微信扫码免确认码（0.4.23 · 2026-11-07）

电脑端和小程序移除四位确认码，扫码后手机点击确认即可授权。后端继续校验已登录账号、协议、二维码有效期和电脑私有领取凭证；保留取消、账号冲突和旧客户端字段兼容。沿用旧数据库列保存空字符串，无需迁移数据库。

两个API实例已逐个部署0.4.23，运行代码SHA256与本机构建一致，8次公网健康请求全200并覆盖两个实例；179项后端回归、18项桌面单测及3组桌面扫码流程检查通过。官方CLI已上传小程序开发版0.4.30，当前取码环境继续为develop；未切换体验版或提交正式审核。桌面新版已在后台重启并保留原有登录。

本轮开发者工具的真实wx.login遇到模拟器环境错误，未完成手机免确认码授权的运行验收；不以构建或上传成功代替真机扫码。证据见 [免确认码验收记录](../../evidence/desktop-wechat-no-code/2026-11-07/README.md)。

## 当前架构

```
SSH隧道 / 备案通过后的API域名
                 ↓
           Nginx :8080
            ↙         ↘
      api-1 :3000   api-2 :3000
            ↘         ↙
   HTTPS onefolio-db.xyyamsz.cn/query
                 ↓
      鉴权D1网关 Worker → 原Cloudflare D1

客户端 → 腾讯COS私有桶（签名直传、短时签名读取）
备案后：客户端 → media.one-folio.cloud CDN → COS
```

业务路由、鉴权、配额、COS控制在腾讯云运行。Cloudflare仅新增数据库网关，使用原 `yingji-db`，未将数据库迁到服务器。D1网关按批次调用原生 `DB.batch`，保持事务和并发约束；不把受管理API限流的D1管理接口作为业务数据通道。数据库网关独立密钥仅存本机忽略文件、Cloudflare Secret和服务器 `.env.server`；腾讯服务器没有Cloudflare账号管理令牌。

`onefolio-db.xyyamsz.cn` 已通过Cloudflare Custom Domain自动关联解析及HTTPS，从轻量服务器访问时TLS验证成功；未授权访问返回401。它是数据库服务间入口，不能作为小程序业务API地址。

## 入口与本机联调

2026-11-06按测试需要启用公网IP入口 `http://43.142.59.122`，由 `compose.ip.yaml` 将主机80端口映射到Nginx的8080端口。健康检查200、Tauri跨域预检204，API容器通过内部网络提供服务。HTTP明文传输账号凭证，仅用于临时联调。

在服务器 `/opt/onefolio/deploy` 执行 `sudo docker compose --env-file .env.server -f compose.yaml -f compose.ip.yaml up -d --no-deps ip-ingress` 可启用该入口。切换域名HTTPS时，先停止 `ip-ingress` 释放80端口，再启用 `compose.public.yaml` 中的入口。

项目根目录执行：

```sh
npm run backend:server:tunnel
```

另一个终端执行：

```sh
npm run build:weapp:server
curl --noproxy '*' http://43.142.59.122/health
```

当前小程序产物及默认构建使用 `http://43.142.59.122`，模拟器和真机均直接访问服务器，不依赖SSH隧道。上述隧道命令仅在需要本机转发时运行，搭配 `npm run build:weapp:tunnel` 可让模拟器连接 `http://127.0.0.1:8788`，真机仍连接服务器IP。本地构建 `npm run build:weapp:local` 仅在模拟器连接 `http://127.0.0.1:8787`。

HTTP IP仅用于当前调试，手机须开启小程序调试以跳过域名校验。备案通过、业务HTTPS配置和微信合法域名完成后，使用 `TARO_APP_API_BASE_URL=https://api.one-folio.cloud npm run build:weapp:server` 切换到正式发布域名。数据库网关域名不能给前端使用。

本次使用真实Cloudflare D1：迁移前线上有1个工作室、0条上传记录，迁移后原行逐项一致。Mac本地COS调试数据库（62个测试工作室、22条媒体）继续保留，没有自动导入线上D1。需要线上demo口令时，在backend执行 `node scripts/provision.mjs --remote`，从本机忽略文件 `.owner-access.json` 读取，不提交到Git。

## 配置与运维

服务器配置文件 `/opt/onefolio/deploy/.env.server` 权限600。参见 `.env.server.example`，COS使用当前账号的 `onefolio-dev-1319909213`、`ap-shanghai`，CDN_BASE_URL继续为空。COS长期密钥只允许该桶暂存和发布对象路径；前端不接触服务器密钥。

```sh
ssh 43.142.59.122
cd /opt/onefolio/deploy
sudo docker compose ps
sudo docker compose logs --tail 100 api-1 api-2 ingress
curl http://127.0.0.1:8080/health
```

每个API容器限制384MiB内存、0.75 CPU，使用非root用户、只读文件系统、关闭额外capabilities；日志轮转。`/live`为无数据库的存活检查，`/health`验证真实D1连接。两个API无本地会话或业务文件，会话、配额在D1共享。仅api-1执行清理，反馈图片使用`feedback-lifecycle.json`中的30天COS生命周期规则，匹配反馈专用`yingji/published/_feedback/`目录前缀；上传确认时发布到该目录，从对象最后修改时间起算30天，由COS每日扫描异步删除。北京时间每天03:00分页清理到期及未提交临时对象作为补充，失败项保留到下一次每日任务重试；其他常规清理每15分钟执行，避免正常运行时重复调度；若api-1持续不可用，需要恢复该实例以恢复清理任务。SIGTERM允许已有请求完成后退出。

同机两个容器支持进程故障隔离和逐个更新，不能抵御整台服务器故障；Nginx和主机仍为单点。

## 构建与逐个更新

在项目根目录运行以下命令，使用[部署脚本](../scripts/deploy-server.mjs)更新`43.142.59.122`上的两个API实例。首次使用先检查线上状态并预览步骤：

```sh
npm run deploy:server -- --check
npm run deploy:server -- --dry-run
```

发布前更新中文`CHANGELOG.md`并递增后端版本，再执行部署：

```sh
npm --prefix backend version patch --no-git-tag-version
npm run deploy:server
```

脚本先检查服务器、当前镜像、两个实例及Nginx入口，再执行本机类型检查和后端测试。测试包含Node构建，成功后通过SSH传输Dockerfile、锁文件与服务产物，在服务器隔离目录构建新镜像。服务器需要Python 3、Docker Compose和`flock`，SSH账号需要免交互执行`sudo`。

[服务器滚动更新脚本](rollout.sh)用文件锁串行部署，核对预检版本后备份环境文件和现有产物。先更新api-1，验证数据库连接、版本、代码SHA256及Nginx访问成功后，再更新api-2。任一步失败会先恢复最近更新的实例，验证其可访问后再恢复另一个实例。回滚失败时停止后续切换，并报告备份目录供人工检查。镜像与私有备份保存在服务器，执行日志保存在本机`backend/.tmp/deploy-server/`。

当前线上版本重复发布或低版本发布会被拒绝。涉及数据库结构变更的版本须先完成兼容性迁移，自动回滚范围为API镜像、环境文件及本机服务器产物。切换期间仍可能出现个别请求变慢或失败。

## 本轮验证

- 80项后端测试通过，包含数据库事务回滚和两个Node实例并发兑换口令；私有签名保留图片处理参数。
- 真腾讯服务器→HTTPS网关→D1的健康检查与两容器分流通过。
- 隔离账号完成一次性登录、会话跨容器、主页修改、图片/MP4真实COS直传、HEAD核验、复制发布、幂等确认、下载字节校验、匿名403、作品创建及公开浏览。
- 两个并发60000字节预占中仅一个成功，另一个409，没有超过测试配额。隔离账号及媒体均已清理，原线上数据保留。
- 分别停止api-1与api-2，共12次经Nginx的真实D1健康请求全200，停止实例恢复后两容器重新参与服务。
- Taro微信小程序构建及官方WXML/WXSS、JS语法检查通过；本轮没有模拟器截图或真机交互验收。

结构化证据见 `../../evidence/tencent-docker/2026-11-05/`，总进度和截图报告见 `../../reports/总进度与截图对比报告.html`。

## Fastify＋Pino 应用约定（0.4.0）

Fastify 5.12.8 管理HTTP生命周期、32KiB请求体上限和优雅退出，原业务路由保持兼容；Pino 10.4.0 将JSON逐行输出到stdout。镜像启用 `--enable-source-maps`，异常堆栈可定位到TypeScript源文件。依赖版本锁定在package-lock.json。

Nginx为每次请求生成32位十六进制requestId，覆盖客户端同名头，透传API与D1网关。响应带 `X-Request-ID`、`X-Onefolio-Instance` 和 `X-Onefolio-Version`；API错误JSON另含顶层 `requestId`。小程序的 `ApiRequestError` 保留该字段、状态码和业务错误码。内部5xx记录完整脱敏异常及cause，客户端显示通用错误。

常用事件为 `http.request.completed`、`dependency.d1.completed/failed`、`dependency.cos.completed/failed`、`upload.authorized`、`upload.confirm.started/completed/replayed` 和 `quota.committed`。D1记录批次数量、SQL指纹、耗时、上游状态及gatewayRequestId；COS记录操作、耗时、上游状态和COS requestId。上传以uploadId关联。授权头、Cookie、口令、密钥、签名参数和SQL参数不进入日志；不记录请求体，访问日志不含URL查询串。

只提供应用stdout和Docker自身轮转，采集、集中检索、告警由用户另行接入。没有新增日志平台服务。临时排障可在服务器执行：

```sh
cd /opt/onefolio/deploy
sudo docker compose --env-file .env.server logs --since 10m api-1 api-2 ingress
```

本次80项回归、25次请求的Nginx/API关联、54次D1请求标识匹配、4次COS控制操作均通过。图片/视频重复确认各只记一次配额提交；分别停止两个容器时共12次请求全200。证据见 `../../evidence/fastify/2026-11-05/`，验收报告见 `../../reports/2026-11-05/Fastify与Pino迁移验收.html`。

## 微信登录配置（0.4.1）

项目文件、开发者工具实际身份与两个API容器均使用 `wx50a91719f65ddb53`。工具基本信息已识别为“片刻留光”。修改project.config.json后，如果wx.getAccountInfoSync仍返回测试号，需在工具“详情→基本信息→AppId修改”同步；不能只凭CLI的Using AppID输出判断运行时已切换。

服务器 `.env.server` 需同时设置 `WECHAT_APP_ID` 与 `WECHAT_APP_SECRET`。AppID和AppSecret均已写入服务器私有环境文件并更新两个容器，健康接口wechatConfigured为true；腾讯服务器已成功向微信兑换身份。原始ID `gh_2c2c29ae7ea5` 不能替代AppSecret。密钥只存后端忽略文件及服务器环境文件，不进入Taro包或日志。

一键登录使用wx.login的code，不获取手机号。服务器向微信兑换openid后，通过单个D1事务完成首次账号创建、微信身份绑定与会话签发；已有绑定保留原工作室。初始基础配额20GiB，主页未发布，不自动公开用户资料。87项后端回归通过；模拟器wx.login已成功取到凭证，腾讯服务器到微信的真实凭证兑换已通过，用户已在iPhone进入完善资料页，服务端新账号与有效会话已核验；登录页图标已使用用户提供的透明圆角原图，已通过本机编译与模拟器显示验证。

### 作品密码版本兼容

0.4.4开始保存作品访问密码哈希并过滤访客媒体响应。已有受保护作品后，回滚必须使用保留该过滤逻辑的镜像；更早版本不识别新字段，会绕过作品密码保护。

## API域名接入准备（2026-11-05）

已在DNSPod保存`api.one-folio.cloud A 43.142.59.122`，默认线路，TTL 600；权威DNS查询已返回该IP。

控制台当前状态为“腾讯云审核已通过，待提交管局：域名实名未满3天”，尚无备案号。根据腾讯云[新增服务说明](https://cloud.tencent.com/document/product/243/53142)，备案完成前不开放公网业务服务。当前`/health`仍经SSH隧道访问，不能将域名解析成功报告成HTTPS API可用。

公网配置已准备在`nginx-public.conf`和`compose.public.yaml`，不改变现有本机8080入口。备案通过后，安装该域名有效证书到`/opt/onefolio/deploy/tls/api.one-folio.cloud/{fullchain.pem,privkey.pem}`，仅在腾讯轻量防火墙放行80/443，然后执行：

```sh
cd /opt/onefolio/deploy
sudo docker compose --env-file .env.server -f compose.yaml -f compose.public.yaml config --quiet
sudo docker compose --env-file .env.server -f compose.yaml -f compose.public.yaml up -d --no-deps public-ingress
curl --fail https://api.one-folio.cloud/health
```

TLS证书签发、自动续期、轻量防火墙放行和公网连通验证尚未完成；这些条件满足前，不切换当前调试产物。前端默认API地址已经是`https://api.one-folio.cloud`。小程序正式发布前，还需将该地址登记为微信request合法域名。

### 2026-11-06 解析复核

用户完成身份验证后，已在DNSPod确认A记录保存；权威DNS、1.1.1.1和8.8.8.8均返回43.142.59.122。当前控制台备案仍为“域名实名未满3天，待提交管局”，尚无备案号。两个API容器健康，内网入口版本0.4.10；公网443仍未启用，未切换调试产物。只读复核，未改业务代码或部署。证据见 `../../evidence/api-domain/2026-11-06/verification.json`。

### 2026-11-06 作品更新时间

0.4.11已逐个更新两个容器，118项回归通过，8次真实D1健康请求覆盖api-1/api-2；成功编辑记录服务端updatedAt，创建日期与手工顺序保留。前端0.4.7完成10项正常界面检查及4组设置页配对，详情见 `../../reports/2026-11-06/作品设置与更新时间验收.html`。未启用公网HTTPS或CDN。

## 主页小程序码（0.4.12）

`GET /v1/me/home-code`仅为已登录租户构造`pages/portfolio/index?home=…&isShare=1`，返回真实微信小程序码Base64和版本，不接收任意主页ID或上游URL。服务器使用`stable_token`并缓存令牌，各实例对同一主页短期缓存并合并并发取码；令牌失效最多刷新重试一次。扫码仍遵循现有游客主页公开、作品隐藏与密码权限，不因获取码而自动公开主页。

当前服务端`WECHAT_CODE_ENV=develop`，便于尚未正式发布的小程序在开发版调试；上线前改为`release`并完成正式版扫码验收。默认值为`release`。二维码由微信接口返回，不是COS媒体对象，不增加作品存储配额；接口响应不包含AppSecret或access_token。两实例生成的JPEG可能不同，截图配对须使用各状态实际显示的同一码字节。

原版通过`getCardInfo`提供码图，新版直接写入微信沙箱，离开名片时清理临时图片。生成成功、开发者工具展示、真实微信扫码与相册保存分别验收；后两项不能由服务端200推定。当前使用`getwxacode`，尚未迁移到不限数量的scene短码接口；该接口配额和正式发布前容量需另行核对。


## PC微信扫码后端发布（0.4.15 · 2026-11-06）

已备份原D1数据库，应用 `0006_desktop.sql` 与 `0007_desktop_wechat_login.sql`，并逐个更新两个API容器至 `onefolio-api:0.4.15`。两个容器健康，运行代码SHA256与本机构建一致。旧镜像和服务器环境文件备份保留，D1备份在本机忽略目录，权限600。

发布入口检查发现0.4.14将无正文的OPTIONS响应当作JSON解析，导致PC跨域预检500。0.4.15修复该处理，四类Origin及普通JSON错误响应的新增回归已通过，完整后端回归共136项通过。0.4.14仅作为发布过程中的历史镜像保留，修复版运行于两个实例。

修复版滚动更新期间14次Nginx健康请求全部200，发布后8次健康请求覆盖两个实例。Tauri跨域预检返回204，协议校验返回400，未登录PC资料返回401，原有公开接口正常。部署后的真实微信取码、跨实例确认与幂等领取、同一账号资料、退出后拒绝重新领取、取消和过期共7组检查通过，隔离QA账号和会话已清理。

当前联调入口继续通过SSH隧道 `http://127.0.0.1:8788`，微信码版本为 `develop`。本次仅发布后端。手机确认使用隔离账号的认证API请求验收，小程序确认页上传、真机扫码和公网HTTPS配置另行完成。

结构化记录见 `../../evidence/wechat-desktop/2026-11-06/deployment.json`、`deployment-entry.json` 和 `deployment-runtime.json`。


## 腾讯云API运维与TLS准备（2026-11-06）

本机已安装官方TCCLI和Python SDK，使用私有 `~/.tccli/onefolio.credential` 与 `onefolio.configure`，权限600；轻量服务器、SSL和DNSPod查询均通过。后续腾讯云资源管理使用该API配置，管理密钥保存在本机用户目录。

已通过SSL API为 `api.one-folio.cloud` 申请免费证书 `c9TY09kD`，通过DNSPod添加 `_dnsauth.api` TXT验证记录，证书已签发，有效期至2027-02-04 10:59:59（北京时间）。证书链和私钥已安装到服务器 `/opt/onefolio/deploy/tls/api.one-folio.cloud/`，文件权限600。后续续期需要在到期前办理，当前已完成本次签发和安装。

使用临时回环HTTPS入口 `127.0.0.1:8443` 核验真实域名SNI、证书链、0.4.15后端健康、Tauri OPTIONS 204及未登录资料401，全部通过，临时验证容器已停止。公网443仍按现有备案要求等待启用；最近控制台核验为域名实名未满3天、待提交管局。证据见同级PC项目 `reports/api-domain-connection.json`。

## 媒体回收0.4.16（默认关闭）

`0008_media_release.sql` 增加回收标记、容量触发器及COS删除队列。0008迁移已应用，两个实例已部署0.4.16。本地150项回归与独立QA的9组真实COS/D1验证通过；测试后QA数据和对象已清理，两实例回收开关均已恢复关闭。`MEDIA_RELEASE_TENANTS` 默认为空，逗号分隔指定独立QA账号；`*` 代表全部账号，暂勿使用。

发布顺序：先应用0008迁移，再更新两个API实例且保持开关为空，确认全部实例识别回收标记后，仅给独立QA账号启用；实际删除属于该QA账号的临时测试文件，核对真实COS、容量和前端。不得在旧读取实例仍运行时启用。回退时关闭开关并保留能识别标记的新代码，不能直接切回旧镜像。

删除作品不会释放其他作品、主页资料、电脑端记录或公开案例仍引用的文件；未绑定作品的历史上传也不自动回收。容量在数据库事务完成时释放，物理文件由api-1现有15分钟清理任务每批最多30个删除，失败留队列重试。此为应用层额度，不代表COS账单或备份/版本立即消失，也不清理CDN缓存。图片与视频编辑替换后的历史孤立文件回收不在本次候选范围。

实际发布先保持空开关更新两实例，再仅给独立QA启用，测试结束再次关闭。最终实例代码SHA256与本机一致；Nginx8次健康分流及3组入口检查通过。证据：`../../evidence/media-release/2026-11-06/`。真实验证手动调用同一清理函数，没有等待15分钟定时触发，也没有新增小程序运行截图。


## 模板会员权限0.4.17

小程序与已有兼容接口共用模板授权规则：未开通、到期及原版枚举 SELF_MONTH（6）只允许免费模板；基础会员允许5套，高级及以上允许全部10套。`home.memberStatus` 为归一化的VIP枚举0–6，不是原版API的原始会员状态。旧数据缺少该字段时才回退到套餐等级。拒绝切换返回 `TEMPLATE_PLAN_REQUIRED`，不更新主页或版本。

本地154项回归通过（包含400组模板权限HTTP组合）；腾讯双容器0.4.17与真实D1完成24次权限请求、26组检查，6个临时QA账号已清理。滚动发布采样17次健康请求均成功，仅代表采样结果。媒体回收开关仍为空/关闭；支付仍缺少商户配置。证据见 `evidence/template-membership/2026-11-06`。

## 作品访问记录（0.4.18）

`0009_work_access.sql` 只新增访问记录表，已在迁移前导出数据库备份。登录访客通过密码后，记录按访客、主页、作品隔离；记录中的密码哈希版本与当前作品比较，改密后必须重新验证，隐藏、删除或主页未公开时不能读取。`GET/POST /v1/me/work-access/:homeId/:workId` 使用现有会话鉴权，不接收客户端提供的访客身份。前端不会因访问密码错误而退出登录。

本版仍保留匿名临时解锁接口；原版匿名访客登录接续尚未对齐。两个API容器依次发布，数据库网关Worker没有重新部署；回滚API镜像可保留新表，不需要破坏性回滚数据库。迁移备份保存在本机忽略目录，不进入报告或Git。

## 小程序档期接口（0.4.19）

新增 `/v1/me/schedules` 及 `/:id` 的读取、新建、修改、删除，`/types`、`/types/order`、`/settings`。只向已鉴权账号开放，复用 `desktop_records` 中的 schedule/scheduleType 和已有版本事务；没有新增数据库表或部署Worker。新接口仅读取已入库类型，避免把旧兼容层的虚拟回退类型当成账号真实数据。姓名、真实日期、金额、类型/套餐归属、备注图片和预约设置均由后端校验，自定义场次采用原版maxQuantity字段。

165项后端回归及8组双实例/D1检查通过，两个API顺序升级健康。小程序8页代码和官方编译预览通过，但模拟器文件索引异常，当前版本UI与配对截图尚未验收；不能将接口检查当作整款通过。详见项目报告目录。

## 微信虚拟支付

配置 `WECHAT_VIRTUAL_OFFER_ID`、`WECHAT_VIRTUAL_APP_KEY` 和 `WECHAT_VIRTUAL_ENV`，现网环境为0。AppKey保存在服务器私密环境文件。商品映射集中在 `src/domain/payment-products.ts`。

小程序调用服务端下单后使用 `wx.requestVirtualPayment`。服务端通过微信 `query_order` 核验单号、环境、金额、透传凭据和支付状态，在数据库事务内幂等发放权益，再调用 `notify_provide_goods` 确认发货。后台每5分钟查单补单，每轮最多5单，已发放订单每24小时复核退款状态。

同档续费从原到期日顺延12个自然月。升级按剩余自然月计算差价并沿用原到期日，使用微信 `activitySellingPrice`。扩容按剩余自然月数购买，与会员同日到期。扩容到期后保留已有文件，额度不足时阻止新增上传。权益基线保留已有套餐和手工扩容，管理员显式重新分配后以其分配结果为准。

1元实付测试已结束，管理员与其他账号的新订单均使用正式商品和正常升级、扩容计价。历史订单继续按落单时保存的实付金额查单、发货及处理退款。

## 独立账号多人管理（1.1.20）

`0010_collaboration.sql`新增成员关系、邀请记录和会话工作台范围，不迁移或共享账号密码。邀请7天有效且只可由一个账号接受，数据库保存令牌散列。所有成员沿用主账号的业务数据和存储配额，个人微信身份和本人工作台保持独立。

只有主账号可发起、撤销邀请、修改成员权限及移除成员。完整业务成员可以管理主页、作品、套餐、档期等业务；受限成员只可使用作品、套餐、档期及相关上传、分类、展示设置接口。成员不获得主账号的身份设置、注销或平台管理员权限。协作支付校验实际成员的微信账号，权益发放给所管理工作台。

小程序通过“切换工作台”领取绑定目标工作台的新会话，实际登录账号保持为成员本人。每次业务请求从数据库重新校验关系和权限，移除或降权后不依赖客户端缓存。主账号会员失效时暂停协作业务访问，成员仍可回到本人工作台。成员退出当前协作后不修改他人的资料或账号。

会话用`workspace_id`与`workspace_auth_version`标记协作范围，普通`auth_version`置为-1。旧版服务会拒绝这类会话，避免滚动更新或回滚时将目标工作台请求误当作成员个人业务。普通登录、微信扫码登录和平台管理员鉴权继续使用实际账号。

接口：`GET /v1/me/collaboration`、`POST /v1/me/collaboration/invitations`、`DELETE /v1/me/collaboration/invitations/:id`、`GET /v1/collaboration/invitations/:token`、`POST /v1/me/collaboration/invitations/:token/accept`、`PATCH/DELETE /v1/me/collaboration/members/:id`、`GET /v1/me/collaboration/workspaces`、`POST /v1/me/collaboration/switch`。受限协作工作台不开放旧PC兼容接口；本次切换工作台入口在小程序。
