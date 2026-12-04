---
title: "pgvector in RAG — From Basics to Practical Usage"
order: 205
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-05]
---

# pgvector in RAG — From Basics to Practical Usage

**pgvector** is an open-source extension for **PostgreSQL** that adds a `vector` data type and similarity search indexes/operators directly inside Postgres—allowing you to store embeddings alongside your relational tables, metadata, and SQL filters in one database.

For teams already running Postgres, `pgvector` lets you build RAG and semantic search without immediately introducing a separate database service.

## 1. Real-world example: Searching product docs & support tickets in Postgres
Suppose your backend already stores `documents`, `users`, and `permissions` in PostgreSQL:
* Instead of duplicating document metadata and access rules across a separate external vector store and syncing them via async pipelines, you can store chunk embeddings in a `vector` column in Postgres (`chunk_embeddings`), join with relational tables, and filter with standard SQL `WHERE` clauses.
* For small-to-moderate corpora and typical application traffic, keeping relational data and vector search together simplifies operations, backups, and transactions.

## 2. Why teams start with `pgvector`
* **Fewer moving parts:** One database to back up, monitor, migrate, and secure—especially helpful when starting out or when your application data already lives in Postgres.
* **Rich SQL filtering & joins:** Combine vector distance ordering (`ORDER BY embedding <=> query_vec`) with relational joins, tenant IDs, timestamps, or status flags in a single query.
* **Familiar operational tooling:** Uses standard SQL, connection pools, and Postgres operational practices your team already knows.

## 3. Key trade-offs and scaling limits to watch
* **Shared compute & memory:** Because vector search runs inside Postgres, heavy vector queries and large HNSW/IVFFlat indexes share Postgres RAM (`shared_buffers` / maintenance memory) and CPU with transactional workloads.
* **Index build & memory cost:** Building vector indexes on large tables takes time and memory; monitor query latency, index memory, and `Recall@k` as your row count grows.
* **When to separate:** If vector scale, write throughput, or specialized vector workloads grow large enough to contend with core OLTP traffic or exceed comfortable single-DB limits, you can separate or scale out dedicated vector storage.

## 4. Practical example: Filtering with `WHERE` alongside vector similarity
Suppose a multi-tenant RAG app stores chunks for `tenant_id = 'acme'` and `is_archived = false`:
* Filtering on indexed columns in SQL narrows candidates and ensures tenant isolation.
* Always verify query plans (`EXPLAIN ANALYZE`) and test retrieval accuracy (`Recall@k`) on realistic queries rather than assuming default settings are optimal for every dataset.

## 5. `pgvector` in RAG & agent applications
* **End-to-end RAG MVP:** Ideal for the roadmap's "Chat with your PDFs" build—storing parsed chunks, embeddings, and citations in Postgres and combining vector search with keyword search (`tsvector` / BM25) and reranking.
* **Agent memory & auditability:** Keeps session/memory records and metadata cleanly queryable in SQL.

## 6. Practical: Schema & similarity query pattern with `pgvector` (SQL + Python)
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS doc_chunks (
    id BIGSERIAL PRIMARY KEY,
    doc_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    chunk_text TEXT NOT NULL,
    embedding vector(384) NOT NULL
);

-- Example HNSW index for cosine distance (<=>)
CREATE INDEX IF NOT EXISTS idx_doc_chunks_embedding_hnsw
ON doc_chunks USING hnsw (embedding vector_cosine_ops);
```

```python
# Conceptual client query example (using a Postgres driver such as psycopg)
sql_query = """
SELECT id, doc_id, chunk_text, 1 - (embedding <=> %s::vector) AS cosine_sim
FROM doc_chunks
WHERE tenant_id = %s
ORDER BY embedding <=> %s::vector
LIMIT %s;
"""

query_embedding = [0.01] * 384
params = (str(query_embedding), "tenant_42", str(query_embedding), 5)
print("Prepared SQL:", sql_query.strip())
print("Top-K limit:", params[-1])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| `pgvector` automatically does fast approximate search without an index | Without an index (like HNSW), queries may fall back to sequential scans as tables grow |
| Putting vectors in Postgres means zero resource contention with OLTP queries | Vector similarity queries and index builds use CPU and memory inside Postgres—monitor latency and resource usage |
| You can insert vectors of any dimension into a `vector(384)` column | The column dimension (`384`) must match your embedding model's output dimension |
| `pgvector` replaces good chunking and evaluation | Retrieval quality still depends on chunking, embeddings, hybrid search/reranking, and evals |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is `pgvector` and when is it a strong choice for RAG?** It is a PostgreSQL extension for storing vectors and running similarity search in SQL; it is a great fit when you already use Postgres, want fewer infrastructure components, and need SQL joins/filtering alongside vector search.
* **Q2. Which distance operator is commonly used in `pgvector` for cosine distance?** The `<=>` operator (cosine distance), with `vector_cosine_ops` on indexes like HNSW.
* **Q3. What operational risks should you watch for when using `pgvector` in production?** Memory/CPU contention with transactional Postgres traffic, index build/memory requirements as vector count grows, and query performance under filters.
* **Q4. How can you combine `pgvector` with lexical search in a RAG app?** Use Postgres full-text search (`tsvector` / `ts_rank`) alongside `pgvector` similarity search and fuse/rerank the candidate chunks.

## 9. Test your understanding
1. What database system does `pgvector` extend? *(PostgreSQL.)*
2. Why is keeping data in `pgvector` attractive for early/medium RAG apps? *(Fewer separate systems to run, plus SQL filtering/joins alongside vectors.)*
3. Does the vector column dimension need to match your embedding model? *(Yes.)*
4. Should you check query plans and `Recall@k` on real data? *(Yes.)*

**Key mental model:** `pgvector` brings vector similarity search into Postgres alongside your relational data and filters—great for simplicity and SQL integration, while still requiring index tuning and scale monitoring.
Reply next to get the next 5 detailed Markdown guides for Area 02 (RAG — Concepts 02-06 HNSW Indexes through 02-10 Reranking), or tell me which concept or area you want next.
