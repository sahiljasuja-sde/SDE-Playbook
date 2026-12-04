---
title: "KV Cache in LLMs — From Basics to Practical Usage"
order: 105
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-05]
---

# KV Cache in LLMs — From Basics to Practical Usage

**KV Cache** (Key-Value Cache) stores the computed **Key (`K`)** and **Value (`V`)** attention tensors for earlier tokens so the model does not recompute them from scratch for every newly generated token.

During autoregressive text generation, models emit one token at a time—making KV caching essential for fast interactive decoding.

## 1. Real-world example: Streaming a 300-token answer
Suppose you ask:
`Write a short explanation of idempotency keys in payment APIs.`

As the model generates token 1, then token 2, then token 300:
* **Without KV Cache:** At step $t$, the model recomputes `K` and `V` projections for *all* previous `1..t-1` tokens just to generate token $t$—doing redundant work at every step.
* **With KV Cache:** Tokens `1..t-1` already have their `K` and `V` tensors cached; at step $t$, the model mainly computes `Q`, `K`, and `V` for the *new* token, appends its `K` and `V` to the cache, and attends over the cached `K`/`V` history.

## 2. Why KV Cache exists: Prefill vs. Decode phases
LLM inference has two distinct phases:
1. **Prefill:** Processes all prompt tokens in parallel to produce initial hidden states and populate the initial KV cache.
2. **Decode:** Generates output tokens sequentially one step at a time, reading and extending the KV cache at each step.

Without KV caching, decode work per token grows linearly with sequence length, making long outputs slow and expensive in GPU compute.

## 3. How KV Cache works and why memory matters
For each layer, head, and token position in the sequence, KV cache stores Key and Value vectors.

Practical trade-off:
* **Saves compute:** Avoids recomputing past `K` and `V` projections at every decode step.
* **Uses GPU memory (VRAM):** Cached `K` and `V` tensors stay in memory for active sequences—so long contexts and high concurrency compete for VRAM alongside model weights.

Techniques like **Grouped-Query Attention (GQA)** (sharing `K`/`V` heads across query heads) and **PagedAttention** reduce KV cache memory footprint and fragmentation in production servers.

## 4. Practical example: High-concurrency chat & long contexts
Imagine serving `128` concurrent user streams with `8,000`-token average contexts on a GPU node:
* Each active request holds `K` and `V` entries across all layers for its sequence length.
* Very long contexts or huge batch sizes can make **KV cache memory**—not raw FLOPs—the bottleneck on how many concurrent requests fit on a GPU.
* When requests finish or time out, freeing their KV cache slots promptly is critical for throughput.

## 5. KV Cache in RAG, prefix caching & serving engines
* **Shared prefixes:** When many requests share the same system prompt or document prefix, reusing prefix computations/KV states avoids repeating identical work across requests.
* **Serving engines:** Production inference engines (such as vLLM) manage KV cache blocks dynamically across batches so memory stays utilized without excessive fragmentation.

## 6. Practical: Simulate KV cache growth across decode steps in PyTorch
```bash
pip install torch
```

```python
import torch

# Illustrative per-layer KV tensor shapes: [batch, num_kv_heads, seq_len, head_dim]
batch, kv_heads, head_dim = 2, 4, 64
bytes_per_fp16 = 2

# Prefill with 128 prompt tokens
k_cache = torch.randn(batch, kv_heads, 128, head_dim, dtype=torch.float16)
v_cache = torch.randn(batch, kv_heads, 128, head_dim, dtype=torch.float16)

# Generate 20 new tokens one step at a time, appending K and V each step
for _ in range(20):
    k_new = torch.randn(batch, kv_heads, 1, head_dim, dtype=torch.float16)
    v_new = torch.randn(batch, kv_heads, 1, head_dim, dtype=torch.float16)
    k_cache = torch.cat([k_cache, k_new], dim=2)
    v_cache = torch.cat([v_cache, v_new], dim=2)

kv_bytes_one_layer = (k_cache.numel() + v_cache.numel()) * bytes_per_fp16
print("Final seq_len in KV cache:", k_cache.shape[2])
print("Single-layer KV cache size (KB):", round(kv_bytes_one_layer / 1024, 2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| KV cache caches final text answers across users | It caches intermediate Key and Value attention tensors for active sequence tokens |
| KV cache is free in memory | It consumes GPU memory, which grows with batch size, context length, layers, and heads |
| KV cache is only used during training | It is primarily a runtime inference optimization for autoregressive generation |
| KV cache eliminates all compute per new token | The model still computes projections/attention for the new token and MLP layers |
| Longer context always has the same memory cost | Longer sequences store more cached `K`/`V` positions per request |

## 8. SDE2 / AI engineering interview questions
* **Q1. What problem does the KV cache solve during LLM generation?** It avoids recomputing Key and Value attention states for already-processed tokens at every new generated token step.
* **Q2. What is the main resource trade-off of KV caching?** It trades GPU memory (VRAM) for lower compute and faster token generation latency.
* **Q3. How do sequence length and concurrent batch size affect KV cache memory?** Total KV cache memory scales with batch size and sequence length across layers and KV heads.
* **Q4. How do techniques like GQA or PagedAttention relate to KV cache?** GQA reduces KV head count to shrink KV cache size; PagedAttention manages KV blocks efficiently in memory to reduce waste/fragmentation.

## 9. Test your understanding
1. What does "KV" stand for in KV cache? *(Key and Value tensors from attention.)*
2. Does KV cache primarily speed up prefill or sequential token generation (decode)? *(Sequential token generation across steps.)*
3. If concurrency and context lengths increase dramatically, what resource can become tight due to KV cache? *(GPU memory / VRAM.)*
4. Are cached K/V states reusable after a request finishes? *(A request's active sequence KV state is released when done; shared prefixes may be reused via prefix caching where supported.)*

**Key mental model:** KV cache avoids recomputing past attention Keys and Values at every generated token, trading memory for faster decoding.
Reply next to get the next 5 detailed Markdown guides (01-06 Temperature and Top-p through 01-10 Reasoning Models), or let me know if you want a specific concept or area next.
