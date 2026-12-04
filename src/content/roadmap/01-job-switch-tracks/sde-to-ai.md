---
title: SDE to AI Engineer Roadmap
subsection: Career Roadmaps
order: 4
difficulty: Intermediate
tags: [AI engineering, LLM, RAG, agents, evaluation]
---

# SDE to AI Engineer Roadmap

**Target transition:** Experienced Software Engineer → AI Engineer  
**Advantage:** You already know APIs, system design, testing, Docker, CI/CD, and production engineering; focus on adding the **LLM, retrieval, agentic, and evaluation layer**.  
**Core focus:** LLM mechanics and prompting, RAG and retrieval quality, tool-using agents and MCP, systematic evaluations, and AI system design

## Phase 1: LLM foundations, prompting, and structured outputs

- Learn tokenization, context windows, KV cache, sampling (`temperature`, `top-p`), system/few-shot/CoT prompting, reasoning models, structured JSON outputs, prompt caching, and token cost math.
- Build a CLI/API assistant with streaming, structured outputs, and per-call token and cost tracking.

## Phase 2: Production RAG and retrieval optimization

- Master embeddings, cosine similarity, chunking strategies, vector databases/`pgvector`, HNSW indexing, metadata filtering, BM25 keyword search, hybrid search (RRF), and reranking.
- Advance to query rewriting, HyDE, contextual retrieval, parent-child chunking, document parsing, citations, and retrieval metrics (`Recall@k`, `MRR`, `nDCG`).

## Phase 3: AI agents, memory, and MCP

- Implement tool calling, the agent loop, ReAct, planning, reflection, short/long-term memory, context engineering/compaction, stop conditions, and **Model Context Protocol (MCP)** servers/clients.
- Add human-in-the-loop approvals, checkpoints, and strict security/permission boundaries before granting agents real tools.

## Phase 4: Evaluations, AI system design, and security

- Build golden datasets, error analysis, LLM-as-a-Judge, pairwise/rubric scoring, RAG metrics (`faithfulness`, `answer relevance`, `context precision`), trajectory evaluations, tracing, and CI regression gates.
- Design **AI gateways** (model routing, fallbacks, semantic/prefix caching, token budgets, TTFT vs. throughput, rate limits) and harden against prompt injection, data leakage, and unsafe tool calls.
