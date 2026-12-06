# hengyu0510.github.io 网站维护规范

这份规范供主页作者和参与仓库的代码代理使用。站点由 Jekyll 构建并部署到 GitHub Pages，页面使用 HTML/Liquid、Markdown、CSS 和原生 JavaScript。

修改前请按任务查阅[网页搭建](#网页搭建)、[博客](#博客)、[News](#news)、[论文与研究记录](#论文与研究记录)、[Daily 相册与旧版交互](#daily-相册与旧版交互)或[构建与发布](#构建与发布)。

| 要做的事 | 从哪里改 |
| --- | --- |
| 修改简介或首页栏目 | [index.html](index.html) |
| 写博客、学习笔记、论文或日记的原稿 | [writing/_posts/](writing/_posts/) |
| 发布一条 News | [_data/news.yml](_data/news.yml) |
| 修改独立页面 | [about.html](about.html)、[404.html](404.html) |
| 调整共用布局与样式 | [_layouts/default.html](_layouts/default.html)、[_layouts/post.html](_layouts/post.html)、[css/style.css](css/style.css) |
| 修改站点配置或部署流程 | [_config.yml](_config.yml)、[GitHub Pages 工作流](.github/workflows/static.yml) |

动手前运行 `git status --short`。目标文件已有改动时，用 `git diff` 和 `git diff --cached` 查看作者的工作，把修改集中在本次任务涉及的部分。`ruihong04.github.io-main/` 是已排除的参考目录，仅在明确要求对比或迁移时使用。

## 网页搭建

- 首页在 `layout: default` 上启用 `homepage_template: true`。独立页面沿用 `layout: default`，可参考关于页填写 `title`、`description` 和固定地址 `permalink`。构建时默认给博客应用 `post` 布局，由它继承默认布局，并生成面包屑和返回首页栏目的链接。
- 首页和文章页共用窄版学术主页样式。正文白底居中，最大宽度为 `800px`。默认布局加载 `lxgw-wenkai-screen-webfont@1.7.0`，正文优先使用霞鹜文楷（LXGW WenKai Screen），再回退到 Lato 和系统字体。颜色、间距、链接和标题优先复用 `css/style.css` 中已有的规则。单篇文章的局部排版可给对应元素加类。
- 首页保留 `#intro`、`#news`、`#researches`、`#notes` 和 `#daily` 栏目锚点。调整布局时兼顾 `720px`、`480px` 两个断点，检查键盘焦点、图片替代文字和窄屏换行。新增动画时处理 `prefers-reduced-motion: reduce`。
- HTML/Liquid 模板用 `relative_url` 生成站内路径，例如 `{{ '/about.html' | relative_url }}`。博客原稿使用普通 Markdown 相对路径。文件名大小写与 Git 中一致。

## 博客

### 原稿与发布

作者在 `writing/_posts/` 维护原始 Markdown。收到作者的写作或改稿任务时，按其指定范围编辑这份原稿。只做网站适配或排版时，修改 `_plugins/manuscripts.rb`、文章布局或样式。转换只读原稿，在构建时把它排成 `_site/posts/` 下的网页，发布结果不写回原稿。已有文章的显示尺寸、旧锚点等兼容设置集中在 `_data/manuscript_format.yml`。

网站的 [写作台](editor/index.html) 编辑同一份 Markdown。构建时 `_plugins/editor_catalog.rb` 为编辑器生成已发布原稿的只读目录。草稿与待发布配图保存在浏览器的 IndexedDB，GitHub 令牌仅保存在当前页面内存中。发布逻辑在 `editor/repository.mjs`，原稿及新增配图一起提交到 `main`。修改写作台后，核对草稿恢复、相对路径和公式预览，以及远端已改稿时的合并流程。

新建 UTF-8 文件，命名为 `YYYY-MM-DD-slug.md`。日期取自文件名，第一行一级标题作为文章标题。普通笔记自动归入 Notes。例如 `writing/_posts/2026-12-05-training-curves.md` 的全部内容可以只有下面几行。

```markdown
# 训练曲线笔记

这次训练的损失从哪一步开始变化？

## 观察记录

<!-- 在这里补充曲线和观察。 -->
```

需要指定栏目或摘要时，在标题上方添加可选的 YAML 元信息。已有文章的文件名决定公开地址 `/posts/:year-:month-:day-:title/`，改文件名时要检查引用。

```yaml
---
column: daily
description: "记录今天的学习和生活。"
---
```

| `column` | 首页栏目 | 内容与入口 |
| --- | --- | --- |
| `notes`（默认） | Notes | 博客、课程笔记和技术文章，标题链接到站内正文 |
| `researches` | Research (Selected Publications) | 论文和研究记录，标题优先链接到论文地址 |
| `daily` | Daily | 日记和生活记录，标题链接到站内正文 |

正文第一行的 `# 标题` 用于列表和浏览器标题，模板在文章页只排一次主标题。文章页需要不同的完整标题时可填 `article_title`。`description` 是页面摘要。旧文章仍有少数标题在 `index.html` 和 `_layouts/default.html` 中按路径覆盖。

### 正文、图片与链接

- 用 `##`、`###` 等标题组织正文，用空行分开段落、列表、图片和公式。只搭骨架时可以保留续写问题或 HTML 注释。调整已有文章的呈现时，对照原稿核对文字、数据、图注和顺序。
- 图片地址相对于原稿文件。可以把图片放在原稿旁边的子目录，例如 `![训练曲线](training-curves/loss.png)`，也可以引用仓库里的 `assets/images/`。转换时会发布用到的本地配图并换算网站地址。文件名大小写与 Git 中一致，路径使用正斜杠。
- 原稿中的单独配图在网页上居中并按比例缩放。需要图注时，在图片下面留一个空行，再写一段斜体说明。引用其他文章可直接链接到它的 `.md` 文件，构建时会换成对应的博客地址。外链、代码示例和页内锚点可以使用普通 Markdown 写法。

下面的配图和文章链接都可以直接在编辑器中预览。

```markdown
![从确定任务到部署模型的五个步骤](../../assets/images/deep-learning-alchemy-1/image-1.png)

*从确定任务到部署模型的五个步骤。*

[深度学习炼金术（一）](./2026-12-03-deep-learning-alchemy-1.md)
```

数学由 kramdown 和 MathJax 排版。行内公式用 `$L$`，独立公式的两个 `$$` 各占一行，公式块前后留空行。代码示例使用带语言名的围栏。可参照[《深度学习炼金术（一）》原稿](writing/_posts/2026-12-03-deep-learning-alchemy-1.md)。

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

在原稿的 YAML 中使用 `column: researches`，再按实际资料补充下列字段。首页文字部分只展示标题、作者和发表信息。论文链接放在标题上，摘要放在文章的 `description` 中。可参照[一篇已有的论文记录](writing/_posts/2026-08-09-Halpern-Iteration-MVI.md)。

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

在仓库根目录首次运行 `bundle install` 安装 Gemfile 中的依赖。之后用 `bundle exec jekyll serve` 预览并监听原稿改动，或用 `bundle exec jekyll build` 完整构建。两者都会运行原稿转换。发布博客时提交原稿、配图及需要的元信息即可。`_site/`、`.jekyll-cache/` 和 `.sass-cache/` 属于本地生成文件。

| 改动 | 如何验证 |
| --- | --- |
| 博客或论文 | 先在 Markdown 编辑器预览原稿，再从网站首页打开文章，核对标题、图像、公式和文内链接。论文另核对外链及作者 |
| News | 检查 YAML 缩进、日期顺序和条数，在首页确认文字完整、每条均为纯文本 |
| HTML、Liquid、转换规则或站点配置 | 运行 `bundle exec jekyll build`，检查生成页面中的链接和资源路径 |
| 样式、交互或相册 | 在桌面和手机宽度预览，检查控制台、横向溢出、图片比例和按钮操作 |
| 仓库文档 | 检查 Markdown、相对链接和可复制的示例。`AGENTS.md` 列在 `_config.yml` 的 `exclude` 中 |

推送到 `main` 或手动触发 `.github/workflows/static.yml` 会启动 GitHub Actions。工作流使用同一条 Bundler/Jekyll 构建命令转换原稿，再上传 `_site/` 并部署到 GitHub Pages。发布站点改动后，等 `build` 和 `deploy` 成功，再通过线上首页验证相应入口。本机缺少 Jekyll 时，说明实际完成的静态检查与 CI 构建状态。
