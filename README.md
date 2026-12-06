# Hengyu0510.github.io
这里是同济大学2023级王衡宇的个人主页。

主页直接采用 YongchaoChen 式经典学术个人网站模板，包含个人简介、News、Selected Publications、学习笔记和日常记录。项目通过 Jekyll 构建并部署到 GitHub Pages。

首页 Daily 区域使用独立的轻量图片轮播，不依赖 WebGL。

首页 News 在 `_data/news.yml` 维护，按日期倒序显示最近八条。每条填写 `date` 和 `text`，首页以纯文字展示。

写博客时，直接在 [writing/_posts/](writing/_posts/) 编辑原始 Markdown。文件名用 `YYYY-MM-DD-slug.md`，用 `# 标题` 开头，图片和其他文章都可以用本地相对路径。发布时 Jekyll 会把原稿转换成网站文章。首次本地预览运行 `bundle install`，之后运行 `bundle exec jekyll serve`。

也可以从首页 Notes 旁的[写作台](https://hengyu0510.github.io/editor/)新建或打开文章。原稿和插入的配图自动保存在当前浏览器，切换到「对照」可以边写边看预览。发布时连接 GitHub，使用仅授权本仓库的细粒度令牌，授予 Contents 读写权限。点击「确认发布」会把原稿与配图一起提交到 `main`，随后可在写作台查看部署结果。

网页搭建、博客与 News 的写法，以及本地验证和发布流程，见[网站维护规范](AGENTS.md)。
