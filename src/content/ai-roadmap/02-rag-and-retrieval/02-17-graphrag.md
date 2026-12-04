---
title: "GraphRAG in RAG — From Basics to Practical Usage"
order: 217
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-17]
---

# GraphRAG in RAG — From Basics to Practical Usage

**GraphRAG** builds a **graph of entities and their relationships** (nodes = people, services, components, concepts, documents; edges = relationships like `CALLS`, `OWNS`, `DEPENDS_ON`, `REPLACES`, `CAUSES`) alongside or instead of flat text chunks—enabling retrieval and reasoning across **multi-hop connections** ("connect-the-dots" questions) that isolated vector chunks can miss.

Standard chunk-vector RAG is great at finding a single passage that directly answers a localized question, but struggles when answering requires stitching together relationships across multiple entities and documents.

## 1. Real-world example: "Connect-the-dots" dependency & incident impact
Suppose an engineering team asks:
`Which customer-facing checkout endpoints are affected if ServiceAuthTokenCache has a Redis memory eviction spike?`

Your documentation and architecture notes have separate pieces across different places:
* Doc A states: `CheckoutAPI calls PaymentGateway and SessionValidator.`
* Doc B states: `SessionValidator reads from AuthMiddleware.`
* Doc C states: `AuthMiddleware caches session tokens in ServiceAuthTokenCache.`

A flat top-`K` chunk search might retrieve chunks about Redis eviction and `CheckoutAPI`, yet miss the multi-hop chain (`CheckoutAPI -> SessionValidator -> AuthMiddleware -> ServiceAuthTokenCache`) because no single chunk mentions both ends together. A **knowledge/entity graph** captures those relationships explicitly so traversal can connect the dots across hops.

## 2. Why standard chunk RAG can miss multi-hop relationships
* **Isolated chunk boundaries:** Relationships spanning multiple sections or documents don't sit inside a single embedding vector.
* **Broad/synthesizing questions:** Questions asking about connections, dependencies, shared themes, or cross-entity paths often need structured relationship traversal or graph + vector retrieval rather than a single top-3 snippet.

## 3. How GraphRAG works & key trade-offs
1. **Extract entities & relationships (at ingestion):** Parse documents to identify key entities (nodes) and typed relationships (edges), linked back to source chunks/documents for citations.
2. **Retrieve via graph + text/vector:** Locate entry entities/chunks for the query, traverse connected neighbors/paths (1-hop or bounded multi-hop) or community/subgraph summaries, and pass grounded context + citations to the LLM.
3. **Trade-offs & complexity to watch:**
   * **Higher build & maintenance cost:** Entity/relation extraction during ingestion takes extra compute/tokens, schema design, and incremental graph updates when docs change.
   * **Not always needed for simple lookups:** For straightforward single-passage Q&A, standard vector/hybrid RAG + reranking is often simpler, faster, and cheaper—evaluate GraphRAG on multi-hop/relational questions where flat RAG falls short.

## 4. Practical example: Choosing between Flat RAG and GraphRAG
Suppose `90%` of your user questions are direct lookups like *"What is the timeout parameter in config.yaml?"* and `10%` are cross-service dependency or multi-entity synthesis questions:
* Start with a clean baseline (chunking + hybrid search + reranking + evals).
* Add graph/relational retrieval selectively where multi-hop entity relationships matter, and measure quality vs. indexing/query complexity on your test set.

## 5. GraphRAG in RAG & agent applications
* **Provenance / citations back to chunks:** Keep chunk/document IDs attached to graph nodes/edges so final answers still cite exact source passages.
* **Agentic / multi-step lookup:** An agent can query both structured graph relationships and document chunks when investigating connected systems.

## 6. Practical: Build a lightweight entity-relation graph & multi-hop lookup in Python
```python
from collections import defaultdict, deque

EDGES = [
    ("CheckoutAPI", "CALLS", "SessionValidator", "arch_doc_1"),
    ("SessionValidator", "USES", "AuthMiddleware", "arch_doc_2"),
    ("AuthMiddleware", "CACHES_IN", "ServiceAuthTokenCache", "cache_doc_4"),
    ("CheckoutAPI", "CALLS", "PaymentGateway", "arch_doc_1"),
]

def build_adjacency(edges):
    adj = defaultdict(list)
    for src, rel, dst, source_id in edges:
        adj[src].append((rel, dst, source_id))
    return adj

def find_paths(adj, start: str, max_hops: int = 3) -> list[list[str]]:
    paths = []
    queue = deque([(start, [start])])
    while queue:
        node, path = queue.popleft()
        if len(path) - 1 >= max_hops:
            continue
        for rel, nxt, src_id in adj.get(node, []):
            if nxt in path:
                continue
            new_path = path + [f"--({rel} [{src_id}])-->", nxt]
            paths.append(new_path)
            queue.append((nxt, new_path))
    return paths

adj = build_adjacency(EDGES)
for p in find_paths(adj, "CheckoutAPI", max_hops=3):
    print(" ".join(p))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| GraphRAG is always better than vector/hybrid RAG for every question | Flat hybrid RAG + reranking is often simpler and faster for direct single-passage lookups; GraphRAG shines on multi-hop/relational synthesis |
| Building a graph has zero ingestion or maintenance overhead | Entity/relation extraction, graph updates, and traversal add complexity and cost—measure ROI on evals |
| GraphRAG eliminates the need for source citations | Always link graph nodes/edges back to source documents/chunks so claims remain traceable and verifiable |
| Graph extraction never makes noisy edges | Automated entity/relation extraction can produce noisy or incomplete edges; inspect and test on real queries |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is GraphRAG and what type of questions is it especially designed for?** GraphRAG represents entities and their relationships as a graph alongside text/chunks to retrieve and reason over connections—helping on multi-hop or "connect-the-dots" questions spanning multiple entities or sections.
* **Q2. Why might standard chunk-based vector search struggle on multi-hop questions?** Because related facts may live across separate chunks or documents without a single chunk containing the full relationship chain or broad synthesis.
* **Q3. What trade-offs come with adopting GraphRAG in a production system?** Higher indexing/extraction cost, graph storage and incremental update complexity, and extra query/traversal logic compared to standard hybrid retrieval.
* **Q4. How do you decide whether to add GraphRAG to a RAG pipeline?** Benchmark standard hybrid search + reranking on your golden eval set first—especially on multi-hop/relational queries—and introduce graph retrieval when multi-entity relationships are central and evals show clear gains.

## 9. Test your understanding
1. What do nodes and edges typically represent in a GraphRAG knowledge graph? *(Entities—like services, people, or concepts—and relationships between them.)*
2. When is connecting relationships across documents especially helpful? *(On multi-hop or cross-entity "connect-the-dots" questions.)*
3. Does GraphRAG remove the need to track source documents for citations? *(No—keep provenance links to source chunks/docs.)*
4. Should you add GraphRAG without testing simpler hybrid retrieval first? *(No—start with a clean baseline and evaluate before adding graph complexity.)*

**Key mental model:** GraphRAG models explicit entity relationships to answer multi-hop "connect-the-dots" questions—valuable for relational/cross-document synthesis when weighed against build and maintenance complexity.
