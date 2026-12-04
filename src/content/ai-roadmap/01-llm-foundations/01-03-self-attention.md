---
title: "Self-Attention in LLMs — From Basics to Practical Usage"
order: 103
subsection: "Area 01: LLM Foundations"
tags: [ai-roadmap, llm, area-01, concept-03]
---

# Self-Attention in LLMs — From Basics to Practical Usage

**Self-attention** is the mechanism that lets each token in a sequence look at other tokens and weigh which ones are most relevant when building its next representation.

Instead of treating a sentence as isolated words, self-attention lets pronouns, qualifiers, entities, and instructions dynamically connect across context.

## 1. Real-world example: Resolving references in a refund request
Consider this prompt:
`The customer ordered two mechanical keyboards, returned one because the spacebar rattled, and asked for a partial refund.`

When the model processes words near the end (like `one` or `partial refund`):
* **Query (`Q`):** Represents what the current token is looking for (e.g., *"which item was returned?"*).
* **Key (`K`):** Represents what each token in the sequence advertises/matches on.
* **Value (`V`):** Represents the actual content/information carried by each token to be aggregated.

Attention scores pair `Q` with `K` across tokens so `one` strongly attends to `mechanical keyboards` and `spacebar rattled` rather than unrelated filler words.

## 2. Why do we need self-attention?
Without self-attention (or similar context mixing):
* Ambiguous words (`bank` by a river vs. `bank` transfer, or `it` referring to an API vs. a database) lack contextual disambiguation.
* Long-range dependencies—like a constraint in paragraph 1 (`"Reply in bullet points under 100 words"`) affecting generation in paragraph 4—are harder to preserve.

## 3. How self-attention works conceptually
For each token embedding:
1. Project into **Query ($q$)**, **Key ($k$)**, and **Value ($v$)** vectors using learned weight matrices ($W_Q, W_K, W_V$).
2. Compute similarity scores between a token's query and keys across relevant tokens (scaled by $\sqrt{d_k}$ for numerical stability).
3. Apply **softmax** to turn scores into attention weights summing to `1`.
4. Take a weighted sum of the **Value ($v$)** vectors.

In **Causal (masked) self-attention** used in autoregressive LLMs, token at position $i$ can attend only to positions $\le i$ (past and current tokens), not future tokens yet to be generated. **Multi-Head Attention** runs several attention heads in parallel so different heads can track different relationships (syntax, coreference, formatting cues).

## 4. Practical example: Prompt structure & "lost in the middle" effects
Suppose you build a legal/policy Q&A assistant and place a critical rule in the middle of a `40,000`-token context dump:
* Top: `15,000` tokens of background policy.
* Middle: `10,000` tokens where the key refund rule sits buried.
* Bottom: `15,000` tokens of appendices + user question.

Practical engineering consequences:
1. **Attention is quadratic in sequence length ($O(n^2)$):** Doubling context length roughly quadruples attention compute/memory work (before optimizations like FlashAttention / GQA).
2. **Relevant context placement matters:** Putting crisp instructions and the most relevant retrieved passages near the top/end—and filtering out irrelevant noise—improves grounding and reduces token waste.

## 5. Self-attention in RAG & agent applications
* **RAG chunk relevance:** If you dump 20 low-relevance chunks into the prompt, attention weights spread across noisy text, increasing hallucination risk and cost. Passing fewer, higher-precision chunks keeps focus sharp.
* **Agent tool traces:** When an agent calls 5 tools and reads JSON outputs, self-attention connects error messages or IDs from earlier tool outputs to the next tool call.

## 6. Practical: Compute scaled dot-product self-attention in PyTorch
```bash
pip install torch
```

```python
import math
import torch
import torch.nn.functional as F

torch.manual_seed(42)
batch, seq_len, d_model = 1, 4, 8
x = torch.randn(batch, seq_len, d_model)

wq = torch.nn.Linear(d_model, d_model, bias=False)
wk = torch.nn.Linear(d_model, d_model, bias=False)
wv = torch.nn.Linear(d_model, d_model, bias=False)

q, k, v = wq(x), wk(x), wv(x)
scores = (q @ k.transpose(-2, -1)) / math.sqrt(d_model)

# Causal mask so position i cannot attend to future positions > i
causal_mask = torch.triu(torch.ones(seq_len, seq_len), diagonal=1).bool()
scores = scores.masked_fill(causal_mask, float("-inf"))

weights = F.softmax(scores, dim=-1)
context_out = weights @ v

print("Attention weights shape:", weights.shape)
print("Row 3 weights (sums to ~1):", weights[0, 3].detach().numpy().round(3))
print("Output shape:", context_out.shape)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Self-attention compares raw words directly | It compares learned Query and Key projections of token representations |
| Every token attends equally to all others | Softmax assigns higher weights to relevant tokens and near-zero to irrelevant ones |
| Causal LLMs look ahead at future tokens during generation | Causal masking restricts attention to current and earlier tokens |
| Bigger context window means free attention | Longer sequences increase compute/memory costs and can dilute focus if noisy |
| Attention weights are always a complete explanation of reasoning | Attention shows information routing, not a full causal proof of model behavior |

## 8. SDE2 / AI engineering interview questions
* **Q1. What do Query, Key, and Value represent in self-attention?** Query is what the current token seeks, Key is what candidate tokens match against, and Value is the content aggregated based on match weights.
* **Q2. Why do we scale dot products by $\frac{1}{\sqrt{d_k}}$?** Large key/query dimensions make dot products large in magnitude, pushing softmax into flat saturation regions with tiny gradients.
* **Q3. Why does causal self-attention mask future positions?** During autoregressive generation and training, future tokens must not leak into earlier token predictions.
* **Q4. How does multi-head attention help compared to a single attention head?** Multiple heads attend to different subspaces/relationships simultaneously (e.g., local syntax vs. long-range references).

## 9. Test your understanding
1. Which vectors are compared via dot product to compute similarity weights? *(Queries and Keys.)*
2. Which vectors are summed using the softmax weights to produce the output? *(Values.)*
3. In a causal decoder LLM, can token 2 attend to token 5? *(No—future positions are masked out.)*
4. Why does stuffing irrelevant text into a prompt hurt? *(It wastes tokens/compute and can distract attention from relevant facts.)*

**Key mental model:** Self-attention uses Queries and Keys to score relevance across tokens and aggregates Values so each token can pull in relevant context.
