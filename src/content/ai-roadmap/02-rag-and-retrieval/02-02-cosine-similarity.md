---
title: "Cosine Similarity in Vector Search & RAG — From Basics to Practical Usage"
order: 202
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-02]
---

# Cosine Similarity in Vector Search & RAG — From Basics to Practical Usage

**Cosine similarity** measures the cosine of the angle between two non-zero vectors in vector space—returning a value between `-1` and `1` (or `0` to `1` for non-negative embeddings), where `1` means pointing in the exact same direction, `0` means orthogonal (unrelated), and `-1` means pointing in opposite directions.

In RAG and semantic search, it is one of the standard ways to compare a query embedding against stored document/chunk embeddings.

## 1. Real-world example: Matching a user question to help-center articles
Suppose a user asks:
`How do I reset two-factor authentication if I lost my phone?`

You compare the query vector $\mathbf{q}$ against three candidate article vectors:
* **Article A (`2FA recovery codes & lost device reset`):** Angle is small $\rightarrow \cos(\theta) \approx 0.86$ (high semantic match).
* **Article B (`Changing account notification email`):** Moderate angle $\rightarrow \cos(\theta) \approx 0.34$ (weak match).
* **Article C (`Annual enterprise invoice billing cycle`):** Nearly perpendicular $\rightarrow \cos(\theta) \approx 0.05$ (unrelated).

Ranking candidates by descending similarity surfaces Article A at the top.

## 2. Why cosine similarity rather than raw dot product or Euclidean distance?
For two vectors $\mathbf{a}$ and $\mathbf{b}$:

$$\text{cosine\_similarity}(\mathbf{a}, \mathbf{b}) = \frac{\mathbf{a} \cdot \mathbf{b}}{\Vert{}\mathbf{a}\Vert{}_2 \, \Vert{}\mathbf{b}\Vert{}_2}$$

* **Magnitude invariance:** Vector length (norm) can vary depending on model/normalization; cosine similarity focuses on **direction** (orientation in embedding space) rather than raw magnitude.
* **Fast dot product when normalized:** If vectors are pre-normalized to unit length ($\Vert{}\mathbf{a}\Vert{}_2 = 1$ and $\Vert{}\mathbf{b}\Vert{}_2 = 1$), cosine similarity simplifies directly to the **dot product** $\mathbf{a} \cdot \mathbf{b}$, saving division and norm calculations during search.

## 3. Cosine similarity vs. Euclidean distance (`L2`) and Dot Product
* **Cosine similarity:** Measures angle (`1` = same direction, `0` = orthogonal, `-1` = opposite).
* **Euclidean (`L2`) distance:** Measures straight-line distance $\sqrt{\sum (a_i - b_i)^2}$ (`0` = identical, larger = farther apart); when vectors are unit-normalized, ranking by `L2` distance and cosine similarity gives the same relative ordering.
* **Inner / Dot product:** $\sum a_i b_i$; equals cosine similarity on unit-norm vectors, or includes magnitude scaling if vectors are unnormalized.

## 4. Practical example: Setting a similarity threshold carefully
Suppose a developer sets a hard rule: *"Only pass chunks with cosine similarity `> 0.75` to the LLM."*
* Depending on the embedding model, typical relevant matches for a domain might score around `0.55–0.85` rather than `0.95+`.
* A naive threshold picked by guessing can either **drop good chunks** (hurting recall) or **let weak chunks through** (adding noise). Always tune thresholds or top-`K` cutoffs empirically on your eval set.

## 5. Cosine similarity in RAG & agent applications
* **Top-K retrieval + reranking:** Cosine similarity is fast for initial vector candidate retrieval across large indexes, while a **reranker** (such as a cross-encoder) often scores top candidates more accurately before building the final prompt.
* **Deduplication:** Comparing candidate chunks or memory items can spot near-duplicate passages so you don't waste context window tokens on redundant text.

## 6. Practical: Compute cosine similarity & normalized dot product in NumPy
```bash
pip install numpy
```

```python
import numpy as np

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    denom = np.linalg.norm(a) * np.linalg.norm(b)
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)

query = np.array([0.8, 0.2, 0.0], dtype=np.float32)
doc_match = np.array([0.75, 0.25, 0.05], dtype=np.float32)
doc_other = np.array([0.0, 0.0, 0.9], dtype=np.float32)

print("Cosine (match): ", round(cosine_similarity(query, doc_match), 4))
print("Cosine (other): ", round(cosine_similarity(query, doc_other), 4))

# Unit-normalized vectors -> dot product matches cosine similarity
q_norm = query / np.linalg.norm(query)
m_norm = doc_match / np.linalg.norm(doc_match)
print("Normalized dot product:", round(float(np.dot(q_norm, m_norm)), 4))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Cosine similarity of `0.65` always means a "65% accurate answer" | It is a geometric similarity score in embedding space, not a percentage probability of correctness |
| Higher cosine similarity guarantees the chunk answers the question | A chunk can share topic vocabulary without actually containing the specific answer |
| Cosine similarity and dot product are always identical | They match on unit-length normalized vectors, but differ when vector magnitudes vary |
| A universal cutoff like `0.8` works across every embedding model | Score distributions vary by embedding model and domain; calibrate using evals |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is cosine similarity and what range of values can it take?** It measures the cosine of the angle between two vectors, ranging from `-1` (opposite direction) through `0` (orthogonal) to `1` (same direction).
* **Q2. Why do vector databases often normalize embeddings and use inner/dot product?** When vectors have unit norm (`length = 1`), dot product equals cosine similarity while avoiding per-query norm divisions, speeding up similarity scoring.
* **Q3. Why shouldn't you pick a hard similarity threshold without testing on evals?** Score scales differ across embedding models and tasks; an arbitrary threshold can discard useful chunks or admit irrelevant ones.
* **Q4. Where does cosine similarity fit inside a multi-stage RAG pipeline?** It is commonly used in first-stage vector retrieval to quickly find candidate chunks, followed by reranking and prompt assembly.

## 9. Test your understanding
1. What cosine similarity value indicates two vectors point in the exact same direction? *(`1.0`.)*
2. If two non-zero vectors are orthogonal (`90°` apart), what is their cosine similarity? *(`0.0`.)*
3. When vectors are normalized to unit length, how does dot product relate to cosine similarity? *(They are equal.)*
4. Does a high cosine similarity guarantee zero hallucinations? *(No—retrieval similarity does not replace grounded generation, citations, or evals.)*

**Key mental model:** Cosine similarity measures directional alignment between vectors—fast with normalized embeddings for candidate retrieval, and best calibrated with real eval data.
