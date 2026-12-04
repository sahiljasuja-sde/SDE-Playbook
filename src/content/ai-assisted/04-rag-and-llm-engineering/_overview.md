---
title: RAG and LLM Engineering
subsection: AI Engineering
order: 4
difficulty: Advanced
tags: [RAG, evaluation, guardrails, LLM]
---

# RAG and LLM Engineering

Production LLM systems need data contracts, retrieval measurement, grounded generation, privacy controls, fallback behavior, and adversarial evaluation. A prompt is one component, not the architecture.

## Concept map

The system begins with approved, authorized sources and an ingestion pipeline that records ownership, versions, and deletion state. Retrieval converts a user request into candidate evidence using lexical search, embeddings, filters, and reranking. Context assembly selects bounded evidence and preserves source identifiers. Generation turns that evidence into a response with citations, structured fields, or an explicit insufficiency result. Evaluation measures retrieval and answer behavior; guardrails enforce policy; observability exposes latency, cost, quality, and failures.

## Priorities

1. Define the task, source authority, tenants, privacy boundary, freshness, latency, and cost before indexing.
2. Build a labelled retrieval benchmark before tuning chunk size or reranking.
3. Verify authorization, source deletion, citation provenance, and secret handling.
4. Validate schema and factual grounding deterministically where possible.
5. Add bounded retries, provider fallback, abstention, and operator-visible audit traces.

## Pitfalls

- Optimizing fluency while retrieval recall or tenant isolation is unknown.
- Sending private documents to an unapproved embedding or model provider.
- Using an embedding index as authorization or assuming ranking equals relevance.
- Relying on a model judge without human calibration or disaggregated failure review.
- Testing only answerable queries, leaving refusal and missing-source behavior unverified.
- Logging raw prompts or retrieved passages that contain credentials or personal data.

## Outcomes

- Define retrieval, chunking, reranking, citation, and freshness requirements.
- Build a repeatable offline evaluation set.
- Add guardrails that fail safely and remain measurable.
- Explain limitations of judge-based and model-generated metrics.

## Self-check criteria

You are ready to advance when you can answer five questions with evidence: What documents may the service retrieve for this principal? How is recall measured at a fixed retrieval budget? Which claims must cite a source or trigger abstention? What happens after provider timeout, malformed output, or source deletion? How are model, prompt, retrieval, privacy, and cost regressions detected?
