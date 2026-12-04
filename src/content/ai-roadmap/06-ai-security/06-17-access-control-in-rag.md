---
title: "Access Control in RAG in AI Security — From Basics to Practical Usage"
order: 617
subsection: "Area 06: AI Security"
tags: [ai-roadmap, security, area-06, concept-17]
---

# Access Control in RAG in AI Security — From Basics to Practical Usage

**Access control in RAG** enforces **who is allowed to retrieve, read, or be influenced by which documents, chunks, or data sources at query time**—matching each chunk's **tenant ID, owner/visibility scope, and ACL/role/group permissions** against the **server-authenticated caller's identity and permissions** so a user never sees or gets answers grounded in restricted or cross-tenant documents.

Even if a retriever finds a chunk with high semantic/keyword similarity to a user's question, **similarity is not permission**—returning or summarizing an unauthorized chunk is a direct data-leakage bug.

## 1. Real-world example: Enforcing tenant + role/ACL filters on vector & keyword search
Suppose a company's search index stores documents across two tenants (`acme` and `globex`) and multiple permission groups (`public`, `engineering`, `hr_confidential`, `exec_only`):
* User `bob` (`tenant_id = "acme"`, `groups = ["engineering"]`) asks:
  `What is our policy on severance and executive bonuses?`
* **Broken RAG access control:** Runs an unfiltered vector/BM25 query across the whole index, retrieves a chunk from `hr_confidential` or `globex`, and passes it to the LLM—leaking unauthorized information in the answer or citations.
* **Proper RAG access control:**
  1. Derives `bob`'s verified `tenant_id` and `groups` from server-side authentication (never from the prompt or LLM).
  2. Applies **mandatory `tenant_id` and ACL/group filter predicates** inside the retrieval query (or before context assembly/citations)—and ensures any downstream post-processing (like reranking or caching) also respects those same permissions.

## 2. Why "pre-filtering / query-time enforcement" beats "filtering after LLM generation"
* **Stops unauthorized context from entering the prompt:** If unauthorized chunks never enter the prompt, the model cannot quote, summarize, or leak them in its response or citations.
* **Avoids wasted compute & subtle leaks:** Filtering inside the retrieval/storage layer prevents unauthorized records from influencing reranking, summaries, or cached answers.

## 3. Practical rules for access control in RAG
1. **Attach access metadata at ingestion & enforce it at retrieval time:** Store `tenant_id` and ACL/visibility metadata (`acl_groups`, `owner_id`, `is_public`) on every chunk/document, and enforce them in every search query (vector, keyword/BM25, and hybrid).
2. **Never trust client/LLM-provided identity or ACLs:** Always get the caller's verified identity, tenant, and allowed groups/roles from trusted backend auth context.
3. **Include tenant & ACL scope in cache keys and test permission boundaries:** Never share a cached RAG answer across tenants or permission groups without matching access scope, and write explicit unauthorized-access tests in your eval suite.

## 4. Practical example: Cached answer leaking across permission tiers
Suppose an admin (`acl: ["hr_confidential"]`) asks a question and gets an answer stored in a response cache keyed only on `question_hash`:
* Next, a standard employee (`acl: ["engineering"]`) asks the exact same question and gets the cached answer containing confidential HR details!
* Scoping cache keys by `tenant_id` + permission/ACL fingerprint prevents unauthorized reuse.

## 5. Access Control in RAG in Multi-Tenant Design, Data Leakage & Hybrid Search
* **Pairs with `Multi-Tenant Design` (`05-17`), `Data Leakage` (`06-08`), `PII Redaction` (`06-07`), and `Hybrid Search` (`02-06`):** Enforces security directly across vector, lexical, and cached retrieval paths.

## 6. Practical: ACL-enforced retrieval filter helper in Python
```python
from dataclasses import dataclass

@dataclass(frozen=True)
class AuthenticatedUser:
    user_id: str
    tenant_id: str
    roles_or_groups: frozenset[str]

@dataclass(frozen=True)
class DocumentChunk:
    chunk_id: str
    tenant_id: str
    visibility: str  # "public" | "restricted"
    allowed_groups: frozenset[str]
    text: str

def retrieve_authorized_chunks(
    user: AuthenticatedUser,
    candidate_chunks: list[DocumentChunk],
    top_k: int = 5,
) -> list[DocumentChunk]:
    permitted: list[DocumentChunk] = []
    for chunk in candidate_chunks:
        if chunk.tenant_id != user.tenant_id:
            continue
        if chunk.visibility == "public":
            permitted.append(chunk)
        elif chunk.allowed_groups.intersection(user.roles_or_groups):
            permitted.append(chunk)
        if len(permitted) >= top_k:
            break
    return permitted

chunks = [
    DocumentChunk("c1", "acme", "public", frozenset(), "Standard PTO policy for full-time staff."),
    DocumentChunk("c2", "acme", "restricted", frozenset({"hr_confidential"}), "Severance matrix for restructuring."),
    DocumentChunk("c3", "acme", "restricted", frozenset({"engineering"}), "Production deploy checklist."),
    DocumentChunk("c4", "other_tenant", "public", frozenset(), "Other tenant public doc."),
]

eng_user = AuthenticatedUser("u_10", "acme", frozenset({"engineering"}))
print("Allowed for eng_user:", [c.chunk_id for c in retrieve_authorized_chunks(eng_user, chunks)])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| High vector similarity means the user is allowed to see that chunk | Semantic similarity measures relevance, not permission—always enforce tenant and ACL filters |
| Telling the LLM "Only answer using docs the user is allowed to see" is sufficient access control | Enforce tenant and ACL permissions in backend retrieval/data queries—never rely on LLM self-restraint alone |
| Access control only matters for multi-tenant SaaS apps | Internal enterprise apps also have role/group/department/document-level restrictions that must be enforced |
| Caching RAG answers doesn't need permission scoping | Always scope RAG caches by tenant and permission/ACL context so restricted answers never leak to unauthorized callers |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do you enforce access control in a RAG system so users cannot retrieve unauthorized or cross-tenant documents?** Authenticate the caller on the server to get their verified `tenant_id` and permission/ACL groups; attach tenant and ACL metadata to chunks at ingestion; enforce matching filter predicates in retrieval queries (across vector, keyword, and hybrid search); scope any caches by tenant/permissions; and test unauthorized access in evals.
* **Q2. Why is enforcing access control at retrieval time better than filtering only after generation?** Enforcing access control at retrieval/storage time prevents unauthorized chunks from entering the LLM context window, influencing answers or citations, or leaking through summaries/rerankers/caches.
* **Q3. What happens if a document's permissions change after it was indexed?** If permissions change dynamically, either enforce live ACL/permission checks or re-sync/update permission metadata promptly so stale access isn't granted—and verify how permission changes are handled during design reviews.
* **Q4. How do you test RAG access control before and after deployment?** Run automated test suites with multiple users, roles, and tenants querying restricted and cross-tenant topics to verify `0` unauthorized chunks/answers are returned while authorized users still get expected results.

## 9. Test your understanding
1. Why isn't top-`k` semantic similarity enough on its own for RAG security? *(Because a semantically similar chunk may belong to another tenant or a restricted ACL group the caller cannot access.)*
2. Where should `tenant_id` and ACL checks come from? *(From verified server-side authentication context—enforced in retrieval/data queries, never trusted from user/LLM inputs.)*
3. Why must RAG response/retrieval caches also account for permissions/tenant? *(To prevent a cached response from a privileged or different-tenant user from being served to an unauthorized user.)*
4. Should unauthorized-access tests be part of your eval suite? *(Yes.)*

**Key mental model:** Similarity never grants permission—enforce verified `tenant_id` and ACL filters in retrieval/data queries and caches so unauthorized chunks never enter context or answers.
