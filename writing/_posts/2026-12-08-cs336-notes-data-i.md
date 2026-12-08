# cs336 notes data(I)

# CS336 Lecture 13：预训练数据（Sources and Datasets）笔记

> 来源：Stanford CS336 Lecture 13  
> 主题：Pre-training Data — Sources, Datasets, and Curation Pipeline  
> 文档类型：TLDR + 详细流程与数据集表格

---

## 目录

- [TLDR](#tldr)
- [详细表格：从爬取到训练的流水线](#详细表格从爬取到训练的流水线)
  - [一、流水线各阶段与操作](#一流水线各阶段与操作)
  - [二、代表性数据集与来源](#二代表性数据集与来源)
  - [三、质量分类的演进线索](#三质量分类的演进线索)
- [一句话收束](#一句话收束)

---

## TLDR

这一讲的核心主张是：**数据是训练语言模型时最需要做对的东西**。模型架构往往公开且趋同，但数据配方——收集、过滤、去重、混合——才是真正的差异化壁垒，同时也因版权问题而高度不透明。

课程首先破除一个常见误解：模型并不是训练在“整个互联网”上。训练语料只是从 live web 中截取的一个**有限快照**，经过爬虫抓取、文本抽取、过滤、去重等一系列有损变换后得到的产物。每一层变换——用哪个 HTML 抽取器、用什么质量信号、去重阈值怎么定——都会改变模型最终学到的东西。

数据集的历史，本质上是一部 **“质量”定义不断被重新协商的历史**：从 BERT 时代的 Wikipedia + BooksCorpus，到 GPT-2 用 Reddit karma 做质量代理，到 C4 的手工规则，到 CCNet 的 Wikipedia-like LM 打分，再到 DCLM 的 240T token 池 + 学习型质量过滤器，以及 Nemotron-CC 用 LLM 蒸馏出的教育价值分类器做集成。趋势是从“大量低质”走向“少量高质”，但近年也出现反向张力：过于激进的过滤会丢掉大量可能有用的 token。

---

## 详细表格：从爬取到训练的流水线

### 一、流水线各阶段与操作

| 阶段 | 输入 | 典型操作 | 关键问题 / 示例 |
|---|---|---|---|
| **爬取与获取** | live web（网站、API、仓库） | 分布式图遍历：种子 URL → 调度 → 请求 → 存储响应 → 提取外链 → 入队 | 动态页面、登录墙、robots.txt、ToS、版权均限制可获取范围；C4/RefinedWeb/Dolma 中出现的 URL 在生成式 AI 兴起后受到的限制显著上升 |
| **原始归档** | HTTP 响应 | Common Crawl 提供 WARC（原始 HTML+header）和 WET（抽取后纯文本） | WARC 保留完整信息但不可直接训练；WET 易用但有损；抽取器选择本身是建模决策 |
| **文本抽取** | WARC / HTML / PDF / 代码仓库 | Trafilatura、Resiliparse、jusText、Lynx；HTML→文本；PDF→文本（可能需 OCR） | 导航栏、页脚、表格、代码在抽取中可能保留或消失；“内容”的定义随任务而变 |
| **质量过滤** | 抽取后的文档 | **规则**（标点结尾、词数、脏词、lorem ipsum）→ **模型**（fastText、KenLM、分类器）→ **LLM 蒸馏分类器集成** | C4 规则过滤后剩 806GB/156B tokens；CCNet 用 Wikipedia 上训练的 5-gram KenLM 打分；Nemotron-CC 集成三个异构分类器，仅 10.1% 交集，显示质量维度互补 |
| **去重** | 过滤后的语料 | 精确哈希（mirrors、forks）+ 近重复（MinHash LSH、5-gram shingles） | C4 中一个产品描述重复了 **61,036 次**；RefinedWeb 在 5-gram 上做 MinHash 模糊去重；DCLM 去重后仅保留池的 **13.7%** |
| **混合 / 配比** | 各来源过滤去重后的子集 | 按领域、质量等级、阶段（pre/mid/post）设定采样权重 | OLMo 公开了 pre/mid/post 三阶段的混合示意；DCLM 将 240T 池压缩到 3.8T（≈1.4%）作为高质量训练集 |

---

### 二、代表性数据集与来源

| 数据集 | 来源 | 核心特点 / 质量策略 | 规模 | 在流水线中的位置 / 备注 |
|---|---|---|---|---|
| **BooksCorpus** | Smashwords 上自出版免费书籍 | 早期“免费=可用”的朴素假设；后因 ToS 问题撤下 | ~7,000 本书，9.85 亿词 | BERT 的训练数据之一；说明“零价格 ≠ 训练许可” |
| **WebText** | Reddit 帖子外链（karma ≥ 3） | 用社区投票作为**弱监督质量代理** | ~800 万页面，40GB 文本 | 避开原始 Common Crawl 的噪声；OpenWebText 是其后继复现 |
| **CCNet** | Common Crawl | 段落去重 + fastText 语言识别 + **Wikipedia 上训练的 KenLM 5-gram 打分** | 面向多语言大规模 | 将 Wikipedia 作为“质量锚点”，自动化可扩展，但偏向百科风格 |
| **C4** | Common Crawl（1 个快照） | **手工规则**：行以标点结尾、≥5 词、≥3 句、去脏词/ToS/lorem ipsum、高置信英语 | ~806GB / 156B tokens | 规则可解释、便宜，但会排除代码、多语言、非标准文本 |
| **The Pile** | 22 个领域：Pile-CC、PubMed Central、arXiv、GitHub、Stack Exchange、Gutenberg、Enron 等 | 草根开放努力，**多样性**本身被当作质量来源 | 未在讲座中给出单一 token 数 | Books3 来自影子图书馆 Bibliotik，后因版权挑战移除 |
| **GPT-3 训练集** | Common Crawl（自处理）+ WebText2 + Books1/2 + Wikipedia | Common Crawl 用**在已知高质量分布上训练的分类器**筛选 | ~570GB / 400B tokens | 首次大规模展示“学习型质量过滤器”的路线 |
| **RefinedWeb** | Common Crawl（90 个快照） | “web data is all you need”：Trafilatura 抽取 + Gopher 规则 + **MinHash 5-gram 模糊去重**，有意避免 ML 过滤器以减少偏见 | 原始池 ~5T tokens，发布 600B tokens | 证明纯网页数据经充分清洗可媲美多源混合 |
| **Dolma** | 网页 + 学术论文 + 代码 + 公版书 + 社交媒体 + 百科 | 开放、文档化；多源混合 | **3T tokens**，9.61 TiB，~34 亿条样本 | 强调可审计性；常被用作数据 curation 研究的基座 |
| **DCLM-Pool / DCLM-Baseline** | Common Crawl | **学习型质量过滤器**（fastText 等）；将数据设计变成可控实验 | 原始池 **240T tokens**；经语言选择、规则、去重、分类器过滤后 → **3.8T tokens**（≈1.4%） | 标志着从“手工规则”向“可学习、可比较的质量过滤”的转变 |
| **Nemotron-CC** | Common Crawl | 对 DCLM 激进过滤的反动：集成**三个异构分类器**——Nemotron-340B 标注的教育价值分类器、Mixtral-8x22B 标注的教育分类器、DCLM fastText 信息量分类器；三者仅 10.1% 交集，按最大值分桶 | 未在本次检索中给出最终 token 数 | 主张“过滤太狠会扔掉太多有用 token”，用多维度信号保留更多 |
| **The Stack** | GitHub 等代码仓库 | 通过 Git 获取而非抓取渲染页面；关注许可证（MIT/Apache 等） | — | 代码数据的结构化代表；fork 造成大量重复 |

---

### 三、质量分类的演进线索

| 范式 | 代表 | 质量信号 | 主要局限 |
|---|---|---|---|
| **无过滤 / 朴素信任** | BooksCorpus | “免费可得”即视为可用 | 混淆访问权与训练许可 |
| **规则启发式** | C4 | 标点、词数、脏词、语言置信度 | 可解释但粗粒度，误杀代码/多语言 |
| **弱监督代理** | WebText | Reddit karma | 继承社区偏差；覆盖不完整 |
| **参考分布打分** | CCNet | Wikipedia 上训练的 KenLM | 偏向百科风格 |
| **学习型分类器** | GPT-3、DCLM | 在高质量分布上训练分类器 | 过滤强度与召回之间的权衡 |
| **LLM 蒸馏 + 集成** | Nemotron-CC | 用大模型标注“教育价值”，多分类器集成 | 计算成本高；但能保留更多“不像 Wikipedia 却有用”的文本 |

---

## 一句话收束

这一讲展示的不是一套固定配方，而是一条 **“每个箭头都是建模决策”** 的链：从 live service 到 raw response，到 extracted document，到 filtered/deduplicated corpus，再到 token mixture。数据集之间的差异，很大程度上就是这条链上每个决策点的差异。