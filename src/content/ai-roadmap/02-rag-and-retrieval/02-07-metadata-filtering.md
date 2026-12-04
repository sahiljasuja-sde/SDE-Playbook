---
title: "Metadata Filtering in RAG — From Basics to Practical Usage"
order: 207
subsection: "Area 02: Retrieval-Augmented Generation"
tags: [ai-roadmap, rag, area-02, concept-07]
---

# Metadata Filtering in RAG — From Basics to Practical Usage

**Metadata filtering** narrows search results using structured attributes attached to each document or chunk—such as `date`, `user_id`, `tenant_id`, `doc_type`, `team`, or `access_role`—alongside or ahead of semantic similarity matching.

Instead of searching across every document in the entire organization for every query, metadata filters scope retrieval to the right slice of data.

## 1. Real-world example: Filtering docs by product version, team & access scope
Suppose an internal engineering assistant searches across `2,000,000` chunks, and a developer asks:
`How do I configure authentication middleware in v3 of our API gateway?`

Each chunk carries metadata such as:
* `api_version = "v3"` (vs. deprecated `v1` and `v2` docs)
* `doc_type = "guide"` (vs. old changelogs)
* `allowed_groups = ["eng-platform", "sre"]`

Filtering on `api_version = "v3"` prevents stale `v1`/`v2` instructions from polluting the answer, while access-group filters ensure users only retrieve documents they are authorized to see.

## 2. Why metadata filtering is critical in real RAG systems
* **Prevents stale or cross-domain noise:** Without filtering, an old runbook or an unrelated product's doc can score high semantically and mislead the LLM.
* **Enforces security & multi-tenancy:** Filtering by `tenant_id`, `owner_id`, or permission tags helps keep one user/organization's private chunks out of another user's retrieval results.
* **Improves precision & efficiency:** Narrowing the candidate pool focuses retrieval on relevant items and can cut wasted prompt tokens.

## 3. Common filtering patterns & trade-offs
* **Pre-filtering vs. post-filtering:**
  * **Pre-filtering** restricts candidates to those matching metadata criteria before/during vector search—avoiding wasting top-`K` slots on filtered-out items.
  * **Post-filtering** takes top-`K` vector matches first and drops non-matching items afterward—which can return fewer than `K` results or miss good matches if a filter removes most top hits.
* **Filter selectivity & index coverage:** Very selective filters (matching a tiny slice of rows) vs. broad filters behave differently on query plans; test latency and recall with realistic filter combinations.

## 4. Practical example: Avoiding outdated policy answers
Suppose your company updated its expense reimbursement limit from `₹2,000` to `₹3,500` in `2026-06`:
* Tagging chunks with `effective_from` / `status = "active"` (and marking old policy chunks `status = "superseded"`) lets retrieval favor active policies instead of surfacing obsolete rules.

## 5. Metadata filtering in RAG & agent applications
* **Hybrid search + metadata:** Apply metadata filters consistently across both dense vector search and BM25/keyword search so both legs operate on the permitted, relevant document slice.
* **Access control foundation:** Metadata filtering is a core building block of RAG access control—paired with strong auth and permission checks on the backend.

## 6. Practical: Filter chunks by metadata before similarity ranking in Python
```bash
pip install numpy
```

```python
import numpy as np

CHUNKS = [
    {
        "id": "doc_v3_auth",
        "vec": [0.85, 0.25, 0.10],
        "meta": {"version": "v3", "team": "gateway", "year": 2026},
        "text": "API Gateway v3 uses OAuth2 JWT validation at the edge.",
    },
    {
        "id": "doc_v1_auth",
        "vec": [0.87, 0.22, 0.12],
        "meta": {"version": "v1", "team": "gateway", "year": 2022},
        "text": "Legacy API Gateway v1 used static shared API keys.",
    },
    {
        "id": "doc_billing",
        "vec": [0.10, 0.90, 0.20],
        "meta": {"version": "v3", "team": "billing", "year": 2026},
        "text": "Invoice generation runs nightly at 01:00 UTC.",
    },
]

def filtered_vector_search(query_vec: list[float], filters: dict, top_k: int = 3):
    q = np.array(query_vec, dtype=np.float32)
    q = q / np.linalg.norm(q)

    hits = []
    for item in CHUNKS:
        meta = item["meta"]
        if "version" in filters and meta.get("version") != filters["version"]:
            continue
        if "team" in filters and meta.get("team") != filters["team"]:
            continue
        if "min_year" in filters and meta.get("year", 0) < filters["min_year"]:
            continue

        v = np.array(item["vec"], dtype=np.float32)
        v = v / np.linalg.norm(v)
        score = float(np.dot(q, v))
        hits.append((score, item["id"], item["text"]))

    hits.sort(key=lambda x: x[0], reverse=True)
    return hits[:top_k]

results = filtered_vector_search([0.86, 0.24, 0.11], {"version": "v3", "min_year": 2025})
for score, cid, txt in results:
    print(f"id={cid} score={round(score, 4)} | {txt}")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Metadata filtering is only useful for dates | Any structured attribute—user/tenant ID, permissions, category, version, source—can be useful |
| Post-filtering always returns `top_k` valid results | If a filter removes many of the top vector matches, post-filtering can leave fewer than `K` results |
| Storing metadata without populating it accurately at ingestion works | Garbage or missing metadata breaks filters; validate metadata fields during ingestion |
| Metadata filters replace good semantic or keyword relevance | Filters narrow the scope; ranking still determines which matching chunks are most relevant |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is metadata filtering in RAG and why is it needed?** It narrows candidate chunks using structured attributes (like date, category, tenant, or permissions) so retrieval focuses on relevant, permitted documents rather than searching everything blindly.
* **Q2. What is the difference between pre-filtering and post-filtering in vector search?** Pre-filtering applies metadata constraints before/during similarity search so only eligible candidates compete; post-filtering filters after retrieving top vector matches, which can reduce result counts or miss eligible items outside the initial top-`K`.
* **Q3. How do metadata filters help with multi-tenant or permission-aware RAG?** Chunks can store tenant/group/owner tags so queries only retrieve documents within the caller's allowed scope.
* **Q4. What happens if ingestion fails to attach expected metadata tags to new documents?** Queries filtering on those tags will miss newly ingested documents—so enforce metadata schema validation at ingestion time.

## 9. Test your understanding
1. Name three useful metadata fields for RAG chunks. *(Examples: `date`, `user_id` / `tenant_id`, `doc_type` or `version`.)*
2. Why can naive post-filtering return fewer than `top_k` items? *(Because filtering happens after top-`K` similarity selection, discarding non-matching items.)*
3. Does metadata filtering replace text/vector relevance inside the filtered set? *(No—you still rank matching chunks by relevance.)*
4. Where should metadata schema checks happen? *(During document ingestion/indexing as well as query time.)*

**Key mental model:** Metadata filtering scopes retrieval to the right slice of data by structured attributes—choose filtering strategies thoughtfully and validate metadata at ingestion.
