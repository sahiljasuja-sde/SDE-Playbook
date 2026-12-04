---
title: "Hybrid Search in RAG — From Basics to Practical Usage"
order: 209
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-09]
---

# Hybrid Search in RAG — From Basics to Practical Usage

**Hybrid search** combines **keyword/lexical search** (such as BM25) and **vector/semantic search** (dense embeddings)—merging their candidate results (commonly via **Reciprocal Rank Fusion (RRF)** or score normalization/fusion) so your RAG pipeline captures both exact terms and conceptual/semantic matches.

Because lexical and vector scores live on completely different scales (BM25 scores vs. cosine similarity scores), rank fusion methods like **RRF** merge ranked lists cleanly without needing fragile raw-score calibration.

## 1. Real-world example: Querying engineering docs with both concepts and exact names
Suppose a user asks:
`How does RedisCacheService handle eviction when maxmemory is reached?`

* **Vector search** understands *"eviction when memory is full"* and finds chunks about cache eviction policies even if phrased differently.
* **BM25 keyword search** locks onto exact identifiers like `RedisCacheService` and `maxmemory`.
* **Hybrid search** retrieves candidates from *both* lists and fuses them—surfacing chunks that match both the exact symbol and the eviction behavior.

## 2. Why hybrid search beats single-retriever setups on many workloads
Real user queries mix natural-language concepts with exact identifiers, acronyms, error codes, and proper nouns:
* Pure vector search can miss exact codes/IDs.
* Pure BM25 can miss paraphrases/synonyms.
* Hybrid search widens recall across both query styles before optional reranking narrows down the final top chunks.

## 3. How Reciprocal Rank Fusion (RRF) works
Instead of adding raw BM25 scores and raw cosine similarities directly (which have different ranges and distributions), **RRF** uses each document's **rank position** (`1, 2, 3, ...`) in each ranked list:

$$\text{RRF\_score}(d) = \sum_{r \in \text{rankings}} \frac{1}{k + \text{rank}_r(d)}$$

where `rank_r(d)` is the 1-based rank of document `d` in ranking list `r` (or omitted if absent from that list), and `k` is a smoothing constant (commonly `60` as an illustrative default—test on your eval set).

Higher ranks (smaller rank numbers like `1` or `2`) contribute higher RRF scores, and documents appearing near the top of **both** keyword and vector lists get boosted strongly.

## 4. Practical example: Merging two ranked lists with RRF
Suppose for a query:
* **BM25 ranking:** `[doc_A (rank 1), doc_B (rank 2), doc_C (rank 3)]`
* **Vector ranking:** `[doc_B (rank 1), doc_D (rank 2), doc_A (rank 3)]`

With `k = 60`:
* `doc_B` is rank 2 in BM25 and rank 1 in Vector: $\frac{1}{62} + \frac{1}{61} \approx 0.03252$
* `doc_A` is rank 1 in BM25 and rank 3 in Vector: $\frac{1}{61} + \frac{1}{63} \approx 0.03227$
* `doc_D` is only rank 2 in Vector: $\frac{1}{62} \approx 0.01613$

Both `doc_B` and `doc_A` rise cleanly above single-list items.

## 5. Hybrid search in RAG & reranking pipelines
* **Retrieve broader candidates, then rerank:** Pull e.g. top-`20` via hybrid search, then apply a **reranker** (such as a cross-encoder) to select the top `4–6` chunks sent to the LLM—balancing recall (`Recall@k`) with context precision and prompt cost.
* **Measure on your eval set:** Test vector-only, BM25-only, and hybrid search on your golden questions to confirm real `Recall@k` gains.

## 6. Practical: Reciprocal Rank Fusion (RRF) implementation in Python
```python
def reciprocal_rank_fusion(
    ranked_lists: list[list[str]],
    k: int = 60,
    top_n: int = 5,
) -> list[tuple[str, float]]:
    scores: dict[str, float] = {}
    for ranking in ranked_lists:
        for rank_idx, doc_id in enumerate(ranking, start=1):
            scores[doc_id] = scores.get(doc_id, 0.0) + 1.0 / (k + rank_idx)

    merged = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    return merged[:top_n]

bm25_top = ["d_err_409", "d_retry_guide", "d_auth_spec", "d_faq"]
vector_top = ["d_retry_guide", "d_backoff_tuning", "d_err_409", "d_timeout_notes"]

fused = reciprocal_rank_fusion([bm25_top, vector_top], k=60, top_n=4)
for doc_id, rrf_score in fused:
    print(f"doc_id={doc_id:<18} rrf_score={rrf_score:.6f}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| You should add raw BM25 scores and raw cosine similarities directly without normalization/fusion | Their scales and distributions differ; rank-based fusion like RRF avoids raw-score scale mismatch |
| Hybrid search always beats every single retriever on 100% of queries | Usually it improves overall recall across diverse queries, but benchmark on your actual test set |
| Hybrid search eliminates the need for chunking or reranking | Chunk quality, metadata filters, and reranking still heavily impact precision and answer quality |
| RRF constant `k` must never be tested | `k=60` is a common starting point, but you can tune retrieval parameters and evaluate with `Recall@k` |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is hybrid search in RAG and why is it used?** It combines lexical/keyword search (like BM25) and semantic/vector search so retrieval catches both exact terms/identifiers and conceptual/paraphrased matches.
* **Q2. How does Reciprocal Rank Fusion (RRF) combine results from multiple retrievers?** It sums $\frac{1}{k + \text{rank}}$ across result lists for each document using rank positions rather than uncalibrated raw scores, naturally rewarding documents that rank well across sources.
* **Q3. Why is RRF often simpler than directly summing BM25 and cosine similarity scores?** BM25 scores are unbounded TF-IDF/length-weighted values while cosine similarities lie in bounded ranges, making direct addition sensitive to score scale differences.
* **Q4. How does hybrid search pair with reranking in a RAG pipeline?** Hybrid search retrieves a high-recall candidate pool of chunks, and a reranker re-scores those candidates more carefully so the strongest chunks reach the LLM prompt.

## 9. Test your understanding
1. Which two retrieval approaches are combined in standard hybrid search? *(Keyword/lexical search like BM25 and vector/semantic similarity search.)*
2. In RRF, does a document at rank 1 get a higher or lower contribution than rank 5? *(Higher contribution, since rank number is in the denominator.)*
3. If a document appears in both ranked lists near the top, what happens to its RRF score? *(It accumulates contributions from both lists, boosting its combined score.)*
4. How should you verify that hybrid search helps your RAG app? *(Measure `Recall@k` and downstream answer quality on a test set.)*

**Key mental model:** Hybrid search pairs lexical precision with semantic recall and fuses rankings cleanly (e.g., via RRF)—then feeds top candidates into reranking and grounded generation.
