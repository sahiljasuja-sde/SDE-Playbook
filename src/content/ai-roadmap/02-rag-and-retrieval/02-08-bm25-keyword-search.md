---
title: "BM25 Keyword Search in RAG — From Basics to Practical Usage"
order: 208
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-08]
---

# BM25 Keyword Search in RAG — From Basics to Practical Usage

**BM25 (Best Matching 25)** is a classic lexical / keyword-ranking algorithm that scores documents based on exact term matches—rewarding **term frequency (TF)** with diminishing returns, **inverse document frequency (IDF)** so rare/specific terms matter more than common words, and **document length normalization** so long documents don't unfairly beat short ones.

In RAG, BM25 excels at matching exact names, error codes, identifiers, acronyms, and specific terms that dense semantic embeddings sometimes gloss over.

## 1. Real-world example: Finding an exact error code or config key
Suppose an engineer searches for:
`ERR_PAYMENT_IDEMPOTENCY_MISMATCH idempotency_key`

* **Dense embeddings alone** might retrieve general articles about *"payment retry failures"* or *"duplicate transaction handling"* without prioritizing the chunk that literally mentions `ERR_PAYMENT_IDEMPOTENCY_MISMATCH`.
* **BM25** looks directly for matching terms (`err_payment_idempotency_mismatch`, `idempotency_key`), giving high weight to rare, exact tokens (`IDF`) while preventing a 10,000-word doc that mentions `"key"` 30 times from outscoring a focused 120-word runbook section just because it is huge (length normalization).

## 2. Why classic keyword ranking still matters alongside embeddings
* **Exact identifiers & codes:** Error codes (`E_CONN_RESET`), model names, SKUs, function names, acronyms, and exact phrases.
* **Low overhead & interpretability:** BM25 is fast, well-understood lexical retrieval that complements semantic vectors when exact lexical hits are essential.
* **Where BM25 struggles on its own:** Synonyms or paraphrases with no shared words (e.g., searching *"forgot password"* when the doc says *"resetting account credentials"*). That's why combining BM25 with vector search (**Hybrid Search**) is so effective.

## 3. Core ideas inside BM25
1. **Term Frequency (TF) with saturation:** Seeing a relevant term once or twice helps a lot; seeing `"timeout"` 200 times helps marginally more—BM25 uses a saturating curve (`k1`) instead of unbounded linear counts.
2. **Inverse Document Frequency (IDF):** Common words appearing in almost every doc get low weight; rare, specific terms appearing in only a few docs get high weight.
3. **Document Length Normalization (`b`):** Compares a document's length against the average document length (`avgdl`) so long documents aren't automatically favored solely for being long.

## 4. Practical example: Tuning tokenization for code/identifiers
Suppose your docs include snake_case or hyphenated identifiers like `dial_reg_addr_map` or `HTTP-429`:
* If your tokenizer strips hyphens/underscores in one way and your query tokenizes in another, exact matching can miss or split differently.
* Keep tokenization consistent across indexed text and queries, and test on real queries containing exact codes/terms.

## 5. BM25 in RAG & agent applications
* **Hybrid retrieval leg:** Run BM25 alongside dense vector search (`pgvector` / search engine / vector store supporting hybrid) and merge rankings via Reciprocal Rank Fusion (RRF) or weighted fusion.
* **High-precision exact lookup:** Great for exact symbol names, IDs, or terminology-heavy domains.

## 6. Practical: Implement a clean BM25 scorer in Python
```bash
pip install numpy
```

```python
import math
import re
from collections import Counter
import numpy as np

def tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9_]+", text.lower())

class SimpleBM25:
    def __init__(self, docs: list[str], k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b
        self.docs_tokens = [tokenize(d) for d in docs]
        self.n_docs = len(docs)
        self.doc_lens = [len(t) for t in self.docs_tokens]
        self.avgdl = sum(self.doc_lens) / max(1, self.n_docs)

        self.tfs: list[Counter] = [Counter(t) for t in self.docs_tokens]
        df: Counter = Counter()
        for tf_map in self.tfs:
            for term in tf_map:
                df[term] += 1

        # Standard Robertson-Sparck Jones / BM25 IDF variant
        self.idf: dict[str, float] = {}
        for term, n_q in df.items():
            self.idf[term] = math.log((self.n_docs - n_q + 0.5) / (n_q + 0.5) + 1.0)

    def score_doc(self, query_terms: list[str], doc_idx: int) -> float:
        tf_map = self.tfs[doc_idx]
        dl = self.doc_lens[doc_idx]
        total = 0.0
        for term in query_terms:
            if term not in tf_map or term not in self.idf:
                continue
            f = tf_map[term]
            denom = f + self.k1 * (1.0 - self.b + self.b * (dl / max(1e-9, self.avgdl)))
            total += self.idf[term] * ((f * (self.k1 + 1.0)) / denom)
        return total

    def search(self, query: str, top_k: int = 2) -> list[tuple[float, int]]:
        q_terms = tokenize(query)
        scored = [(self.score_doc(q_terms, i), i) for i in range(self.n_docs)]
        scored.sort(key=lambda x: x[0], reverse=True)
        return scored[:top_k]

corpus = [
    "ERR_PAYMENT_IDEMPOTENCY_MISMATCH occurs when reusing an idempotency_key with a different body.",
    "Payment retries should use exponential backoff with random jitter to prevent thundering herds.",
    "Database connection pool sizing depends on concurrency and query duration.",
]
bm25 = SimpleBM25(corpus)
for sc, idx in bm25.search("ERR_PAYMENT_IDEMPOTENCY_MISMATCH idempotency_key", top_k=2):
    print(f"doc={idx} score={round(sc, 4)} | {corpus[idx]}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| BM25 and dense vector embeddings are competitors where you must pick only one | Combining both (Hybrid Search) often outperforms either one alone across varied queries |
| BM25 gives equal weight to every matching word in a query | Rare terms (high IDF) typically contribute more than ubiquitous words appearing in almost every doc |
| Repeating a keyword 500 times in a document multiplies BM25 score by 500 | TF saturation (`k1`) caps diminishing returns from repeated occurrences |
| BM25 handles synonyms with zero shared words effortlessly | Lexical search relies on matching terms/tokens; semantic embeddings/reranking help bridge synonyms |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is BM25 and what signals does it use to rank documents?** BM25 is a lexical ranking function using term frequency (with saturation), inverse document frequency (weighting rarer terms higher), and document length normalization relative to average document length.
* **Q2. Why is BM25 still valuable in modern RAG pipelines alongside vector search?** It reliably matches exact codes, identifiers, names, and specific keywords that semantic embeddings alone can miss or rank lower.
* **Q3. Why does BM25 normalize by document length?** Without length normalization, long documents naturally accumulate more term occurrences and can crowd out concise, highly relevant documents.
* **Q4. Where does BM25 fall short on its own?** When a query uses synonyms, paraphrases, or conceptual phrasing that doesn't share exact terms with the relevant passage.

## 9. Test your understanding
1. Which type of query does BM25 often handle especially well: exact error codes or synonym-heavy paraphrases? *(Exact error codes / specific keywords.)*
2. Why does BM25 apply diminishing returns (`k1`) to term frequency? *(So keyword stuffing or high repetition doesn't dominate scores linearly.)*
3. What happens if you use BM25 alone on a query phrased with different words than the doc? *(It may miss relevant passages that lack lexical overlap—motivating Hybrid Search.)*
4. How does document length normalization affect long vs. short docs? *(It adjusts for document length so long docs don't get an unfair boost purely from length.)*

**Key mental model:** BM25 is fast, exact-term lexical ranking with TF saturation, IDF rarity weighting, and length normalization—ideal alongside vector search in hybrid retrieval.
