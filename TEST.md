# 测试指南

## 静态检查

```bash
git diff --check
```

检查 `index.html` 的 front matter 为 `layout: null`，且 `production` 构建的首页不含编辑和导出脚本。

## 浏览器检查

构建站点后，在桌面和移动端宽度检查：姓名、联系链接和头像照片，自我介绍中的超链接，近况（最近四条）、研究、笔记、日记各栏，以及页面底部的三张照片。歌名滚动条应无缝循环，开启减少动态效果时停止滚动。论文显示标题、作者和发表信息，不显示日期；只有带 `publication_url` 的标题可点击。Notes 和 Daily 文章页应为米色日系样式，返回链接回到首页对应栏目。页面没有横向溢出，浏览器控制台没有异常。

## Jekyll 构建

```bash
jekyll build
```

如果本机通过 Bundler 管理 Jekyll，则运行 `bundle exec jekyll build`。
