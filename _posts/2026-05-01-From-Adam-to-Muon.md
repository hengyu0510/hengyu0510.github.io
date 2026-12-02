---
layout: post
title: "From Adam to Muon"
date: 2026-05-01
column: notes
description: "用一个二阶矩阵手算 Adam 和 Muon 的第一步，从坐标上的梯度统计推到谱范数约束，再看五步 Newton–Schulz 迭代实际算出了什么。"
---

一个线性层 $y=Wx$ 刚开始训练，第一次反向传播给出的梯度是

$$
G_1=\begin{pmatrix}2&1\\0&1\end{pmatrix}.
$$

左下角的梯度是零。假设优化器的历史状态都从零开始，权重衰减也设为零，走一步之后，$W_{21}$ 会变吗？用 Adam，只看左下角就能回答。用 Muon，还得看另外三个数。

## Adam 怎样给每个坐标定步长

把第 $t$ 步写成 $W_t=W_{t-1}-\eta D_t$，其中 $\eta$ 是学习率。Adam 给每个权重各记两笔账。一笔是梯度的指数滑动平均 $m_t$，另一笔是梯度平方的指数滑动平均 $v_t$。用 $\odot$ 表示逐元素乘法，就有

$$
\begin{aligned}
m_t &= \beta_1 m_{t-1}+(1-\beta_1)G_t,\\
v_t &= \beta_2 v_{t-1}+(1-\beta_2)(G_t\odot G_t).
\end{aligned}
$$

两笔账都从零开始。到第 $t$ 步，历史梯度的权重之和是 $1-\beta_1^t$，历史梯度平方的权重之和是 $1-\beta_2^t$。分别用这两个和作分母，就得到偏差修正后的 $\hat m_t$ 和 $\hat v_t$。Adam 用每个坐标的梯度均方根来缩放这个坐标的动量，

$$
D_{t,ij}=\frac{\hat m_{t,ij}}{\sqrt{\hat v_{t,ij}}+\epsilon}.
$$

如果一个坐标的梯度频繁变号，正负梯度会在分子里抵消，平方却会一起计入分母。即使每次测到的梯度都很大，这个坐标也可能只走一小步。[Kingma 与 Ba 的 Adam 原文，算法 1](https://arxiv.org/pdf/1412.6980#page=2)

第一步尤其简单。偏差修正后，每个位置只剩下 $g/(\lvert g\rvert+\epsilon)$，其中 $g$ 是这个位置的梯度。取 $\epsilon\to0^+$，开头那个矩阵给出的方向就是

$$
D_{\mathrm A}=\begin{pmatrix}1&1\\0&1\end{pmatrix}.
$$

在这个极限下，梯度为 2 和为 1 的权重都减去 $\eta$，$W_{21}$ 的更新为零。从一阶近似看，这个选择也很好理解。若每个 $D_{ij}$ 都能在 $[-1,1]$ 中独立取值，给正梯度配 $+1$、给负梯度配 $-1$，就能使各项 $G_{ij}D_{ij}$ 之和最大。

## Muon 给整层的输出变化定步长

Muon 先积累动量，再处理整个矩阵。记 $B_t=\mu B_{t-1}+(1-\mu)G_t$，把送进正交化步骤的矩阵记为 $M$。普通动量直接取 $M=B_t$。作者的参考实现默认使用 Nesterov 动量，取 $M=(1-\mu)G_t+\mu B_t$。在零初始化的第一步，两种写法给出的 $M$ 都是 $G_1$ 的正倍数。[Keller Jordan 的 Muon 原始说明](https://kellerjordan.github.io/posts/muon/)

为什么值得把四个坐标放在一起算？对于线性层，沿 $D$ 更新权重后，同一输入 $x$ 的输出会改变 $-\eta Dx$。如果希望**对每个单位输入，输出改变量的长度都不超过 $\eta$**，对 $D$ 的要求正好是谱范数 $\lVert D\rVert_2\leq 1$。这个范数就是矩阵的最大奇异值。

把 $M$ 当作梯度的估计，一阶模型给出的下降量是 $\eta\langle M,D\rangle_F$，其中内积就是对应元素乘积之和。设 $M$ 的紧奇异值分解为 $U_r\Sigma_r V_r^\top$，只保留 $r$ 个正奇异值。用它展开内积，

$$
\langle M,D\rangle_F
=\sum_{i=1}^r \sigma_i\,u_i^\top Dv_i
\leq \sum_{i=1}^r \sigma_i.
$$

不等式来自 $\lVert Dv_i\rVert_2\leq1$。取 $Q=U_rV_r^\top$ 就能达到上界，因为此时每个 $Qv_i=u_i$。这个 $Q$ 是 Muon 想要逼近的极因子。它保留了动量的左右奇异方向，并把每个正奇异值调到 1。[Bernstein 与 Newhouse 对谱范数下最速下降的推导](https://arxiv.org/html/2409.20325v2#S2)

回到开头的例子。$G_1$ 满秩且行列式为正，它的极因子是一个平面旋转。设旋转矩阵的第一列是 $(c,s)^\top$，第二列就是 $(-s,c)^\top$，其中 $c^2+s^2=1$。把它与 $G_1$ 对应的四项相乘再相加，得到 $3c-s$。由柯西不等式，取 $(c,s)=(3,-1)/\sqrt{10}$ 时达到最大值 $\sqrt{10}$。这就算出了

$$
Q=\frac{1}{\sqrt{10}}
\begin{pmatrix}3&1\\-1&3\end{pmatrix}.
$$

于是这一步的理想更新让 $W_{21}$ **增加** $\eta/\sqrt{10}$。左下角那一项有什么用？试着单独把它改成零，两列就失去了正交性。此时输入 $x=(1,1)^\top/\sqrt{2}$ 会得到长度为 $\sqrt{5}/2>1$ 的 $Dx$，超出了刚才给整层定的步长。

让单位输入 $x$ 绕一圈，画出 $Dx$ 的轨迹，就能看到这两种步长的区别。Adam 第一步把圆剪切成椭圆，理想的 Muon 方向把圆旋转了一个角度。图上的两个实心点来自同一个输入 $x=(1,0)^\top$。它们的第二个分量恰好就是我们一直在追的 $D_{21}$。

![单位圆经过两种更新方向后的轨迹。Adam 得到倾斜的椭圆，Muon 的精确极因子得到单位圆。同一输入对应的两个点分别落在横轴上和横轴下方。]({{ '/assets/images/adam-muon-directions.png' | relative_url }}){: width="540" height="435" loading="lazy" }
{: .centered }

## 五步 Newton–Schulz 实际算出什么

训练时，每步为每层权重做一次完整的奇异值分解代价很高。Jordan 给出的实现先用 Frobenius 范数把动量归一化，取 $X_0=M/(\lVert M\rVert_F+10^{-7})$，再用矩阵乘法做五轮迭代。记 $S_k=X_k X_k^\top$，一轮就是

$$
X_{k+1}=aX_k+(bS_k+cS_k^2)X_k.
$$

把 $X_k$ 的奇异值分解代入，左右奇异方向保持不变，每个奇异值 $s$ 各自变成 $as+bs^3+cs^5$。原始五步版本取 $(a,b,c)=(3.4445,-4.7750,2.0315)$。仅看 $s=1$ 就能发现一个细节，一轮之后它会变成 $0.701$。五步迭代给的是近似方向，精确极因子的奇异值才恰好等于 1。[Muon 参考实现中的迭代与动量更新](https://github.com/KellerJordan/Muon/blob/master/muon.py)

用 $M=G_1$ 做一次双精度复算，五轮之后的两个奇异值约为 $1.061$ 和 $0.741$。把 $X_5$ 也画进图里，会多出一条略扁的椭圆。再看开头那个权重，$X_5$ 的左下角约为 $-0.398$，直接沿它更新，$W_{21}$ 会增加约 $0.398\eta$。

<details markdown="1">
<summary>用 NumPy 复算这五步</summary>

~~~python
import numpy as np

g = np.array([[2.0, 1.0], [0.0, 1.0]])
x = g / (np.linalg.norm(g, "fro") + 1e-7)
a, b, c = 3.4445, -4.7750, 2.0315
for _ in range(5):
    s = x @ x.T
    x = a * x + (b * s + c * (s @ s)) @ x

print(np.linalg.svd(x, compute_uv=False).round(3))
print(x[1, 0].round(3))
~~~

</details>

## 为什么同一个模型会同时用 Muon 和 AdamW

一个 Transformer 里，MLP 的投影矩阵把整条隐藏向量映到下一层，词嵌入矩阵则按 token 选取一行。两块参数都可以是二维，参与前向计算的方式却不同。Muon 的参考配置把隐藏层的线性权重交给 Muon，把词嵌入、输出头、偏置和归一化增益交给 AdamW。AdamW 沿用 Adam 的梯度统计，同时把权重衰减单独施加到参数上。[Muon 的参数分组](https://github.com/KellerJordan/Muon#usage) · [AdamW 原文](https://arxiv.org/abs/1711.05101)

即使只看线性层，矩阵的形状也会影响学习率的含义。对于一个 $m\times n$ 的满秩动量矩阵，理想方向 $Q$ 有 $\min(m,n)$ 个单位奇异值。对它的 $mn$ 个元素取均方根，得到

$$
\operatorname{RMS}(Q)
=\frac{\lVert Q\rVert_F}{\sqrt{mn}}
=\frac{1}{\sqrt{\max(m,n)}}.
$$

方阵从 $1024\times1024$ 变成 $4096\times4096$ 时，同样的谱范数步长，对应的元素更新均方根从 $\eta/32$ 降到 $\eta/64$。Liu 等人在 Moonlight 的训练配方里给正交化后的方向乘上 $0.2\sqrt{\max(m,n)}$。根号这一项抵消了层宽带来的差异，$0.2$ 是他们用来对齐 AdamW 更新量级的经验选择。[Liu 等关于更新 RMS 的推导和实验](https://arxiv.org/html/2502.16982v1#S2.SS2)
