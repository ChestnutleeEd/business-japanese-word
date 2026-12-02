# BJT 商务日语练习

包含单词识别训练和听写练习，无需安装前端依赖。

## 直接使用

双击项目根目录的 `index.html`。在学习首页选择「学习新单词」或「复习已学单词」。新词来自未作答的词条，复习优先安排到期词。当天没有到期词时，也可以回顾之前练过的词。识别和听写的作答记录都计入首页的已学词数。

单词识别根据假名选择日语单词和中文意思，每组四个选项。部分同音词题提供日语填空例句。确认后核对两项答案，每轮最多十题，轮末显示得分。

顶部可在首页、单词识别、听写练习、词库和收藏笔记之间切换。切换时保留当前题和已输入的答案。朗读由设备提供，需有可用的日语语音。

单词识别中任意一项答错，该词会进入「错题本」。点击「复习错题」可集中复习，复习时两项都答对的词会从错题本移出。错题本保存在当前浏览器，也包含在学习备份中。

单词识别的左侧工具区可随时将当前词「标为已熟悉」。作答前点击会跳过该题。听写可在交卷后标记。已熟悉的词会从后续题目、识别干扰选项和复习中跳过。在首页或「全部词库 → 已熟悉」可查看、搜索和取消标记。熟悉标记会随学习备份导出。

「今日复习」按设备日期显示到期词，每轮最多十题。首次答对后隔 1 天复习，之后到期答对的间隔依次为 2、4、7、15、30 天。答错后当天可重练，答对再从 1 天开始。复习记录包含在学习备份中。

在「学习设置」点击「重置学习进度」，输入「重置」并确认，可以清空本浏览器中的识别、听写、错题和复习记录。收藏、笔记、已熟悉标记、词条修订和设置会保留。

「商务场景」提供额外的分类练习。已整理用法的日语选项会在交卷后显示搭配、例句和译文。带「原书例句」的条目链接到词汇附录的印刷页，资料中的附录页码与词库沿用的原 PDF 文件页码相差 8 页。

旧的 `standalone/BJT单词听写笔记本.html` 仍可单独打开，并内置原书 27 页 PDF。若此前在这个独立文件积累了听写进度或收藏，打开旧文件，在「学习设置」导出备份，再到根目录入口导入。

## 继续开发

1. 在 VS Code 或 Codex 中打开整个“BJT单词听写项目”文件夹。
2. 主应用界面及识别训练修改 `source/app.template.html`，共用的听写逻辑、词库和设置修改 `source/index.template.html`，词条数据修改 `dist/vocab.json`。
3. 在项目根目录运行以下命令。Windows 上可将 `python3` 换成 `py -3` 或 `python`。

```sh
python3 scripts/build.py
node checks.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

访问 [本机预览](http://127.0.0.1:8000/)。按 Ctrl+C 停止。CI 使用 Python 3.13 和 Node.js 24。构建只用 Python 标准库，Node.js 仅用于测试。无需运行 `pip install` 或 `npm install`。手机访问电脑局域网的普通 HTTP 地址通常无法启用 Service Worker，请用 HTTPS 站点测试手机安装和离线启动。

## 文件说明

- `index.html`：可直接双击打开的应用入口。
- `source/app.template.html` 和 `source/index.template.html`：主应用和旧听写笔记本的源码，共用听写逻辑、词库界面和设置。
- `source/manifest.webmanifest`、`source/sw.template.js`、`source/pwa.js` 和 `source/icons/`：安装配置、缓存、更新界面和应用图标的源码。
- `source/study-content.tsv`：按词条 ID 整理的商务场景、搭配、双语例句和已核对的原书页码。
- `dist/assets/`：首页学习和复习卡片配图，供本地和部署版本共用。
- `dist/vocab.json`：1,500 个词条（含日语、假名、中文、来源页、替代写法）。保留原词条 ID，防止收藏和备份失去对应关系。
- `dist/index.html` 和 `dist/dictation.html`：可部署的主应用和旧听写入口，词库已内嵌。部署时请上传整个 `dist/` 的内容，包含生成的 `sw.js`、`manifest.webmanifest` 和 `assets/`。
- `dist/source.pdf`：原 PDF 第 224–250 页，27 页，供核对。
- `standalone/BJT单词听写笔记本.html`：内置词库和 PDF 的单文件版本。
- `scripts/build.py`：跨平台重新生成网站与单文件 HTML。
- `checks.cjs`：听写行为、词库完整性和识别训练选项检查。
- `.openai/hosting.json`：现有 Sites 项目 ID 与静态部署目录；不包含登录凭据。
- `AGENTS.md`：给另一台电脑上的编程助手的交接说明。
- `SHA256SUMS.txt`：原迁移包的文件校验值。

## 安装与离线使用

- **iPhone / iPad** 在 Safari 打开 HTTPS 地址，点「分享」→「添加到主屏幕」。若出现「作为网页 App 打开」选项，请开启，然后点「添加」。从主屏幕图标启动。 [Apple 安装说明](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)
- **Android** 在 Chrome 打开 HTTPS 地址，点「⋮」→「安装应用」或「添加到主屏幕」并确认。浏览器支持时，「学习设置」也会显示「安装应用」。 [Chrome Android 安装说明](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid)
- **Windows / macOS** 可用 Chrome 或 Edge 的地址栏安装图标或浏览器菜单。支持网页 App 的 macOS Safari 可在「文件」中选择「添加到程序坞」。 [Chrome 桌面安装说明](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DDesktop)

首次启动请保持联网，在「学习设置」看到「离线学习已就绪」后，可断网重新打开并学习。词库已内嵌，原书 PDF 会在联网完整加载后按需缓存。听写朗读使用设备的日语语音，离线请先安装并试播设备语音。无法朗读时，可查看假名提示或切换到单词识别。

新版本下载完成后会显示「更新并重新打开」。确认后应用才会重新打开。已保存的记录和听写进度保留，当前单词识别轮次会重新开始。双击项目根目录 `index.html` 仍可直接学习。

## 备份、恢复与迁移

这些数据保存在旧电脑的浏览器中，不在项目源码中，本包不包含你的浏览器学习数据。

1. 在「学习设置 → 导出备份」下载 JSON。手机可以保存到「文件」或「下载」，支持文件分享的浏览器也可用「分享备份」。
2. 在目标设备或应用中打开「学习设置 → 导入备份」，选择 JSON 文件。应用会在校验通过后显示确认框。
3. 选择「覆盖恢复」，可还原备份中的收藏、已熟悉标记、笔记、修订、听写进度与历史、识别错题与复习状态及设置。建议覆盖前先导出当前记录。选择「合并导入」则保留本机设置，合并收藏、笔记、修订和历史，并载入备份中的听写进度。

兼容旧版 `kotoba-bjt-backup` 格式版本 1。新导出的文件包含格式版本和备份时间。浏览器、域名、端口、双击打开的文件和某些手机的主屏幕 Web App 可能使用不同存储环境。从旧入口迁移时，先导出，再从目标入口导入。浏览器支持时，可在学习设置中申请持久存储。浏览器仍可能清理站点数据，系统重装或手动清除也可能丢失记录。

## GitHub Pages 部署

1. 将仓库现有的 [Pages 工作流](.github/workflows/pages.yml) 随项目提交到默认分支。默认分支每次收到推送时，工作流会运行构建与测试。也可在 **Actions → Build and deploy BJT to Pages → Run workflow** 选择默认分支手动运行。
2. 确认下列内容的再发布权限后，在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 在 **Settings → Secrets and variables → Actions → Variables** 新建仓库变量 `BJT_PAGES_PUBLISH`，值设为 `true`。变量缺失时运行构建和测试，跳过 Pages 产物上传与部署。
4. 手动运行一次工作流，或推送到默认分支。部署成功后，打开 **Settings → Pages** 显示的 HTTPS 地址。启用 **Enforce HTTPS**（如界面可配置）。以后默认分支的推送通过测试后会自动部署。 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

站点以 `dist/` 为根。例如项目地址以 `/<仓库>/` 结尾，Manifest、Service Worker 和静态资源仍从该子路径加载。首次联网打开，确认离线准备完成后，再断网重开验证。

### 公开内容

Pages 公开提供 `dist/` 下的文件。发布检查会拦截意外加入该目录的文件。

- `index.html` 和 `dictation.html` 内嵌词库。主入口还包含商务场景、搭配和双语例句。完整词库也可通过 `vocab.json` 直接下载，内容来自对扫描书页的整理。
- `source.pdf` 为原 PDF 第 224–250 页，27 页。Pages 上可通过地址直接下载，按需缓存只影响离线体验。
- `assets/` 中的两张首页 WebP 配图、四个应用图标，以及 `manifest.webmanifest`、`sw.js` 都可直接访问。两张 WebP 与书页派生内容的授权需要分别确认。

工作区未找到覆盖原书扫描、词库整理、例句及两张 WebP 的再发布许可。现有公开 Git 仓库也包含词库、PDF 与内嵌 PDF 的单文件版。Pages 的发布设置只控制站点部署。个人学习记录保存在浏览器中，导出的 JSON 请存放在仓库外。

## 现有在线网站

https://bjt-kotoba-notebook-1129.orangemockingbird6.chatgpt.site

现有 Sites 项目：`appgprj_6b0bdc2a415881919fa482d8b6eee5a2`。继续更新该站时请登录有权限的原账号，使用 Sites 的源码同步和发布流程；本包不附带令牌或登录信息。仅本地开发无需登录。不要仅因换电脑就创建同名新站。

## 当前功能与限制

先听发音再拼写；假名/中文提示；“忘记了 / 提示 / 完成”；收藏与笔记；错词复习；进度保存；备份导入导出；来源 PDF 核对和本机词条修订。

中文输入是选填。匹配参考释义时提示匹配，其他措辞提示自行核对，不做 AI 语义评分，也不影响日语拼写正确率。原词汇来自扫描书页的整理，个别读音和释义仍可据原书修订。没有服务端账号、数据库或跨设备自动同步。
