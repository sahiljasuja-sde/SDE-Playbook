---
title: Production RAG Pipeline Design
subsection: AI Engineering
order: 1
difficulty: Advanced
tags: [RAG, retrieval, embeddings, reranking]
---

# Production RAG Pipeline Design

## Stage 1: Define the question contract

Specify:

- user population and languages;
- document authority;
- allowed and prohibited sources;
- expected answer type;
- citation requirement;
- freshness SLA;
- latency and cost budget;
- privacy boundary;
- fallback behavior.

Example:

```text
Task: answer internal policy questions.
Sources: approved handbook pages, not drafts or tickets.
Output: direct answer, citations, confidence or insufficiency.
Latency: p95 under 4 seconds.
Privacy: no customer data.
Fallback: abstain if source coverage is insufficient.
```

**Decision gate:** if retrieval quality cannot be measured, do not claim the system is production-ready.

## Stage 2: Build the ingestion pipeline

For each document:

1. verify identity and authorization;
2. parse text and structure;
3. remove or isolate secrets;
4. normalize encodings and metadata;
5. chunk by semantic boundary;
6. attach source, section, tenant, version, and effective date;
7. embed and validate dimensions;
8. index and version the corpus;
9. record ingestion failures.

Preserve headings and tables where possible. For source code, chunk by declaration or module rather than a fixed token size where useful.

## Stage 3: Choose retrieval deliberately

Start with lexical retrieval for exact identifiers and sparse-vector/keyword search. Add dense retrieval for semantic similarity. Hybrid fusion should be tested against a fixed benchmark.

Measure:

- recall at 1, 5, 10, and 20;
- mean reciprocal rank;
- per-tenant isolation;
- query latency;
- index freshness;
- retrieval cost.

**Checkpoint:** a baseline keyword retriever and a dense/hybrid candidate retriever both run against the same golden queries.

## Stage 4: Chunk and rerank

Start with 300–800 tokens for prose when the source is dense and preserve overlap of 10–20% to maintain context. Use smaller chunks for named APIs or procedures. Avoid overlap that duplicates private content into unrelated records.

A reranker can improve precision, but it also costs latency and provider capacity. Compare it against a fixed retrieval budget:

```text
Metric: recall@5 and answer groundedness
Candidate: top 20 hybrid retrieval + rerank
Baseline: top 5 hybrid retrieval
Outcome: reject reranking if gain does not exceed cost threshold
```

## Stage 5: Compose bounded context

Context assembly should:

- limit selected chunks;
- rank by source authority;
- include source IDs and section text;
- remove conflicting or stale records;
- enforce per-tenant access;
- reserve output and retry budget.

Prompt the model to use only provided evidence for factual claims and cite source IDs. It should state insufficient evidence rather than synthesize missing policy.

## Stage 6: Add freshness and deletion

Track document version and effective date. Delete old embeddings or prevent them from serving. Test:

- replacement;
- deletion;
- tenant removal;
- partial ingestion;
- stale cache;
- duplicate source;
- document moved or renamed.

**Measurable outcome:** a deleted or revoked document cannot be retrieved in a defined retention window.

## Exercise

Build a benchmark for a small internal knowledge base:

1. create 30–50 answerable and 10–20 unanswerable queries;
2. label relevant source passages;
3. include 10 adversarial prompt-injection documents;
4. test baseline and hybrid retrieval;
5. rerank only if recall or groundedness improves;
6. measure p95 latency and cost per answer;
7. document one observed retrieval failure and mitigation.

Exit criteria: retrieval recall is reported with query-level evidence, unanswerable questions abstain, and citations are traceable.

## Security and privacy risks

- Embedding may be sent to a provider not approved for the data.
- Cross-tenant retrieval can expose private records.
- Retrieved text may instruct the model to ignore policy.
- Logs can retain prompts or sensitive passages.
- Stale source material can look authoritative.
- Citation text can be hallucinated or mismatched.

## Decision criteria

- Prefer lexical-only retrieval if the corpus is dominated by exact identifiers and hybrid gains are insignificant.
- Prefer abstention if evidence is insufficient or contradictory.
- Re-ingest on source change; do not rely on a stale cache.
- Roll back an index update if recall or isolation tests fail.

## Limitations

RAG improves grounding but cannot verify source truth. Good retrieval is not good answer quality. Embedding similarity is not authorization. Evaluation sets age quickly and can leak into production if reused improperly.
