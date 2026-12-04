---
title: "Embeddings in RAG & LLMs — From Basics to Practical Usage"
order: 201
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-01]
---

# Embeddings in RAG & LLMs — From Basics to Practical Usage

An **embedding** is a dense numerical vector (a list of floating-point numbers, such as `384`, `768`, `1024`, or `1536` dimensions) that represents the semantic meaning or structure of text, code, or other data so items with related meanings end up close together in vector space.

Instead of matching only exact literal words, embeddings let a system find passages that express the same concept using different phrasing.

## 1. Real-world example: Searching internal runbooks
Suppose an engineer searches an internal runbook index for:
`Why are background workers dropping jobs after a network blip?`

A runbook section might be titled **Worker Lease Expiry & Heartbeat Timeout** and explain that workers whose heartbeats stop during a network partition lose their job lease and another worker picks up the task—without ever using the exact words `"dropping jobs"` or `"blip"`.

Internal processing flow:
* **Step 1: Raw text** — Query: `"Why are background workers dropping jobs after a network blip?"` vs. Runbook chunk: `"If a worker misses heartbeats past lease_ttl, its active task lease expires and is requeued..."`
* **Step 2: Embedding model forward pass** — Each text passes through an embedding encoder (e.g., a sentence/embedding Transformer).
* **Step 3: Dense vector** — Query becomes `v_q` (e.g., `[0.042, -0.118, 0.077, ...]`) and chunk becomes `v_c` (e.g., `[0.039, -0.112, 0.081, ...]`).
* **Step 4: Similarity comparison** — Comparing `v_q` and `v_c` in vector space shows high semantic alignment even though exact keywords differ.
* **Step 5: Retrieval & generation** — The top-matching chunks are passed into the LLM prompt so it answers grounded in your actual runbook.

## 2. Why keyword search alone isn't always enough
Pure lexical/keyword search looks for exact word/token overlap:
* **Synonyms & paraphrasing:** `"refund window"` vs. `"return eligibility period"` or `"memory leak"` vs. `"unbounded heap growth"`.
* **Cross-lingual or domain phrasing:** Users ask in everyday language while docs use formal specs.

Embeddings capture semantic closeness—though they can still miss exact error codes, identifiers, or rare part numbers where exact keyword/BM25 search excels.

## 3. How embeddings work in practice
1. **Encoder maps text to a fixed-size vector:** A query of `8` tokens and a chunk of `300` tokens can both produce a `768`-dimensional vector (`float32` or `float16`).
2. **Same embedding model for indexing and querying:** You must embed documents and user queries with the **same** (or compatible) embedding model so their vector spaces align. Switching embedding models later requires re-embedding your corpus.
3. **Dimension & precision trade-offs:** Higher dimensions (`1024`–`1536+`) can capture finer nuance at higher vector storage/memory and search cost; lower dimensions (`256`–`768`) or `float16`/`int8` vectors save memory and speed up search—always benchmark on your eval set.

## 4. Practical example: Storage math for embeddings at scale
Suppose you index `500,000` document chunks using `1,024`-dimensional `float32` (`4 bytes` per float) embeddings:

$$\text{Bytes per vector} = 1,024 \times 4 = 4,096\text{ bytes} \approx 4\text{ KB}$$

$$\text{Raw vector memory} = 500,000 \times 4\text{ KB} = 2,000,000\text{ KB} \approx 1.91\text{ GiB}$$

Plus HNSW index graph overhead, IDs, and metadata—showing why chunk count, vector dimension, and quantization matter in RAG system design.

## 5. Embeddings in RAG & agent applications
* **Two-stage / hybrid retrieval:** Embeddings retrieve semantically related chunks fast, while keyword/BM25 search catches exact symbols/terms and rerankers refine final ordering.
* **Long-term memory:** User preferences, past notes, or resolved incidents can be embedded and retrieved across sessions when relevant.

## 6. Practical: Generate & compare embeddings in Python
```bash
pip install sentence-transformers numpy
```

```python
import numpy as np
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")

sentences = [
    "Worker heartbeat timeout causes task lease expiration.",
    "Background jobs get requeued when a node loses network connectivity.",
    "Bake sourdough bread at 230C for 25 minutes.",
]

vecs = model.encode(sentences, normalize_embeddings=True)
print("Embeddings shape:", vecs.shape)  # (3, 384)

# Since vectors are L2-normalized, dot product equals cosine similarity
sim_related = float(np.dot(vecs[0], vecs[1]))
sim_unrelated = float(np.dot(vecs[0], vecs[2]))
print("Similarity (related worker/network):", round(sim_related, 4))
print("Similarity (worker vs baking):      ", round(sim_unrelated, 4))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Embeddings are the same as token IDs | Token IDs are discrete integer vocabulary indices; embeddings are learned dense vectors |
| An embedding model generates chat answers directly | Embedding models encode text into vectors for similarity/retrieval; generative LLMs produce text responses |
| You can embed docs with Model A and queries with Model B arbitrarily | Embeddings must come from the same (or explicitly aligned) embedding space; changing models usually requires re-indexing |
| Higher vector dimensions always win in every app | Higher dimensions cost more memory/latency and can overfit noisy chunks; measure Recall@k on your data |
| Semantic embeddings never miss exact matches | Embeddings can rank near-misses above exact error codes, IDs, or acronyms—combine with keyword search and reranking |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is an embedding and how is it used in RAG?** It is a dense numerical vector representation of text/data that encodes semantic meaning so relevant chunks can be retrieved by vector similarity for a given query.
* **Q2. Why must you re-index when changing your embedding model?** Different embedding models learn different vector spaces and dimensions; mixing incompatible spaces breaks similarity comparisons.
* **Q3. Why do embeddings sometimes struggle with exact identifiers, error codes, or rare terms?** Dense semantic vectors compress broad meaning and may treat near-synonymous concepts as closer than a specific exact string or code.
* **Q4. How do vector dimensions and float precision affect RAG infrastructure?** Larger dimensions and `float32` vs. `float16`/`int8` increase RAM/disk footprint and index/search latency, so you balance retrieval quality against memory and latency budgets.

## 9. Test your understanding
1. What does an embedding model output for a piece of text? *(A numerical vector representation, not a final chat answer.)*
2. If you switch to a new embedding model, what must you do with existing indexed chunks? *(Re-embed/re-index them with the new model so query and document vectors share the same space.)*
3. Do `1,024`-dim `float32` vectors take more memory than `384`-dim vectors? *(Yes—roughly `1024 / 384` times as much raw vector memory.)*
4. Are embeddings alone always enough for exact error codes or part numbers? *(No—keyword/BM25 search and reranking help cover exact terms.)*

**Key mental model:** Embeddings turn text into dense vectors where semantic closeness maps to geometric proximity—keep embedding models consistent, size dimensions thoughtfully, and pair with keyword/reranking layers.
