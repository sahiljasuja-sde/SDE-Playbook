---
title: "Recall@k in RAG — From Basics to Practical Usage"
order: 219
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-19]
---

# Recall@k in RAG — From Basics to Practical Usage

**Recall@k** measures what fraction of all **relevant** items (such as ground-truth relevant chunks or documents for a query) appear within the **top `k` retrieved results** returned by your retriever.

In RAG, if the chunk containing the answer isn't inside your top `k` retrieved chunks, the generator LLM rarely has a chance to answer accurately from context—making `Recall@k` a foundational retrieval metric.

## 1. Real-world example: Checking whether the right runbook chunk made Top-5
Suppose for a test question:
`How do we roll back a bad release safely?`

Your ground-truth evaluation label says there are **2 relevant chunks** in the corpus (`chunk_rollback_steps` and `chunk_canary_abort`), and your retriever returns `5` chunks (`k = 5`):
* If **both** relevant chunks appear in the top 5: $\text{Recall@5} = \frac{2}{2} = 1.0$ (`100%`).
* If **1** of the 2 relevant chunks appears in the top 5: $\text{Recall@5} = \frac{1}{2} = 0.5$ (`50%`).
* If **0** relevant chunks appear in the top 5: $\text{Recall@5} = \frac{0}{2} = 0.0$ (`0%`).

## 2. Formula & how to read `Recall@k`
For a single query $q$ with set of relevant items $R_q$ ($\vert{}R_q\vert{} > 0$) and top-$k$ retrieved items $T_{q,k}$:

$$\text{Recall@k}(q) = \frac{\vert{}R_q \cap T_{q,k}\vert{}}{\vert{}R_q\vert{}}$$

Across an evaluation set of $N$ queries, you average `Recall@k(q)` over the queries to track overall retriever coverage.

## 3. Why `Recall@k` matters before tuning prompts or models
* **Isolates retrieval failures from generation failures:** If `Recall@5` is `0.35` on your 30–50 golden questions, blaming the LLM prompt won't fix missing evidence—you first need better chunking, embeddings, metadata filters, query rewriting, or hybrid search.
* **Choosing `k`:** Larger `k` (e.g., `k = 10` or `20` as first-stage candidates) usually raises `Recall@k` at the cost of more candidates to rerank or more context tokens if sent directly to the LLM.

## 4. Practical example: Comparing two chunking/retrieval configs on 30 questions
Suppose you test **Config A** (512-token chunks, vector only) vs. **Config B** (structure-aware chunks + hybrid BM25/vector search) on 30 golden questions:
* Config A mean `Recall@5` = `0.63`
* Config B mean `Recall@5` = `0.87`

That concrete number tells you Config B surfaces the right chunks in Top-5 far more often—giving you measurable proof rather than guesswork.

## 5. `Recall@k` in RAG & evaluation pipelines
* **Pair with ranking metrics (`MRR` / `nDCG`) and end-to-end evals:** `Recall@k` checks *whether* relevant items made the top `k`, while `MRR` and `nDCG` care more about *how high up* (rank 1 vs. rank 5) relevant items appear, and faithfulness/correctness checks the final LLM answer.
* **CI regression gate:** Track `Recall@k` on your golden dataset whenever you change chunking, embeddings, or retrieval logic.

## 6. Practical: Compute `Recall@k` across an evaluation set in Python
```python
def recall_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int) -> float:
    if not relevant_ids or k <= 0:
        return 0.0
    top_k = set(retrieved_ids[:k])
    hits = len(top_k.intersection(relevant_ids))
    return hits / len(relevant_ids)

eval_cases = [
    {
        "retrieved": ["c_10", "c_02", "c_99", "c_05", "c_14"],
        "relevant": {"c_02", "c_14"},
    },
    {
        "retrieved": ["c_31", "c_44", "c_50", "c_61", "c_72"],
        "relevant": {"c_88"},
    },
]

k = 5
scores = [recall_at_k(item["retrieved"], item["relevant"], k) for item in eval_cases]
for idx, sc in enumerate(scores, 1):
    print(f"Case {idx} Recall@{k}: {sc:.2f}")
print(f"Mean Recall@{k}: {sum(scores) / len(scores):.4f}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| `Recall@k` measures whether the LLM's final written answer is polite or well-formatted | `Recall@k` measures **retrieval** coverage—how many relevant items appear in the top `k` retrieved results |
| `Recall@k` and Precision@k mean the same thing | Recall@k divides relevant hits in top-`k` by **total relevant items** for the query; Precision@k divides relevant hits in top-`k` by **`k`** (or returned count) |
| Increasing `k` to 50 has zero downsides | Larger `k` increases reranking/context size, cost, and potential distraction noise if irrelevant items are fed to the LLM |
| `Recall@k = 1.0` guarantees 100% answer accuracy | Even when the right chunk is retrieved, prompt design, context limits, or model reasoning can still affect the final answer |

## 8. SDE2 / AI engineering interview questions
* **Q1. What does `Recall@k` measure in a RAG system?** It measures the proportion of all relevant ground-truth chunks/documents for a query that appear within the top `k` results returned by retrieval.
* **Q2. Why is `Recall@k` a high-priority metric when debugging a RAG pipeline?** Because if relevant chunks are missing from top-`k` retrieval, downstream generation lacks key evidence; measuring `Recall@k` isolates retrieval effectiveness from LLM generation.
* **Q3. How does changing `k` affect `Recall@k` and downstream RAG performance?** Increasing `k` generally increases or maintains `Recall@k` by widening the candidate net, while increasing downstream compute/reranking or context-window noise if too many irrelevant chunks are included.
* **Q4. Why pair `Recall@k` with `MRR` or `nDCG`?** `Recall@k` treats all positions within top-`k` equally once included, whereas `MRR` and `nDCG` reward placing relevant chunks higher up in the ranking (such as rank 1 vs. rank 5).

## 9. Test your understanding
1. If a query has 2 relevant chunks and 1 of them is in the top 5 retrieved chunks, what is `Recall@5`? *(`0.5` or `50%`.)*
2. If `Recall@5` is very low on your test set, which part of the RAG pipeline should you inspect first? *(Retrieval—chunking, embeddings, filters, query rewriting, or hybrid/BM25 setup.)*
3. Does `Recall@k` penalize placing a relevant item at rank 4 instead of rank 1 when both are inside top-5? *(No—both count inside top-5 for `Recall@k`; `MRR` and `nDCG` reflect rank position.)*
4. Should you test retrieval changes on a fixed golden question set? *(Yes.)*

**Key mental model:** `Recall@k` tells you whether the right evidence made it into the top `k` retrieved candidates—measure it early and often to fix retrieval before tuning generation.
