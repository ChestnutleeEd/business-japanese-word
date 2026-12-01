# BJT 商务日语练习

包含单词识别训练和听写练习，无需安装前端依赖。

## 直接使用

双击项目根目录的 `index.html`，即可根据假名选择日语单词和中文意思，每组四个选项。部分同音词题提供日语填空例句。确认后核对两项答案，每轮最多十题，轮末显示得分。

点击右上角的「听写练习」可打开 `standalone/BJT单词听写笔记本.html`。该文件内置词库和原书 27 页 PDF，可单独复制使用。朗读由设备提供，需有可用的日语语音；语音首次使用是否联网由系统语音决定。

## 继续开发

1. 在 VS Code 或 Codex 中打开整个“BJT单词听写项目”文件夹。
2. 识别训练修改 `source/recognition.template.html`，听写练习修改 `source/index.template.html`，词库修改 `dist/vocab.json`。
3. 在项目根目录运行 `python3 scripts/build.py`，重新生成网站和单文件版本。
4. 运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`，在浏览器访问 http://127.0.0.1:8000 。按 Ctrl+C 停止。
5. 如安装了 Node.js，可运行 `node checks.cjs` 做现有行为与数据检查。没有 Node.js 也可运行网站。

Windows 上可把 `python3` 换成 `py -3`。生成脚本仅使用 Python 3 标准库，不依赖原电脑路径。

## 文件说明

- `index.html`：可直接双击打开的识别训练入口。
- `source/recognition.template.html` 和 `source/index.template.html`：识别训练和听写练习的页面模板、CSS、JavaScript。
- `dist/vocab.json`：1,500 个词条（含日语、假名、中文、来源页、替代写法）。保留原词条 ID，防止收藏和备份失去对应关系。
- `dist/index.html` 和 `dist/dictation.html`：可部署的识别训练入口和听写练习，词库已内嵌。
- `dist/source.pdf`：原 PDF 第 224–250 页，27 页，供核对。
- `standalone/BJT单词听写笔记本.html`：内置词库和 PDF 的单文件版本。
- `scripts/build.py`：跨平台重新生成网站与单文件 HTML。
- `checks.cjs`：听写行为、词库完整性和识别训练选项检查。
- `.openai/hosting.json`：现有 Sites 项目 ID 与静态部署目录；不包含登录凭据。
- `AGENTS.md`：给另一台电脑上的编程助手的交接说明。
- `SHA256SUMS.txt`：原迁移包的文件校验值。

## 迁移收藏、笔记和学习进度

这些数据保存在旧电脑的浏览器中，不在项目源码中，本包不包含你的浏览器学习数据。

1. 在旧电脑网站“学习设置 → 导出备份”下载 JSON。
2. 把 JSON 单独拷到新电脑。
3. 在新电脑打开网站，“学习设置 → 导入备份”。

导入会合并收藏、笔记、词条修订和历史，并恢复备份中的练习进度。不同浏览器、file 页面与在线域名的存储彼此独立。

## 现有在线网站

https://bjt-kotoba-notebook-1129.orangemockingbird6.chatgpt.site

现有 Sites 项目：`appgprj_6b0bdc2a415881919fa482d8b6eee5a2`。继续更新该站时请登录有权限的原账号，使用 Sites 的源码同步和发布流程；本包不附带令牌或登录信息。仅本地开发无需登录。不要仅因换电脑就创建同名新站。

## 当前功能与限制

先听发音再拼写；假名/中文提示；“忘记了 / 提示 / 完成”；收藏与笔记；错词复习；进度保存；备份导入导出；来源 PDF 核对和本机词条修订。

中文输入是选填。匹配参考释义时提示匹配，其他措辞提示自行核对，不做 AI 语义评分，也不影响日语拼写正确率。原词汇来自扫描书页的整理，个别读音和释义仍可据原书修订。没有服务端账号、数据库或跨设备自动同步。
