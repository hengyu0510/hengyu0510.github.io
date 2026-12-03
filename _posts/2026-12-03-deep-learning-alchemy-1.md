---
layout: post
title: "深度学习炼金术（一）"
date: 2026-12-03
column: notes
description: "Stanford CS312 第一节课和第二节课的notes"
---

斯坦福2026年秋天新开设了一门课——cs312”深度学习炼金术“，有一天刷B站无意看到了，感觉很有意思。准备将这门课学习完，把学习的notes做一个系列的连更。那我们直接开始吧。

## Lecture 1: Introduction
{: #lecture1introduction }

深度学习的pipeline一般分为明确任务，构造数据，训练模型，评估模型，部署模型五个部分。CS312主要专注于模型训练。

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image-1.png' | relative_url }}){: width="778" height="333" }
{: .lecture-figure }

这里的训练也主要是指LLM的训练。

而LLM的训练又包括：Pre-training, Fine-tuning, RL , Alignment, Contrastive Learning, RLHF。本课程主要专注于Pre-training。

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image-2.png' | relative_url }}){: width="551" height="428" loading="lazy" }
{: .lecture-figure }

### Pre-training

**预训练**的目标是模仿(Imitate)一个给定的数据分布(一般来自互联网)，近年的研究指出最小化预训练的loss可以让模型更好的适应下游任务。

<figure class="lecture-figure">
  <img src="{{ '/assets/images/deep-learning-alchemy-1/image-3.png' | relative_url }}" alt="alt text" width="1142" height="452" loading="lazy">
  <figcaption>
    左侧：GPT-3的上下文学习<br>
    中间：A\的对齐可以增强基座模型的能力<br>
    右侧：预训练效果好的基座模型RL的效率更高
  </figcaption>
</figure>

#### 为什么研究预训练？

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image-4.png' | relative_url }}){: width="1132" height="196" loading="lazy" }
{: .lecture-figure }

<ol>
  <li></li>
  <li></li>
  <li></li>
</ol>

#### 预训练示意图

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image-5.png' | relative_url }}){: width="1107" height="593" loading="lazy" }
{: .lecture-figure }

如图可知，Data/Architecture/Objective/Optimization是Pre-training的Hyperparamater.对应的，一次预训练的超参的配置，大概长成这个样子。（作业1里面的截图，具体解释将在下一节）

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image-6.png' | relative_url }}){: width="809" height="689" loading="lazy" }
{: .lecture-figure }

下面按照课件整理一下pre-train的几个组件：目标函数，架构，优化器和数据。

#### 1. Default Objective

其实就是一个自回归模型的负对数似然取期望。

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image7.png' | relative_url }}){: width="768" height="329" loading="lazy" }
{: .lecture-figure }

Remark: 预训练当中的困惑度和loss的关系：

$$
\mathrm{Perplexity} = \exp(\mathrm{loss})
$$

#### 2. Default Architecture

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image8.png' | relative_url }}){: width="525" height="860" loading="lazy" }
{: .lecture-figure }

好大的图（将就一下看吧）。这是一份llama风格的架构图，每一层重叠了8次：

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image9.png' | relative_url }}){: width="688" height="203" loading="lazy" }
{: .lecture-figure }

处理的序列长度上限是1024.

#### 3. Default Optimization

- 优化器: SGD / AdamW
- Batchsize: 64
- Learning Rate Schedule; WSD
- Weight Decay
- Gradient Clipping

一般来说weight decay和梯度裁剪是为了保证训练稳定性。weight decay在预训练中的role可以参考kaiyue wen的Hyperball.

#### 4. Default Data

DCLM

![alt text]({{ '/assets/images/deep-learning-alchemy-1/image10.png' | relative_url }}){: width="1105" height="479" loading="lazy" }
{: .lecture-figure }

## Lecture 2: Basics
{: #lecture2-basics }
