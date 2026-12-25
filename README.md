# Hengyu0510.github.io
这里是同济大学2023级王衡宇的个人主页。

主页是日系风格的单页设计，依次包含自我介绍、近况、研究、笔记和日记，底部有三张照片。项目通过 Jekyll 构建并部署到 GitHub Pages。

首页样式写在 [index.html](index.html) 内，Notes 和 Daily 文章页样式在 [css/jp-post.css](css/jp-post.css)。

首页近况在 `_data/news.yml` 维护，按日期倒序显示最近四条。每条填写 `date` 和 `text`，首页以纯文字展示。

写博客时，直接在 [writing/_posts/](writing/_posts/) 编辑原始 Markdown。文件名用 `YYYY-MM-DD-slug.md`，用 `# 标题` 开头，图片和其他文章都可以用本地相对路径。发布时 Jekyll 会把原稿转换成网站文章。首次本地预览运行 `bundle install`，之后运行 `bundle exec jekyll serve`。

网页搭建、博客与 News 的写法，以及本地验证和发布流程，见[网站维护规范](AGENTS.md)。
