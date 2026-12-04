---
title: "HNSW Indexes in Vector Search & RAG — From Basics to Practical Usage"
order: 206
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-06]
---

# HNSW Indexes in Vector Search & RAG — From Basics to Practical Usage

**HNSW (Hierarchical Navigable Small World)** is a graph-based indexing algorithm for **Approximate Nearest Neighbor (ANN)** search that organizes vectors into multi-layered proximity graphs so queries can find close neighbors quickly—even across millions of vectors—without scanning every vector one by one.

Instead of comparing a query embedding against all `10,000,000` vectors in your index, HNSW navigates through hierarchical graph links to zoom in on nearby candidates in sub-linear time.

## 1. Real-world example: Searching 5 million documentation & incident chunks
Suppose your RAG system indexes `5,000,000` chunks of `768`-dimensional embeddings across runbooks, ADRs, and postmortems, serving `150` queries/sec:
* **Brute-force (exact linear scan):** Computing similarity against all `5,000,000` vectors per query takes significant compute and time at scale.
* **HNSW index:** Traverses coarse upper graph layers to jump across vector space quickly, then refines through denser lower layers to return top-`K` nearest neighbors with high recall and low latency.

## 2. Why Approximate Nearest Neighbor (ANN) instead of exact scan?
* **Speed vs. exactness:** Exact nearest-neighbor search guarantees mathematically exact top-`K` results for a given distance metric, but can become slow and expensive as dataset size and dimensionality grow.
* **High recall in practice:** A well-tuned HNSW index often achieves high recall (e.g., `0.90–0.99+` depending on parameters and data) while checking only a tiny fraction of vectors.

## 3. How HNSW works and key tuning parameters
* **Multi-layer proximity graph:** Top layers have sparser long-range connections (like express highway exits); lower layers have denser local connections (like local streets near your destination). Search starts at an entry point on the top layer, greedily moves closer to the query vector, drops down layers, and searches locally at the bottom layer.
* **Key parameters to understand:**
  * **`M` (max outgoing links per node):** Controls graph connectivity. Higher `M` can improve recall and graph robustness, at the cost of higher memory footprint and longer index build time.
  * **`efConstruction` (build-time search beam width):** Larger values explore more candidates while building the graph, producing a better graph at slower build times.
  * **`efSearch` (query-time search beam width):** Larger values inspect more candidates at query time—raising **recall** while increasing **query latency**.

## 4. Practical example: Tuning `efSearch` for recall vs. latency
Suppose you build an index with `M = 16` and `efConstruction = 100`, and test `efSearch` values of `20`, `50`, and `120` on your 50-question RAG evaluation set:
* `efSearch = 20`: Fastest query latency, lower `Recall@5`.
* `efSearch = 60`: Balanced latency and strong `Recall@5`.
* `efSearch = 150`: Highest recall among the three, slower p95 query latency.

Always measure both `Recall@k` and query latency on your actual dataset rather than guessing parameters blindly.

## 5. HNSW in RAG & agent applications
* **Fast candidate generation:** HNSW returns top candidate chunks (or memory items) rapidly so a reranker or LLM can consume the best passages within latency budgets.
* **Filtered search awareness:** When combining vector search with metadata filters (`WHERE tenant_id = ...`), test filtered query latency and recall under realistic filter selectivity.

## 6. Practical: Build & query an HNSW-style multi-layer proximity graph in Python
```bash
pip install numpy
```

```python
import numpy as np

class SimpleHnswToy:
    """Educational toy illustrating multi-layer greedy routing on normalized vectors."""

    def __init__(self, dim: int, num_layers: int = 2, seed: int = 42):
        self.rng = np.random.default_rng(seed)
        self.dim = dim
        self.num_layers = num_layers
        self.vectors: list[np.ndarray] = []
        self.texts: list[str] = []
        # layer_idx -> list of neighbor index lists per node
        self.layers: list[list[list[int]]] = [[] for _ in range(num_layers)]

    @staticmethod
    def _norm(v: np.ndarray) -> np.ndarray:
        n = np.linalg.norm(v)
        return v / n if n > 0 else v

    def add(self, vec: list[float], text: str):
        v = self._norm(np.array(vec, dtype=np.float32))
        idx = len(self.vectors)
        self.vectors.append(v)
        self.texts.append(text)

        for layer in range(self.num_layers):
            self.layers[layer].append([])

        # Connect to up to 2 prior nodes on each layer for demo purposes
        for layer in range(self.num_layers):
            if idx == 0:
                continue
            candidates = list(range(idx))
            sims = [float(np.dot(v, self.vectors[c])) for c in candidates]
            top_c = [candidates[i] for i in np.argsort(-np.array(sims))[:2]]
            for c in top_c:
                self.layers[layer][idx].append(c)
                self.layers[layer][c].append(idx)

    def search(self, query: list[float], top_k: int = 2) -> list[tuple[float, str]]:
        if not self.vectors:
            return []
        q = self._norm(np.array(query, dtype=np.float32))
        curr = 0

        # Greedy hill-climbing from top layer down to layer 0
        for layer in range(self.num_layers - 1, -1, -1):
            improved = True
            while improved:
                improved = False
                best_sim = float(np.dot(q, self.vectors[curr]))
                for nb in self.layers[layer][curr]:
                    s = float(np.dot(q, self.vectors[nb]))
                    if s > best_sim:
                        best_sim = s
                        curr = nb
                        improved = True

        # Collect local neighborhood on layer 0 + current node
        pool = set([curr] + self.layers[0][curr])
        scored = [(float(np.dot(q, self.vectors[i])), self.texts[i]) for i in pool]
        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[:top_k]

hnsw = SimpleHnswToy(dim=3, num_layers=2)
hnsw.add([0.9, 0.1, 0.0], "How to configure retry backoff")
hnsw.add([0.85, 0.2, 0.0], "Handling 429 rate limit errors")
hnsw.add([0.0, 0.95, 0.1], "Database vacuum and index bloat")

for score, txt in hnsw.search([0.88, 0.15, 0.0], top_k=2):
    print(f"score={round(score, 4)} | {txt}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| HNSW always guarantees 100% exact nearest neighbors | HNSW is an *approximate* NN index—it trades a small potential recall gap for much faster search at scale |
| Increasing `efSearch` has zero cost | Higher `efSearch` inspects more candidates, improving recall while increasing query latency |
| HNSW uses zero extra memory beyond raw vectors | Graph links across layers add memory overhead on top of vector storage |
| Any single HNSW parameter preset is optimal for every dataset | Optimal `M`, `efConstruction`, and `efSearch` depend on vector count, dimensions, recall targets, and latency budgets |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is HNSW and how does it speed up vector search over large datasets?** Hierarchical Navigable Small World builds a multi-layer proximity graph so search navigates coarse upper layers to reach the right neighborhood quickly and refines on lower layers, avoiding full linear scans over all vectors.
* **Q2. How does `efSearch` affect recall and latency?** Raising `efSearch` expands the search candidate list at query time, generally increasing recall while increasing query latency and CPU work.
* **Q3. Why is HNSW an *approximate* nearest-neighbor algorithm rather than exact?** Because greedy graph traversal stops within a bounded candidate search budget and may occasionally miss a true nearest neighbor in exchange for vastly faster search times at scale.
* **Q4. What trade-offs do you balance when choosing HNSW parameters (`M`, `efConstruction`, `efSearch`)?** You balance **recall** (retrieval quality), **latency** (query speed), **build time**, and **memory usage** against your workload's SLAs.

## 9. Test your understanding
1. Does HNSW scan every vector in the index on every query? *(No—it traverses a proximity graph to find close neighbors fast.)*
2. Increasing `efSearch` generally tends to increase which metric at the cost of higher latency? *(Recall.)*
3. Does a higher-connectivity graph (`M`) require more or less memory for graph edges? *(More memory for links/edges.)*
4. Should you benchmark recall and latency on your own data? *(Yes.)*

**Key mental model:** HNSW uses a multi-layer proximity graph for fast approximate nearest-neighbor search—tune `M`, `efConstruction`, and `efSearch` by measuring recall vs. latency and memory on your workload.
