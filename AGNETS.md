# hengyu0510.github.io 网站维护规范

这份规范供主页作者和参与仓库的代码代理使用。站点由 Jekyll 构建并部署到 GitHub Pages，页面使用 HTML/Liquid、Markdown、CSS 和原生 JavaScript。

| 要做的事 | 从哪里改 |
| --- | --- |
| 修改简介或首页栏目 | [index.html](index.html) |
| 新增博客、学习笔记、论文或日记 | [_posts/](_posts/) |
| 发布一条 News | [_data/news.yml](_data/news.yml) |
| 修改独立页面 | [about.html](about.html)、[404.html](404.html) |
| 调整共用布局与样式 | [_layouts/default.html](_layouts/default.html)、[_layouts/post.html](_layouts/post.html)、[css/style.css](css/style.css) |
| 修改站点配置或部署流程 | [_config.yml](_config.yml)、[GitHub Pages 工作流](.github/workflows/static.yml) |

动手前运行 `git status --short`。目标文件已有改动时，用 `git diff` 和 `git diff --cached` 查看作者的工作，把修改集中在本次任务涉及的部分。`ruihong04.github.io-main/` 是已排除的参考目录，仅在明确要求对比或迁移时使用。

## 网页搭建

- 首页在 `layout: default` 上启用 `homepage_template: true`。独立页面沿用 `layout: default`，可参考关于页填写 `title`、`description` 和固定地址 `permalink`。所有博客使用 `layout: post`，由它继承默认布局，并生成面包屑和返回首页栏目的链接。
- 首页和文章页共用窄版学术主页样式。正文白底居中，最大宽度为 `800px`。默认布局加载 `lxgw-wenkai-screen-webfont@1.7.0`，正文优先使用霞鹜文楷（LXGW WenKai Screen），再回退到 Lato 和系统字体。颜色、间距、链接和标题优先复用 `css/style.css` 中已有的规则。单篇文章的局部排版可给对应元素加类。
- 首页保留 `#intro`、`#news`、`#researches`、`#notes` 和 `#daily` 栏目锚点。调整布局时兼顾 `720px`、`480px` 两个断点，检查键盘焦点、图片替代文字和窄屏换行。新增动画时处理 `prefers-reduced-motion: reduce`。
- 站内页面和静态资源用 `relative_url` 生成路径，例如 `{{ '/about.html' | relative_url }}`。路径使用正斜杠 `/`，文件名大小写与 Git 中一致。当前构建直接使用 Jekyll，常规内容与页面改动可沿用这套流程，无需引入 Node 包管理器或额外打包步骤。

## 博客

### 新建文章

在 `_posts/` 新建 UTF-8 Markdown 文件，命名为 `YYYY-MM-DD-slug.md`。新文章的文件名日期与 `date` 一致。本站文章地址使用 `/posts/:year-:month-:day-:title/`，修改已发布的文件名或日期时要检查已有链接。

以 `_posts/2026-12-03-training-curves.md` 为例，可以从下面的骨架开始。

```markdown
---
layout: post
title: "训练曲线笔记"
date: 2026-12-03
column: notes
description: "记录如何阅读训练损失曲线。"
---

<!-- 用一段话说明这篇笔记要回答的问题。 -->

## 观察记录

<!-- 在这里补充曲线和观察。 -->
```

| `column` | 首页栏目 | 内容与入口 |
| --- | --- | --- |
| `notes` | Notes | 博客、课程笔记和技术文章，标题链接到站内正文 |
| `researches` | Research (Selected Publications) | 论文和研究记录，标题优先链接到论文地址 |
| `daily` | Daily | 日记和生活记录，标题链接到站内正文 |

首页按 `column` 自动列出对应文章，通常无需编辑 `index.html`。`title` 用于列表和浏览器标题。文章页需要完整标题、公式或不同措辞时，另填 `article_title`。`description` 写一句供页面元信息使用的摘要。修改旧文的标题、路径或摘要时，同时检查 `index.html` 和 `_layouts/default.html` 中已有的 `page.path` 或 `post.path` 特例。

### 正文排版

- 模板会生成文章唯一的一级标题。正文从引言或 `##` 开始，用 `###`、`####` 表达下一级。段落、标题、列表、配图和公式块前后留空行，避免 Markdown 把课件和讲解合并成一段。
- 只要求搭骨架时，用小节标题和简短的问题或 HTML 注释留出续写位置。只要求调整格式时，保留作者的措辞、数据、公式含义、图注和顺序。调整完成后用渲染结果对照原稿。
- 文章配图放在 `assets/images/`，同一篇有多张图时可以用文章 slug 建子目录。`_posts/` 用于文章源文件，放在其中的图片不能作为可靠的公开地址。按图片内容写替代文字，宽高取自原图，首屏之后的图片可用 `loading="lazy"`。
- 单张课件可以复用 `.lecture-figure` 居中并按比例缩放。有图注时可用 `<figure class="lecture-figure">` 搭配 `<figcaption>`，把说明紧跟在图下。文章之间可用 `post_url` 引用另一篇文章的文件名，省略 `.md`。

下面两种引用都指向仓库里现有的文件。

```markdown
![从确定任务到部署模型的五个步骤]({{ '/assets/images/deep-learning-alchemy-1/image-1.png' | relative_url }}){: width="778" height="333" }
{: .lecture-figure }

[深度学习炼金术（一）]({% post_url 2026-12-03-deep-learning-alchemy-1 %})
```

数学由 kramdown 和 MathJax 排版。行内公式用 `$L$`，独立公式的两个 `$$` 各占一行，公式块前后留空行。代码示例则使用带语言名的围栏。实际排版可参照[《深度学习炼金术（一）》源文](_posts/2026-12-03-deep-learning-alchemy-1.md)。

```markdown
$$
\mathrm{Perplexity} = \exp(\mathrm{loss})
$$
```

## News

每条动态在 `_data/news.yml` 的 YAML 列表中独立占一项。`date` 填实际日期，格式为 `YYYY-MM-DD`。`text` 用一句纯文字说明发生了什么，有冒号或 `#` 等 YAML 特殊字符时用引号包住。下面是现有条目的写法。

```yaml
- date: 2026-05-01
  text: "I wrote a note on the Adam and Muon optimizers."
```

- 首页按日期倒序显示最近 **8** 条，显示日期为 `YYYY/MM/DD`。较早的条目可留在数据文件中。列表为空时首页自动隐藏 News 栏。
- News 的文字和整行都保持**不可点击**。模板用 `<time>` 展示日期，用 `<span>{{ item.text | escape }}</span>` 展示正文。只填 `date` 和 `text`，不在其中嵌入 Markdown 链接、HTML 或文章 URL。
- 发布一条动态只需修改数据文件，可以单独发布。新建博客也只需添加文章。即使两者说的是同一件事，News 仍为纯文字，读者从 Notes、Daily 或 Selected Publications 的标题进入文章或论文。

## 论文与研究记录

在文章头部使用 `column: researches`，再按实际资料补充下列字段。首页文字部分只展示标题、作者和发表信息。论文链接放在标题上，摘要放在文章的 `description` 中。可参照[一篇已有的论文记录](_posts/2026-08-09-Halpern-Iteration-MVI.md)。

| 可选字段 | 首页如何使用 |
| --- | --- |
| `authors` | 字符串，可列核心作者，用 `*` 标记共同第一作者。模板会加粗 `Hengyu Wang`，省略该字段时也使用这个名字 |
| `venue` | 会议、期刊或 arXiv 信息，省略时显示 `Research note` |
| `publication_url` | 论文标题在新标签打开该地址，省略时进入站内文章 |
| `theme` | 首页按发布日期倒序遍历，主题变化时插入紫色小标题，相邻的同主题论文共用标题 |
| `thumbnail`、`thumbnail_hover` | 有真实缩略图时填写站内路径，按 `160px` 展示。悬停 MP4 依赖缩略图，两者均可省略，纯文字条目占满整行 |

## Daily 相册与旧版交互

首页 Daily 轮播由 `js/gallery.js` 读取 `index.html` 中的 `data-gallery-images`。照片放在 `assets/hero-slides/`，列表里逐项用 `relative_url` 生成地址。增减照片后用前后按钮走一遍轮播，检查首尾切换和手机上的显示。

当前首页使用轻量轮播。`js/app.js`、Three.js、`js/hero/` 和全局点击烟花属于旧版交互。涉及旧 hero 时优先改 `js/hero/config.js` 中的图片列表、相机、粒子和断点（`820px`），再看 `ParticleHero.js` 与 `shaders.js`。`atlasBuilder.js` 根据 `atlas.imageUrls` 生成图集，`GlobalClickFireworks.js` 使用 `.global-fireworks-canvas`。移动或删除共用图片前，先在首页、文章、样式表和旧 hero 配置中搜索文件名，检查所有引用。

## 构建与发布

在仓库根目录运行 `jekyll serve`，通过本地预览检查页面。只需生成静态站点时运行 `jekyll build`，产物位于 `_site/`。已有 Bundler 环境时也可用 `bundle exec jekyll serve`。本仓库未提供 `Gemfile` 或 Node 锁文件。`_site/`、`.jekyll-cache/` 和 `.sass-cache/` 属于本地生成文件，提交时仅选择这次修改的源文件。

| 改动 | 如何验证 |
| --- | --- |
| 博客或论文 | 检查 front matter，从首页对应栏目打开标题，核对文章主标题、图像、公式和返回栏目链接。论文另核对外链及作者 |
| News | 检查 YAML 缩进、日期顺序和条数，在首页确认文字完整、每条均为纯文本 |
| HTML、Liquid 或站点配置 | 运行 `jekyll build`，检查生成页面中的链接和资源路径 |
| 样式、交互或相册 | 在桌面和手机宽度预览，检查控制台、横向溢出、图片比例和按钮操作 |
| 仓库文档 | 检查 Markdown、相对链接和可复制的示例。本指南和代理入口列在 `_config.yml` 的 `exclude` 中 |

推送到 `main` 或手动触发 `.github/workflows/static.yml` 会启动 GitHub Actions。工作流先用 `actions/jekyll-build-pages@v1` 构建，再上传 `_site/` 并部署到 GitHub Pages。发布站点改动后，等 `build` 和 `deploy` 成功，再通过线上首页验证相应入口。本机缺少 Jekyll 时，说明实际完成的静态检查与 CI 构建状态。
