# Hengyu0510.github.io
这里是同济大学2023级王衡宇的个人主页。

主页直接采用 YongchaoChen 式经典学术个人网站模板，包含个人简介、News、Selected Publications、学习笔记和日常记录。项目通过 Jekyll 构建并部署到 GitHub Pages。

首页 Daily 区域使用独立的轻量图片轮播，不依赖 WebGL。

首页 News 在 `_data/news.yml` 维护，按日期倒序显示最近八条。每条填写 `date` 和 `text`，首页以纯文字展示。

文章模板会用 `title` 生成主标题，Markdown 正文从段落或二级标题开始。如果首页列表使用简称，可用 `article_title` 指定文章页的完整标题。

网页搭建、博客与 News 的写法，以及本地验证和发布流程，见[网站维护规范](AGNETS.md)。
