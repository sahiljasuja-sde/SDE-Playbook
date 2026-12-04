---
title: "Transformer Architecture — From Basics to Practical Usage"
order: 102
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-02]
---

# Transformer Architecture — From Basics to Practical Usage

The **Transformer architecture** is the neural network design behind modern LLMs (GPT, Claude, Llama). Instead of reading tokens sequentially one recurrent step at a time like older RNNs, a Transformer processes token sequences using stacked **attention** and **feed-forward (MLP)** layers with **residual connections** and **normalization**.

## 1. Real-world example: Summarizing a support ticket
Suppose a support agent pastes a 400-word ticket about a failed UPI refund:
`Customer paid Rs 1,299 via UPI at 10:15 AM, bank debited, order status still Pending after 2 hours.`

Inside a decoder-only LLM Transformer:
1. **Token + Position Representations:** Input tokens become embedding vectors plus positional information so the model knows token order.
2. **Stacked Transformer Blocks:** The representation passes through `L` identical layers (e.g., 32–80+ layers in larger models), each containing:
   * **Self-Attention** (mixing information across tokens), and
   * **Feed-Forward Network (FFN / MLP)** (transforming each token's representation through dense layers + non-linearity).
3. **Residual Connections & Layer/RMSNorm:** Skip connections (`x + sublayer(norm(x))`) keep gradients and information flowing cleanly through deep stacks.
4. **Output Projection (LM Head):** Final hidden states project over the vocabulary to produce next-token logits.

## 2. Why did Transformers replace RNNs for sequence modeling?
* **Parallelization during training:** RNNs compute hidden state $h_t$ from $h_{t-1}$ sequentially across sequence length $T$, limiting hardware parallelism; attention computes interactions across positions in parallel during training.
* **Long-range dependency access:** Information from an early constraint or instruction doesn't have to decay through dozens of sequential recurrent steps before reaching a later token.

## 3. How a Transformer block works step by step
For an input hidden state $X \in \mathbb{R}^{n \times d}$ (sequence length $n$, model dimension $d$):
1. Normalize (`RMSNorm` or `LayerNorm`).
2. Compute **Self-Attention** (`Attention(norm(X))`) and add residual: $H_1 = X + \text{Attn}(\text{Norm}(X))$.
3. Normalize $H_1$, pass through the **Feed-Forward Network** (often SwiGLU/GELU MLP), and add residual: $H_2 = H_1 + \text{MLP}(\text{Norm}(H_1))$.

Stacking many such blocks lets early layers capture syntax/local patterns and deeper layers capture reasoning, structure, and task behavior.

## 4. Practical example: Choosing model size & architecture trade-offs
Suppose you are building an automated code-review triage bot that runs `50,000` times/day:
* **Bigger/deeper dense Transformer:** Stronger multi-step reasoning on subtle bugs, higher GPU memory/latency and cost per call.
* **Smaller/faster Transformer (or MoE variant):** Lower latency and lower cost per request for routine classification/formatting, often sufficient when paired with clear instructions and retrieval context.

Key practical implications:
* **Compute scales with parameters & tokens:** More layers/hidden width (`d_model`) increases FLOPs and VRAM needed for weights and activations.
* **Depth + width shape capability:** Deeper/wider networks hold richer learned representations, while serving latency depends heavily on batching, quantization, and KV cache memory.

## 5. Transformer architecture in RAG & agent applications
In RAG and tool-calling agents:
* **Attention over retrieved context:** Self-attention lets tokens in the question and emerging answer attend to relevant passages placed earlier in the prompt.
* **Instruction + tool formatting:** The Transformer maps natural-language intent + tool schemas into structured tokens/arguments across layers.

Note that **embedding models** and **generative LLMs** both use Transformer ideas, but serve different roles: embedding models produce fixed/pooled vector representations for retrieval, while causal/autoregressive LLMs predict next tokens to generate text.

## 6. Practical: Inspect a Transformer block & parameter count in PyTorch
```bash
pip install torch
```

```python
import torch
import torch.nn as nn

block = nn.TransformerEncoderLayer(
    d_model=256,
    nhead=8,
    dim_feedforward=1024,
    batch_first=True
)

x = torch.randn(2, 16, 256)  # batch=2, seq_len=16, d_model=256
out = block(x)

param_count = sum(p.numel() for p in block.parameters())
print("Output shape:", out.shape)
print("Single block parameters:", param_count)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| A Transformer is just one big attention layer | Each block pairs attention with feed-forward layers, norms, and residuals |
| More layers always guarantee better real-world apps | Larger models cost more and run slower; task complexity and context quality matter too |
| Attention replaces feed-forward layers | Both are essential: attention routes information across tokens, FFNs transform representations |
| All Transformers are encoder-decoder models | Most chat/code LLMs use decoder-only architectures |
| Transformer weights store a live database of facts | Weights store compressed statistical patterns; external facts come via RAG/tools |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are the two main sub-layers in a standard Transformer block?** Self-attention (token-to-token interaction) and a position-wise feed-forward network (MLP), wrapped with normalization and residual connections.
* **Q2. Why are residual connections critical in deep Transformers?** They preserve clean gradient flow during training and let layers refine existing representations rather than overwriting them from scratch.
* **Q3. How does attention differ from an RNN over a sequence?** Attention can relate any two token positions directly rather than passing a single sequential hidden state step-by-step across the entire sequence.
* **Q4. What is the difference between a base pretrained LLM and an instruction/chat-tuned LLM?** Pretraining learns next-token prediction on broad corpora; post-training (SFT/RL/alignment) shapes instruction following, dialogue, and safety behavior.

## 9. Test your understanding
1. Which sub-layer mixes information across different token positions? *(Self-attention.)*
2. Why do Transformer blocks use residual connections (`x + sublayer(x)`)? *(To aid gradient flow and incremental representation refinement across many layers.)*
3. Do feed-forward layers process tokens independently after attention mixes them? *(Yes, position-wise per token representation.)*
4. Does a larger model always mean lower latency? *(No—larger models generally require more compute/memory unless offset by smaller architecture, quantization, or serving optimizations.)*

**Key mental model:** A Transformer stacks attention (which gathers context across tokens) and feed-forward layers (which process representations) with residuals and normalization to turn token sequences into next-token predictions.
