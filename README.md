# 开源小红书 · GitNote（手机移动端 PWA）

像刷小红书一样在手机上刷 GitHub 热门开源项目，内置 **Gemini 免费 API** 自动翻译成大白话，点开就能看懂每个项目是干嘛的、适合谁、怎么上手，还能直接在“评论区”追问 AI。

> 抓取 GitHub Trending 与 README 的基础思路参考自 MIT 开源项目 [LeaderOnePro/GitTok](https://github.com/LeaderOnePro/GitTok)。

## 功能亮点

- **移动端优先小红书双列瀑布流**：针对手机触控优化，支持安全区适配、下拉刷新 / 触底加载、分类筛选、关键词热搜与本地收藏。
- **0 元免费接入 Gemini**：在「我的」页面粘贴 Google AI Studio 免费 API Key，自动探测当前账号可用的免费高速模型（优先 Flash-Lite / Flash），失效自动回退。
- **批量省额度翻译**：瀑布流标题采用 8 张卡片合并为 1 次 AI 请求，并做本地 + 服务端双层缓存。
- **沉浸式笔记详情页**：支持左右滑动的封面图 + README 实拍截图轮播、一句话说人话、核心亮点、上手难度标签、原版简介翻译、可折叠英文 README 与仿评论区「问问 Gemini」对话。
- **PWA 伪原生体验**：支持 Safari / Chrome「添加到主屏幕」，像独立 App 一样全屏运行。

## 本地启动与手机访问

```powershell
cd D:\Projects\gitnote-mobile
npm.cmd install
npm.cmd start
```

启动后终端会打印本机、局域网 Wi-Fi 与 Tailscale 地址：

- 电脑预览：`http://localhost:3000`
- 同 Wi-Fi 手机：`http://<你的电脑局域网IP>:3000`
- Tailscale 远程手机：`http://<你的TailscaleIP>:3000`

### 添加到手机主屏幕

- **iPhone (Safari)**：打开地址 → 点击底部「分享」图标 →「添加到主屏幕」。
- **Android (Chrome)**：打开地址 → 点击右上角菜单 →「安装应用」或「添加到主屏幕」。

## 免费配置 Gemini API Key（无需绑卡）

1. 打开 https://aistudio.google.com/apikey 登录谷歌账号，点击 **Create API Key**（选择免费层项目即可）。
2. 打开本 App 底部 **「我的」** → 粘贴 API Key。
3. 点击 **「测试连接 & 自动选免费模型」**，显示绿色已连接后即可自动翻译。

> 说明：网页版 Gemini 会员与 Gemini API 属于两套独立计费系统，不能互相通用；但 Google AI Studio 提供免费调用额度，个人刷 GitHub 完全够用。API Key 仅保存在你自己的手机浏览器 `localStorage` 中，随请求转发给 Gemini 官方接口。

## 一键部署到 Vercel（出门用 4G/5G 也能刷）

1. 将本项目推送到你自己的 GitHub 仓库。
2. 登录 [Vercel](https://vercel.com) → **Add New Project** → 导入仓库，保持默认设置点击 **Deploy**。
3. 打开 Vercel 分配的 `https://*.vercel.app` 域名，在手机上添加到主屏幕即可全天候使用。
