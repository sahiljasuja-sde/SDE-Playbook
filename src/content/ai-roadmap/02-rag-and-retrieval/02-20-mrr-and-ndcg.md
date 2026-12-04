---
title: "MRR and nDCG in RAG — From Basics to Practical Usage"
order: 220
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-20]
---

# MRR and nDCG in RAG — From Basics to Practical Usage

**MRR (Mean Reciprocal Rank)** and **nDCG (Normalized Discounted Cumulative Gain)** are **ranking quality metrics** that evaluate *not just whether* relevant chunks were retrieved, but **how high up in the ranked list** they appear—rewarding systems that put the best evidence at rank 1 or 2 rather than burying it at rank 8 or 10.

While `Recall@k` checks top-`k` inclusion, `MRR` and `nDCG` measure **ranking order**, which matters greatly when context windows are tight, rerankers reorder candidates, or only the top few chunks get close attention.

## 1. Real-world example: Rank 1 vs. Rank 6 in a tight context budget
Suppose your RAG prompt includes only the **top 3** chunks after retrieval/reranking to keep cost and latency low:
* **Retriever A** puts the exact answer chunk at **Rank 1** (`RR = 1/1 = 1.0`).
* **Retriever B** puts the exact answer chunk at **Rank 6** (`RR = 1/6 ≈ 0.167`).

Even if both might eventually find the chunk at a large `k`, Retriever A surfaces the right chunk right at the top—where it is immediately visible and doesn't get cut off by a small top-3 prompt limit.

## 2. How MRR (Mean Reciprocal Rank) works
For a single query $q$, let $\text{rank}_q$ be the **1-based rank position of the first relevant item** in the returned list (or `0` / undefined if no relevant item appears):

$$\text{RR}(q) = \begin{cases} \frac{1}{\text{rank}_q} & \text{if a relevant item is found at } \text{rank}_q \\ 0 & \text{if no relevant item is found} \end{cases}$$

Across $N$ queries:

$$\text{MRR} = \frac{1}{N} \sum_{i=1}^{N} \text{RR}(q_i)$$

* First relevant item at rank `1` $\rightarrow 1.0$
* First relevant item at rank `2` $\rightarrow 0.5$
* First relevant item at rank `4` $\rightarrow 0.25$

## 3. How nDCG (Normalized Discounted Cumulative Gain) works
**nDCG** goes a step further than MRR:
* It supports **graded relevance** (e.g., `0` = irrelevant, `1` = somewhat/partially helpful, `2` = directly answers the question) as well as binary relevance (`0` or `1`).
* It applies a **logarithmic position discount** so items appearing lower in the list (`position i`) contribute less than items near the top.
* It **normalizes** (`IDCG` = ideal DCG if all items were sorted in the best possible order) so `nDCG` lies on a clean `0.0` to `1.0` scale across queries with different numbers of relevant items.

$$\text{DCG@k} = \sum_{i=1}^{k} \frac{\text{rel}_i}{\log_2(i + 1)}, \qquad \text{nDCG@k} = \frac{\text{DCG@k}}{\text{IDCG@k}}$$
*(Standard graded DCG formulation for `rel_i >= 0`.)*

## 4. Practical example: Evaluating a reranker with MRR and nDCG
Suppose you add a **reranker** on top of hybrid search and evaluate on your golden set:
* Before reranking, relevant chunks often land at ranks `4–7`.
* After reranking, relevant chunks move to ranks `1–2`.

Both `MRR` and `nDCG@k` rise—quantifying that your reranker improved **ranking order**, not just candidate presence.

## 5. MRR and nDCG in RAG & evaluation pipelines
* **Combine with `Recall@k` and answer evals:** Use `Recall@k` to check candidate coverage, `MRR` / `nDCG` to check top-ranking position quality (especially before/after reranking or query rewriting), and faithfulness/correctness to check final LLM output.

## 6. Practical: Compute MRR and nDCG@k in Python
```python
import math

def reciprocal_rank(retrieved_ids: list[str], relevant_ids: set[str]) -> float:
    for idx, doc_id in enumerate(retrieved_ids, start=1):
        if doc_id in relevant_ids:
            return 1.0 / idx
    return 0.0

def dcg_at_k(relevances: list[float], k: int) -> float:
    total = 0.0
    for i, rel in enumerate(relevances[:k], start=1):
        total += rel / math.log2(i + 1)
    return total

def ndcg_at_k(relevances: list[float], k: int) -> float:
    actual = dcg_at_k(relevances, k)
    ideal_rels = sorted(relevances, reverse=True)
    ideal = dcg_at_k(ideal_rels, k)
    if ideal == 0.0:
        return 0.0
    return actual / ideal

# MRR across 2 queries
q1_rr = reciprocal_rank(["d_x", "d_rel_1", "d_y"], {"d_rel_1"})  # rank 2 -> 0.5
q2_rr = reciprocal_rank(["d_rel_2", "d_z"], {"d_rel_2"})           # rank 1 -> 1.0
print("MRR:", round((q1_rr + q2_rr) / 2.0, 4))

# nDCG@3 where graded relevance scores of retrieved items are [0, 2, 1]
# Ideal ordering would be [2, 1, 0]
print("nDCG@3:", round(ndcg_at_k([0.0, 2.0, 1.0], k=3), 4))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| MRR looks at every relevant item in the list | Standard MRR focuses on the **first** relevant item's rank for each query; nDCG accounts for multiple relevant items and graded relevance |
| Rank 1 and Rank 5 score the same in MRR and nDCG | Both MRR and nDCG penalize lower ranks—rank 1 scores higher than rank 5 |
| Ranking metrics alone measure whether the LLM hallucinated | They measure retrieval/ranking order; still evaluate end-to-end answer faithfulness and accuracy |
| Higher nDCG always means zero added latency | Improving ranking via reranking or extra stages can add latency/cost—track both quality and latency/cost |

## 8. SDE2 / AI engineering interview questions
* **Q1. What does MRR (Mean Reciprocal Rank) measure?** It averages the reciprocal rank ($1 / \text{rank}$ of the first relevant result, or `0` if none found) across queries, capturing how quickly the first relevant item appears near the top of the ranking.
* **Q2. How does nDCG differ from MRR?** nDCG evaluates across the top-`k` positions using position discounting ($\log_2(i+1)$) normalized by ideal DCG (`IDCG`), and naturally supports graded relevance levels (e.g., `0`, `1`, `2`) as well as multiple relevant items.
* **Q3. Why are MRR and nDCG especially useful when evaluating a reranker?** A reranker reorders candidates already retrieved; MRR and nDCG directly measure whether the reranker promoted the most relevant passages into top positions (`1`, `2`, `3`).
* **Q4. Why use both `Recall@k` and `nDCG@k` in a RAG eval suite?** `Recall@k` measures whether relevant chunks were retrieved within top `k`, while `nDCG@k` measures how well they are ordered near the top of that list.

## 9. Test your understanding
1. If the first relevant chunk is at rank 2, what is its reciprocal rank? *(`1/2 = 0.5`.)*
2. Why does nDCG divide DCG by IDCG? *(To normalize scores onto a `0` to `1` scale relative to the ideal ranking order for that query.)*
3. Which metric handles graded relevance scores (such as `0`, `1`, `2` usefulness) directly? *(nDCG.)*
4. Should you track latency/cost alongside `MRR` and `nDCG` when tuning retrieval or reranking? *(Yes.)*

**Key mental model:** `Recall@k` checks if the right chunks are in the top `k`, while `MRR` and `nDCG` check if they are ranked right at the top where they count most.
You have now completed all 20 detailed guides for Area 01 (LLM) and all 20 extra-detailed guides for Area 02 (RAG)!
