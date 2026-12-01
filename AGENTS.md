# 项目交接

这是已有 BJT 听写网站的迁移副本。先阅读 README.md。用户希望在另一台电脑继续开发；仅迁移文件不意味着新建网站或修改共享权限。

- 主应用及识别训练源码为 source/app.template.html，听写逻辑、词库界面和设置与旧听写页共用 source/index.template.html 中的 shared 区块。修改后运行 python3 scripts/build.py，生成根目录和 dist 的入口，以及 dist/dictation.html 和 standalone/BJT单词听写笔记本.html。不要只改单文件产物。
- 界面保留必要的操作标签和反馈。避免重复说明，让布局传达用法。
- 保留全部 1,500 个词条的 ID、27 页来源 PDF 和现有 localStorage 键 kotoba-bjt-v1。现有备份格式为 kotoba-bjt-backup/version 1，保持兼容。
- 中文输入栏位于日语输入下方，选填，会自动保存，提交后核对参考释义。对不同措辞不可声称做了语义判错。
- 无依赖的 HTML/CSS/JavaScript；Python 生成脚本仅用标准库。Node.js 只用于可选的 node checks.cjs。
- 收藏、笔记和进度在浏览器 localStorage；迁移时必须由用户从旧浏览器导出 JSON。源码包中没有个人学习数据。
- 现有站点 ID 见 .openai/hosting.json。远程网站的访问权限和凭据需要在新电脑用原账号重新获取；不要把令牌写入文件。继续编辑远程站点前，按可用 Sites 技能读取远程状态和同步源码。保持原站访问权限。
- 这份迁移包未携带 Git 元数据、短期发布凭据、OCR 中间图或机器专属缓存。原站最近源码提交 ced8973d15898c89495833f39c927fb453440234。迁移包在该版本基础上增加跨平台构建脚本及说明，未更改功能。
