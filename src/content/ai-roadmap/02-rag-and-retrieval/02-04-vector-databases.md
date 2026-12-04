---
title: "Vector Databases in RAG — From Basics to Practical Usage"
order: 204
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-04]
---

# Vector Databases in RAG — From Basics to Practical Usage

A **vector database** is a database designed to store high-dimensional vector embeddings (alongside payloads/metadata) and perform fast **similarity / nearest-neighbor search** over millions or billions of vectors—typically supporting filtering, persistence, updates, and scaling.

While a raw vector library in memory works for small prototypes or experiments, a vector database helps manage storage, indexing, filtering, and serving as your corpus and traffic grow.

## 1. Real-world example: Multi-team knowledge search across millions of chunks
Suppose an organization indexes `15,000,000` chunks across product specs, incident postmortems, and customer tickets, serving `200` queries/sec with metadata filters like `team = "payments"` and `doc_type = "runbook"`:
* Keeping everything ad-hoc in local Python arrays on one machine doesn't handle persistence, concurrent updates, filtered search, or horizontal scaling cleanly.
* A vector database (such as Qdrant, Pinecone, Weaviate, or Chroma—depending on deployment model and scale) stores vectors with metadata, builds approximate nearest-neighbor indexes, and returns top-`K` matches quickly.

## 2. Why vector databases matter beyond a plain list of numbers
* **Approximate search at scale:** Exact brute-force scan over millions of high-dimensional vectors on every query is slow; vector DBs use ANN indexes (like HNSW or IVF) to find close neighbors fast.
* **Metadata + vector filtering:** Real apps filter by tenant ID, permissions, date, or document type alongside semantic similarity.
* **Persistence, CRUD & operations:** Adding new documents, deleting outdated ones, persisting to disk, backing up, and serving concurrent queries require database-level management.

## 3. Key trade-offs when choosing a vector store
* **Managed service vs. self-hosted:** Managed vector DBs reduce cluster ops overhead; self-hosted options give control over data locality, network boundaries, and infra costs.
* **Dedicated vector DB vs. existing relational DB with vector support (`pgvector`):** For moderate scale or when your core relational data already lives in Postgres with transactional joins/filters, starting with `pgvector` avoids adding another moving database—whereas massive scale or specialized vector features may favor a dedicated vector DB.
* **Recall vs. latency vs. memory:** Faster/more compressed indexes can trade a tiny fraction of recall for lower latency and RAM usage.

## 4. Practical example: Avoiding unnecessary infrastructure early
Suppose you are building an MVP with `15,000` chunks and `5` daily testers:
* Standing up a complex distributed cluster on day one adds setup and maintenance overhead before you even validate retrieval quality.
* Start simple—validate chunking, embeddings, and `Recall@k` on your test set first—and scale or migrate the storage/index layer when data volume, concurrency, or latency requirements demand it.

## 5. Vector databases in RAG & agent applications
* **Filtered retrieval:** Tagging every chunk with `tenant_id`, `access_group`, `source`, and `updated_at` is critical for both relevance and security/access control.
* **Agent episodic memory:** Stores past task summaries or observations so agents can retrieve relevant prior context.

## 6. Practical: Minimal in-memory / vector-DB-style search abstraction in Python
```bash
pip install numpy
```

```python
import numpy as np

class SimpleVectorStore:
    def __init__(self):
        self.records = []  # list of dicts: id, vector, metadata, text

    def upsert(self, doc_id: str, vector: list[float], text: str, metadata: dict):
        v = np.array(vector, dtype=np.float32)
        norm = np.linalg.norm(v)
        if norm > 0:
            v = v / norm
        self.records = [r for r in self.records if r["id"] != doc_id]
        self.records.append({"id": doc_id, "vector": v, "text": text, "metadata": metadata})

    def search(self, query_vec: list[float], top_k: int = 2, where: dict | None = None):
        q = np.array(query_vec, dtype=np.float32)
        q_norm = np.linalg.norm(q)
        if q_norm > 0:
            q = q / q_norm

        scored = []
        for r in self.records:
            if where:
                if not all(r["metadata"].get(k) == v for k, v in where.items()):
                    continue
            sim = float(np.dot(q, r["vector"]))
            scored.append((sim, r["id"], r["text"], r["metadata"]))

        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[:top_k]

store = SimpleVectorStore()
store.upsert("c1", [0.9, 0.1, 0.0], "Retry 429s with exponential backoff.", {"service": "billing"})
store.upsert("c2", [0.85, 0.2, 0.0], "Rotate API keys every 90 days.", {"service": "security"})

results = store.search([0.88, 0.12, 0.0], top_k=2, where={"service": "billing"})
for sim, rid, txt, meta in results:
    print(f"id={rid} sim={round(sim, 4)} meta={meta} text={txt}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| A vector database replaces your primary database for everything | It specializes in vector similarity & filtered retrieval; keep system-of-record relational data in its proper store |
| Vector search alone solves all RAG retrieval problems | Exact keywords/BM25, good chunking, metadata filters, and reranking are often critical too |
| More complex vector infra automatically improves answer quality | Retrieval quality depends heavily on chunking, embeddings, query formulation, and ranking—not just DB choice |
| Metadata filtering is optional in multi-user apps | Filtering by user/tenant/permissions is vital for both relevance and access control |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is a vector database and why is it used in RAG applications?** It stores vector embeddings alongside metadata and indexes them for fast nearest-neighbor similarity search so relevant chunks can be retrieved at scale.
* **Q2. How do you decide between a dedicated vector database and a relational database with vector extensions?** Consider dataset size, QPS/latency targets, metadata filtering needs, operational overhead, and whether keeping data in one existing database simplifies architecture at your current scale.
* **Q3. Why is storing metadata alongside vectors important?** It enables filtering by attributes like category, date, source, or access permissions and helps trace/cite retrieved chunks.
* **Q4. What trade-offs govern vector search at scale?** Recall vs. latency vs. memory/storage cost, as well as index build/update cost when documents change frequently.

## 9. Test your understanding
1. What core problem do vector indexes solve over millions of embeddings? *(Fast nearest-neighbor search without scanning every vector linearly on every query.)*
2. Why attach metadata (like `doc_type` or `team`) to stored vectors? *(To filter results, enforce access rules, and inspect/cite sources.)*
3. Should you over-engineer distributed vector infra before testing your RAG pipeline on real queries? *(No—start simple, measure retrieval quality, and scale as real needs grow.)*
4. Does a vector DB replace clean chunking and good prompts? *(No—retrieval quality still depends heavily on chunking, embeddings, and prompt/reranking design.)*

**Key mental model:** A vector database indexes embeddings for fast similarity search with metadata—choose it based on actual scale, filtering, and operational trade-offs rather than hype.
