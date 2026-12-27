# MoonTV

<div align="center">
  <img src="public/logo.png" alt="MoonTV Logo" width="120">
</div>

> 🎬 **MoonTV** 是一个开箱即用的、跨平台的影视聚合播放器。它基于 **Next.js 14** + **Tailwind&nbsp;CSS** + **TypeScript** 构建，支持多资源搜索、在线播放、收藏同步、播放记录、本地/云端存储，让你可以随时随地畅享海量免费影视内容。

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-14-000?logo=nextdotjs)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-38bdf8?logo=tailwindcss)
![TypeScript](https://img.shields.io/badge/TypeScript-4.x-3178c6?logo=typescript)
![License](https://img.shields.io/badge/License-MIT-green)
![Docker Ready](https://img.shields.io/badge/Docker-ready-blue?logo=docker)

</div>

---

## ✨ 功能特性

- **精选放映**　在首页点缩略图、用方向键或在手机上左右滑动，切换四幅原创主题画面。热门推荐暂不可用时显示精选片单，点标题旁的刷新按钮可重试。插画仅用于选片，实际播放取决于站点配置的片源。
- **随心看**　从首页推荐、轻松、烧脑、治愈或个人收藏中抽一张电影票。默认跳过有观看记录的影片，同一轮抽片不会重复。
- **我的片单**　点海报上的「+」可以先记下想看的片名，无需选择片源。「想看」按账号保存在当前浏览器里。「收藏」保留具体片源，支持按观看进度筛选，可与观看记录一起使用站点配置的云存储。
- **影院模式**　播放时收起选集栏，按 Esc 恢复。长剧支持分页、倒序选集。焦点在集数上时，按方向键移动，回车播放，按 `Alt + ←/→` 切换上一集或下一集。搜索、选源和缓冲时，粒子汇聚成月牙播放标志，开启系统的「减少动态效果」后改用静态图标。
- **睡眠定时**　在播放器上方选择 15、30、45、60 分钟或本集结束暂停。设置仅在当前播放页生效。
- **分区浏览**　开启成人专区后，首页显示「18+ 专区」。普通搜索只返回普通分类，专区搜索只返回匹配成人分类标签的条目。专区收藏、观看进度和跳过设置独立保存，搜索词不写入站内历史。进入时的年龄提示是用户自我确认。分类依赖第三方片源，旧记录保留在原区。
- **内置代理**　在用户菜单的「设置」中选择「本站内置」，无需填写代理地址。豆瓣片单默认由本站获取，海报默认直连（管理员设置了代理时跟随站点配置）。切换线路会保留已应用的自定义地址。
- **快捷搜索**　按 `/`、`Ctrl + K` 或 `⌘ + K` 打开搜索。用上下方向键选取搜索建议，回车确认。

- 🔍 **多源聚合搜索**：内置数十个免费资源站点，一次搜索立刻返回全源结果。
- 📄 **丰富详情页**：支持剧集列表、演员、年份、简介等完整信息展示。
- ▶️ **流畅在线播放**：集成 HLS.js & ArtPlayer。
- ❤️ **收藏 + 继续观看**：支持 Redis/D1/Upstash 存储，多端同步进度。
- 📱 **PWA**：支持安装到桌面或主屏。离线时显示重试页，仅预缓存静态界面资源，影片播放需要网络。
- 🌗 **响应式布局**：桌面顶栏 + 手机悬浮底栏，自适应各种屏幕尺寸。
- 🚀 **极简部署**：一条 Docker 命令即可将完整服务跑起来，或免费部署到 Vercel 和 Cloudflare。
- 👿 **智能去广告**：自动跳过视频中的切片广告（实验性）

<details>
  <summary>点击查看项目截图</summary>
  <img src="public/screenshot1.png" alt="首页精选放映与影片推荐" width="960">
  <img src="public/screenshot2.png" alt="随心看抽片" width="960">
  <img src="public/screenshot3.png" alt="手机端首页" width="340">
</details>

## 🗺 目录

- [技术栈](#技术栈)
- [部署](#部署)
- [Docker Compose 最佳实践](#Docker-Compose-最佳实践)
- [环境变量](#环境变量)
- [配置说明](#配置说明)
- [管理员配置](#管理员配置)
- [AndroidTV 使用](#AndroidTV-使用)
- [Roadmap](#roadmap)
- [安全与隐私提醒](#安全与隐私提醒)
- [License](#license)
- [致谢](#致谢)

## 技术栈

| 分类      | 主要依赖                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------- |
| 前端框架  | [Next.js 14](https://nextjs.org/) · App Router                                                        |
| UI & 样式 | [Tailwind&nbsp;CSS 3](https://tailwindcss.com/)                                                       |
| 语言      | TypeScript 4                                                                                          |
| 播放器    | [ArtPlayer](https://github.com/zhw2590582/ArtPlayer) · [HLS.js](https://github.com/video-dev/hls.js/) |
| 代码质量  | ESLint · Prettier · Jest                                                                              |
| 部署      | Docker · Vercel · CloudFlare pages                                                                    |

## 部署

本项目**支持 Vercel、Docker 和 Cloudflare** 部署。

存储支持矩阵

|               | Docker | Vercel | Cloudflare |
| :-----------: | :----: | :----: | :--------: |
| localstorage  |   ✅   |   ✅   |     ✅     |
|  原生 redis   |   ✅   |        |            |
| Cloudflare D1 |        |        |     ✅     |
| Upstash Redis |   ☑️   |   ✅   |     ☑️     |

✅：经测试支持

☑️：理论上支持，未测试

除 localstorage 方式外，其他方式都支持多账户、记录同步和管理页面

### Vercel 部署

#### 普通部署（localstorage）

1. **Fork** 本仓库到你的 GitHub 账户。
2. 登陆 [Vercel](https://vercel.com/)，点击 **Add New → Project**，选择 Fork 后的仓库。
3. 设置 PASSWORD 环境变量。
4. 保持默认设置完成首次部署。
5. 如需自定义 `config.json`，请直接修改 Fork 后仓库中该文件。
6. 每次 Push 到 `main` 分支将自动触发重新构建。

部署完成后即可通过分配的域名访问，也可以绑定自定义域名。

#### Upstash Redis 支持

0. 完成普通部署并成功访问。
1. 在 [upstash](https://upstash.com/) 注册账号并新建一个 Redis 实例，名称任意。
2. 复制新数据库的 **HTTPS ENDPOINT 和 TOKEN**
3. 返回你的 Vercel 项目，新增环境变量 **UPSTASH_URL 和 UPSTASH_TOKEN**，值为第二步复制的 endpoint 和 token
4. 设置环境变量 NEXT_PUBLIC_STORAGE_TYPE，值为 **upstash**；设置 USERNAME 和 PASSWORD 作为站长账号
5. 重试部署

### Cloudflare 部署

Pages 使用控制台管理绑定和兼容性设置。原独立 Worker 的配置已移至 `wrangler.workers.jsonc`，仅在部署该 Worker 时显式指定 `--config wrangler.workers.jsonc`。

#### 普通部署（localstorage）

1. **Fork** 本仓库到你的 GitHub 账户。
2. 登陆 [Cloudflare](https://cloudflare.com)，点击 **计算（Workers）-> Workers 和 Pages**，点击创建
3. 选择 Pages，导入现有的 Git 存储库，选择 Fork 后的仓库
4. 构建命令填写 **pnpm run pages:build**，预设框架为无，**构建输出目录**为 `.vercel/output/static`
5. 使用 Node.js 22.16.0 和 pnpm 10.12.4，在生产与预览环境中将兼容性标志设置为 `nodejs_compat`，兼容日期选择 2025-06-01 或更新的有效日期
6. 首次部署完成后进入设置，新增 PASSWORD 密钥（变量和机密下），而后重试部署。
7. 如需自定义 `config.json`，请直接修改 Fork 后仓库中该文件。
8. 每次 Push 到 `main` 分支将自动触发重新构建。

#### D1、账号同步和注册邮箱验证

参见 [Cloudflare 配置说明](D1初始化.md)。支持脚本配置或控制台手动绑定。已有账号可以继续使用用户名和密码。Pages 的 D1 绑定只在 Cloudflare 内生效，Vercel 上的实例不会自动共享这份数据库。

### Docker 部署

#### 1. 直接运行（最简单，localstorage）

```bash
# 拉取预构建镜像
docker pull ghcr.io/senshinya/moontv:latest

# 运行容器
# -d: 后台运行  -p: 映射端口 3000 -> 3000
docker run -d --name moontv -p 3000:3000 --env PASSWORD=your_password ghcr.io/senshinya/moontv:latest
```

访问 `http://服务器 IP:3000` 即可。（需自行到服务器控制台放通 `3000` 端口）

## Docker Compose 最佳实践

### 从本仓库启动账号版

仓库内的 `compose.yaml` 会从当前源码构建 MoonTV，配套启动 Redis 7。需要 Docker 和 Compose v2。先在仓库根目录的 `.env` 中设置 `USERNAME` 和高强度的 `PASSWORD`。请保管好站长密码，它也用于签发登录会话。不要将 `.env` 提交到 Git。

```sh
docker compose up --build -d
docker compose ps
```

- 默认仅监听主机回环地址的 3000 端口，可用 `MOONTV_PORT` 更改端口。多设备使用时，在服务器上通过 HTTPS 反向代理访问同一站点。无需公开 Redis 端口。
- 这份 Compose 配置在新数据库上默认开放注册。私有站点可在首次启动前设置 `NEXT_PUBLIC_ENABLE_REGISTER=false`。已有站点在管理后台切换注册，数据库保存的开关优先。开放注册时可从登录页或 `/login?mode=register` 创建账号。
- 用户名支持 2–32 位文字、数字、下划线或短横线。新密码长度为 8–128 位。升级后需要重新登录。旧版明文密码仍可登录，建议升级后立即改密，以便改为加盐哈希存储。改密会撤销原会话对账号数据的访问。
- 收藏、播放进度、搜索历史和片头片尾设置按账号保存。联网操作会写入服务器，页面可见时每分钟刷新，返回页面或恢复联网也会刷新。点击顶部云图标可立即刷新。写入失败请重做该操作，刷新只拉取服务器上的数据。多设备同时修改同一条记录时，以服务器最后写入为准。
- Redis 数据保存在 `library` 卷中。请定期备份，避免使用会移除数据卷的 `docker compose down -v`。本地模式继续使用原浏览器数据，不会自动把本地历史上传到账号。
- 仅在独立测试实例中，使用 Node.js 20 运行 `node scripts/check-sync.mjs http://127.0.0.1:3000`。测试需要开放注册，会创建两个随机用户并验证多会话同步、用户隔离和改密。

以下示例使用上游预构建镜像。如需本分支的改动，请使用上面的源码构建方式。

### local storage 版本

```yaml
services:
  moontv-core:
    image: ghcr.io/senshinya/moontv:latest
    container_name: moontv-core
    restart: unless-stopped
    ports:
      - '3000:3000'
    environment:
      - PASSWORD=your_password
    # 如需自定义配置，可挂载文件
    # volumes:
    #   - ./config.json:/app/config.json:ro
```

### Redis 版本（推荐，多账户数据隔离，跨设备同步）

```yaml
services:
  moontv-core:
    image: ghcr.io/senshinya/moontv:latest
    container_name: moontv-core
    restart: unless-stopped
    ports:
      - '3000:3000'
    environment:
      - USERNAME=admin
      - PASSWORD=admin_password
      - NEXT_PUBLIC_STORAGE_TYPE=redis
      - REDIS_URL=redis://moontv-redis:6379
      - NEXT_PUBLIC_ENABLE_REGISTER=true
    networks:
      - moontv-network
    depends_on:
      - moontv-redis
    # 如需自定义配置，可挂载文件
    # volumes:
    #   - ./config.json:/app/config.json:ro
  moontv-redis:
    image: redis:alpine
    container_name: moontv-redis
    restart: unless-stopped
    networks:
      - moontv-network
    # 如需持久化
    # volumes:
    #   - ./data:/data
networks:
  moontv-network:
    driver: bridge
```

## 自动同步最近更改

建议在 fork 的仓库中启用本仓库自带的 GitHub Actions 自动同步功能（见 `.github/workflows/sync.yml`）。

如需手动同步主仓库更新，也可以使用 GitHub 官方的 [Sync fork](https://docs.github.com/cn/github/collaborating-with-issues-and-pull-requests/syncing-a-fork) 功能。

## 访客模式

登录页选择 **以访客身份进入**，无需创建账号。想看、收藏、播放进度、搜索历史和跳过片头片尾的设置只保存在当前浏览器。退出访客模式后记录保留，重新进入时可继续观看。登录账号不会合并或上传这些数据。共用同一浏览器的人可以看到访客记录，清除网站数据后无法恢复。

点击访客入口会播放约 7 秒的带声音过场，点按画面或按 Esc 可跳过。系统开启「减少动态效果」时自动跳过画面和声音。过场的淡入淡出参考了[这篇 CSS 教程](https://jjaw.cn/2023/11/28/ysstart/)。「原神，启动！」喊声取自 [pamaforce/op-start-up 的 OPGo.mp3](https://github.com/pamaforce/op-start-up/blob/3de9edccf53575b02bb878b1d9c08c738aa5daae/OPGo.mp3)，由本站直接提供。

访客默认开启「默认聚合搜索结果」和「启用优选和测速」，豆瓣和图片代理均使用「本站内置」。访客的调整只保存在当前浏览器，与普通账号的设置分开。点击「本地设置」中的「重置」可恢复以上默认值。

默认仅在已设置站点密码、`NEXT_PUBLIC_ENABLE_REGISTER=true` 且管理面板允许注册的账号站点显示。要独立开放访客入口，可设置 `ENABLE_GUEST=true`。这允许任何人免登录搜索和播放，私人站点请设置 `ENABLE_GUEST=false`，同时停止已有访客的访问。访客不能使用账号同步、修改密码或进入管理面板。内置图片代理对访客只代理豆瓣封面。

## 环境变量

| 变量                              | 说明                                    | 可选值                           | 默认值                                                                                                                     |
| --------------------------------- | --------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| USERNAME                          | 非 localstorage 部署时的管理员账号      | 任意字符串                       | （空）                                                                                                                     |
| PASSWORD                          | 非 localstorage 部署时为管理员密码      | 任意字符串                       | （空）                                                                                                                     |
| SITE_NAME                         | 站点名称                                | 任意字符串                       | MoonTV                                                                                                                     |
| ANNOUNCEMENT                      | 站点公告                                | 任意字符串                       | 本网站仅提供影视信息搜索服务，所有内容均来自第三方网站。本站不存储任何视频资源，不对任何内容的准确性、合法性、完整性负责。 |
| NEXT_PUBLIC_STORAGE_TYPE          | 播放记录/收藏的存储方式                 | localstorage、redis、d1、upstash | localstorage                                                                                                               |
| REDIS_URL                         | redis 连接 url                          | 连接 url                         | 空                                                                                                                         |
| UPSTASH_URL                       | upstash redis 连接 url                  | 连接 url                         | 空                                                                                                                         |
| UPSTASH_TOKEN                     | upstash redis 连接 token                | 连接 token                       | 空                                                                                                                         |
| NEXT_PUBLIC_ENABLE_REGISTER       | 新数据库初始注册开关，限非 localstorage | true / false                     | false                                                                                                                      |
| ENABLE_GUEST                      | 独立控制访客模式                        | true / false                     | 跟随公开注册状态，纯密码站点默认关闭                                                                                       |
| NEXT_PUBLIC_SEARCH_MAX_PAGE       | 搜索接口可拉取的最大页数                | 1-50                             | 5                                                                                                                          |
| NEXT_PUBLIC_IMAGE_PROXY           | 默认的浏览器端图片代理                  | url prefix                       | (空)                                                                                                                       |
| NEXT_PUBLIC_DOUBAN_PROXY          | 默认的浏览器端豆瓣数据代理              | url prefix                       | (空)                                                                                                                       |
| NEXT_PUBLIC_DISABLE_YELLOW_FILTER | 开放独立成人专区，普通区保持过滤        | true/false                       | false                                                                                                                      |

## 配置说明

所有可自定义项集中在根目录的 `config.json` 中：

```json
{
  "cache_time": 7200,
  "api_site": {
    "dyttzy": {
      "api": "http://caiji.dyttzyapi.com/api.php/provide/vod",
      "name": "电影天堂资源",
      "detail": "http://caiji.dyttzyapi.com"
    }
    // ...更多站点
  },
  "custom_category": [
    {
      "name": "华语",
      "type": "movie",
      "query": "华语"
    }
  ]
}
```

- `cache_time`：接口缓存时间（秒）。
- `api_site`：你可以增删或替换任何资源站，字段说明：
  - `key`：唯一标识，保持小写字母/数字。
  - `api`：资源站提供的 `vod` JSON API 根地址。
  - `name`：在人机界面中展示的名称。
  - `detail`：（可选）部分无法通过 API 获取剧集详情的站点，需要提供网页详情根 URL，用于爬取。
- `custom_category`：自定义分类配置，用于在导航中添加个性化的影视分类。以 type + query 作为唯一标识。支持以下字段：
  - `name`：分类显示名称（可选，如不提供则使用 query 作为显示名）
  - `type`：分类类型，支持 `movie`（电影）或 `tv`（电视剧）
  - `query`：搜索关键词，用于在豆瓣 API 中搜索相关内容

custom_category 支持的自定义分类已知如下：

- movie：热门、最新、经典、豆瓣高分、冷门佳片、华语、欧美、韩国、日本、动作、喜剧、爱情、科幻、悬疑、恐怖、治愈
- tv：热门、美剧、英剧、韩剧、日剧、国产剧、港剧、日本动画、综艺、纪录片

也可输入如 "哈利波特" 效果等同于豆瓣搜索

MoonTV 支持标准的苹果 CMS V10 API 格式。

修改后 **无需重新构建**，服务会在启动时读取一次。

## 管理员配置

**该特性目前仅支持通过非 localstorage 存储的部署方式使用**

支持在运行时动态变更服务配置

设置环境变量 USERNAME 和 PASSWORD 即为站长用户，站长可设置用户为管理员

站长或管理员访问 `/admin` 即可进行管理员配置

## AndroidTV 使用

目前该项目可以配合 [OrionTV](https://github.com/zimplexing/OrionTV) 在 Android TV 上使用，可以直接作为 OrionTV 后端

暂时收藏夹与播放记录和网页端隔离，后续会支持同步用户数据

## Roadmap

- [x] 深色模式
- [x] 持久化存储
- [x] 多账户

## 安全与隐私提醒

### 请设置密码保护并关闭公网注册

为了您的安全和避免潜在的法律风险，我们要求在部署时设置密码保护并**强烈建议关闭公网注册**：

- **避免公开访问**：不设置密码的实例任何人都可以访问，可能被恶意利用
- **防范版权风险**：公开的视频搜索服务可能面临版权方的投诉举报
- **保护个人隐私**：设置密码可以限制访问范围，保护您的使用记录

### 部署要求

1. **设置环境变量 `PASSWORD`**：为您的实例设置一个强密码
2. **仅供个人使用**：请勿将您的实例链接公开分享或传播
3. **遵守当地法律**：请确保您的使用行为符合当地法律法规

### 重要声明

- 本项目仅供学习和个人使用
- 请勿将部署的实例用于商业用途或公开服务
- 如因公开分享导致的任何法律问题，用户需自行承担责任
- 项目开发者不对用户的使用行为承担任何法律责任

## License

[MIT](LICENSE) © 2025 MoonTV & Contributors

## 致谢

- [ts-nextjs-tailwind-starter](https://github.com/theodorusclarence/ts-nextjs-tailwind-starter) — 项目最初基于该脚手架。
- [LibreTV](https://github.com/LibreSpark/LibreTV) — 由此启发，站在巨人的肩膀上。
- [ArtPlayer](https://github.com/zhw2590582/ArtPlayer) — 提供强大的网页视频播放器。
- [HLS.js](https://github.com/video-dev/hls.js) — 实现 HLS 流媒体在浏览器中的播放支持。
- 感谢所有提供免费影视接口的站点。

---

## Star 趋势

[![Stargazers over time](https://starchart.cc/senshinya/MoonTV.svg?variant=adaptive)](https://starchart.cc/senshinya/MoonTV)
