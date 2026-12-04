---
title: "Reranking in RAG — From Basics to Practical Usage"
order: 210
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-10]
---

# Reranking in RAG — From Basics to Practical Usage

**Reranking** is a second-stage scoring step where a dedicated **reranker model** (often a cross-encoder or specialized relevance reranker) evaluates the top candidate chunks returned by an initial fast retriever (vector, BM25, or hybrid) and re-orders them by true query-to-passage relevance before sending the best chunks into the LLM prompt.

First-stage retrieval optimizes for **fast candidate recall** across large indexes; reranking optimizes for **high-precision ordering** on a smaller candidate set before context assembly.

## 1. Real-world example: Picking the exact 4 chunks out of 20 retrieved candidates
Suppose a user asks:
`Can a paused subscription still trigger an annual renewal invoice?`

Your hybrid retriever returns `20` candidate chunks:
* Chunk #3 talks generally about monthly billing cycles (high vector similarity to `"billing"`/`"invoice"`, but doesn't answer the paused-subscription rule).
* Chunk #14 explicitly states: *"Paused subscriptions do not generate recurring or annual renewal invoices while in PAUSED status."*

A **reranker** inspects the query and each candidate chunk together more deeply, promoting Chunk #14 to the top so the LLM receives the exact answer chunk high in its context instead of burying it or crowding it out.

## 2. Why add a reranker instead of relying only on first-stage retrieval?
* **Cross-attention / deeper relevance scoring:** First-stage bi-encoder embeddings encode queries and chunks separately into vectors, which is fast for searching millions of items but compresses rich token-level interaction; a reranker scores query + candidate pairs jointly for finer relevance discrimination.
* **Cleaner context window & fewer hallucinations:** Putting more relevant chunks at the top—and dropping weak candidates—reduces prompt noise, saves tokens, and helps the LLM stay grounded.

## 3. Two-stage retrieval trade-offs (Speed vs. Precision)
* **Why not rerank every document in the database?** Reranking is slower and more compute-heavy per candidate than vector/BM25 lookup—so you run fast retrieval first to fetch e.g. `20–50` candidates (illustrative range) and rerank only that small candidate set to pick the top `3–6` chunks.
* **Latency & cost budget:** Reranking adds a model call/compute step on every query, so measure p95 latency and cost against retrieval/answer accuracy gains on your eval set.

## 4. Practical example: Fixing "almost-right" top-3 results
Suppose your RAG app sends only the top `3` retrieved chunks to the LLM to keep prompts short and cheap:
* Without reranking, the true answer chunk frequently lands at rank `5` or `6`, causing the LLM to say `"I don't know"` or give a partial answer.
* Adding a reranker over the top `20` candidates promotes the answer chunk into the top `3`, raising answer quality while keeping prompt size small.

## 5. Reranking in RAG & agent applications
* **Pairs naturally with Hybrid Search:** Hybrid search casts a wide net (high recall), and reranking filters/orders the net down to the sharpest chunks for generation.
* **Evaluate with ranking & retrieval metrics:** Track `Recall@k`, `MRR` / `nDCG`, and final answer faithfulness/correctness before and after adding reranking.

## 6. Practical: Rerank candidate chunks with a cross-encoder in Python
```bash
pip install sentence-transformers
```

```python
from sentence_transformers import CrossEncoder

# Cross-encoder jointly scores (query, passage) pairs
reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

query = "How do I prevent duplicate charges when a client retries a payment?"
candidates = [
    {"id": "c1", "text": "Use idempotency keys on payment requests so retries return the stored result safely."},
    {"id": "c2", "text": "Configure TLS 1.3 certificates on the load balancer ingress."},
    {"id": "c3", "text": "Store unique idempotency keys in durable storage alongside request payload hash."},
    {"id": "c4", "text": "Export weekly analytics CSVs from the reporting warehouse."},
]

pairs = [(query, c["text"]) for c in candidates]
scores = reranker.predict(pairs)

ranked = sorted(zip(scores, candidates), key=lambda x: x[0], reverse=True)
for score, ch in ranked[:3]:
    print(f"score={float(score):.4f} | id={ch['id']} | {ch['text']}")
```
*(Benchmark candidate rerankers on your own domain queries, latency budget, and hardware.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Reranking searches the entire database from scratch | Reranking scores a candidate set already retrieved by first-stage search (vector/BM25/hybrid) |
| Reranking adds zero latency | It adds compute/inference latency proportional to the number of reranked candidates |
| Reranking replaces good chunking and embeddings | Poorly chunked or missing documents can't be rescued if they never enter the candidate pool |
| You should always pass 30 reranked chunks to the LLM | Passing too many chunks wastes tokens and can add noise; select the top `K` validated on evals |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is reranking in a RAG pipeline and where does it happen?** Reranking is a second-stage relevance scoring step applied to top candidate chunks from initial retrieval (vector, BM25, or hybrid) to order the most relevant passages highest before building the LLM prompt.
* **Q2. Why use a two-stage pipeline (fast retrieval + reranker) instead of reranking all documents?** Bi-encoder/lexical retrieval scales fast across millions of chunks, while cross-encoder/reranker scoring is more compute-intensive per pair—so narrowing to top candidates first keeps latency practical.
* **Q3. How does reranking help reduce LLM hallucinations and token waste?** By surfacing genuinely relevant chunks near the top and avoiding stuffing irrelevant chunks into the prompt.
* **Q4. How do you evaluate whether a reranker improves your RAG system?** Compare retrieval/ranking metrics (`Recall@k`, `MRR`/`nDCG`), end-to-end answer accuracy, p95 latency, and cost on a golden evaluation set.

## 9. Test your understanding
1. Does reranking happen before or after initial candidate retrieval? *(After initial candidate retrieval, on the retrieved candidates.)*
2. Why is reranking typically run on e.g. 15–50 candidates rather than millions of documents? *(Because detailed pair scoring is slower/heavier per item than initial vector/keyword lookup.)*
3. Can reranking find a chunk that wasn't retrieved in the candidate set at all? *(No—it re-ranks the candidate chunks provided to it.)*
4. Should you check latency alongside relevance gains when adding a reranker? *(Yes.)*

**Key mental model:** First-stage search casts a fast, wide net; reranking sharpens precision on the top candidates before the LLM reads them—always measure quality vs. latency on evals.
Reply next to get the next 5 extra-detailed Markdown guides for Area 02 (RAG — Concepts 02-11 Query Rewriting through 02-15 Document Parsing), or tell me which concept or area you want next.
