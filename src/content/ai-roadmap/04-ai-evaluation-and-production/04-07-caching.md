---
title: "Caching in AI Production — From Basics to Practical Usage"
order: 407
subsection: "Area 04: AI Evaluation and Production"
tags: [ai-roadmap, production, area-04, concept-07]
---

# Caching in AI Production — From Basics to Practical Usage

**Caching** stores and reuses previously computed results—such as **repeated exact responses**, **shared prompt prefixes (prompt caching)**, **embeddings for unchanged text**, or **deterministic tool/retrieval lookups**—so repeated or overlapping work avoids redundant model inference, latency, and token cost.

In AI pipelines, caching operates at multiple layers, each with distinct hit-rate, freshness, and correctness trade-offs.

## 1. Real-world example: Caching shared system/document prefixes & embeddings
Suppose an internal developer assistant answers `4,000` queries/day against a fixed `6,000`-token system instruction + tool schema + core handbook prefix:
* **Without caching:** Every single request re-processes those same `6,000` prefix tokens from scratch—paying full input token processing and latency `4,000` times/day.
* **With multi-layer caching:**
  1. **Prompt / Prefix Caching (where supported by your model/provider):** Reuses computation for identical leading prompt prefixes across requests—lowering time-to-first-token and input processing cost.
  2. **Embedding Cache:** Caches `text_hash -> embedding_vector` during ingestion and repeated queries so unchanged chunks/queries aren't re-embedded redundantly.
  3. **Exact / Scoped Response & Tool Cache:** Caches deterministic read-only lookups (e.g., `get_plan_entitlements(plan="growth")` with a short TTL) so identical repeated calls return immediately.

## 2. Common caching layers in RAG & AI agents
1. **Exact Response Cache:** Keyed by `(normalized_prompt, prompt_version, model, params, user_or_tenant_scope)`—fast and deterministic for identical repeated requests.
2. **Semantic Cache (approximate similarity match):** Matches incoming queries that are *very close* in embedding space to a previously answered query—**use with extreme caution**, because slight wording differences (`"cancel my account"` vs. `"pause my account"`, or different dates/IDs/permissions) can return the **wrong** cached answer if similarity thresholds are too loose.
3. **Prompt / KV Prefix Cache:** Reuses shared static prompt prefixes (system instructions, tool definitions, large reference documents) when kept consistently at the **start** of the prompt.
4. **Embedding & Retrieval/Tool Result Cache:** Avoids recomputing embeddings for identical text or re-querying slow static endpoints within a TTL.

## 3. Critical safety, freshness & multi-tenancy rules for caching
* **Tenant & permission isolation:** Always include `tenant_id` / `user_id` / `permission_scope` in cache keys whenever responses or retrieved chunks depend on access rights—never serve Tenant A's cached answer to Tenant B!
* **Cache invalidation & TTLs:** Include `prompt_version`, `model`, and `corpus/index_version` in cache keys (or use bounded TTLs) so updating documentation or prompts doesn't serve stale answers indefinitely.
* **Keep prompt prefixes stable for prefix caching:** Place static instructions/documents *first* and dynamic user query/timestamps *last* so leading prompt prefixes stay identical across calls.

## 4. Practical example: Breaking prompt prefix caching with a dynamic timestamp at line 1
Suppose line 1 of your system prompt is `Current time: 2026-12-03T19:28:11Z` followed by `8,000` tokens of static instructions and reference docs:
* Because the very first line changes every second, the leading prefix never matches across requests—defeating prefix caching!
* Moving dynamic per-request variables (timestamp, user query) **after** the static prefix keeps the leading `8,000` tokens identical across requests.

## 5. Caching in Evals, Latency/Cost & Security
* **Measure hit rate, latency savings & staleness/wrong-hit rate:** Track cache hit rate, `p50`/`p95` latency reduction, cost savings, and verify zero cross-tenant leakage or stale/false-positive semantic hits.

## 6. Practical: Scoped, version-aware response & embedding cache in Python
```python
import hashlib
import json
import time

class VersionedScopedCache:
    def __init__(self, ttl_seconds: int = 300):
        self.ttl_seconds = ttl_seconds
        self._store: dict[str, tuple[float, object]] = {}

    @staticmethod
    def make_key(
        tenant_id: str,
        prompt_version: str,
        model_name: str,
        index_version: str,
        normalized_query: str,
    ) -> str:
        payload = json.dumps(
            {
                "tenant_id": tenant_id,
                "prompt_version": prompt_version,
                "model_name": model_name,
                "index_version": index_version,
                "query": normalized_query.strip().lower(),
            },
            sort_keys=True,
        )
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()

    def get(self, key: str):
        entry = self._store.get(key)
        if not entry:
            return None
        expires_at, value = entry
        if time.time() > expires_at:
            del self._store[key]
            return None
        return value

    def set(self, key: str, value: object) -> None:
        self._store[key] = (time.time() + self.ttl_seconds, value)

cache = VersionedScopedCache(ttl_seconds=60)
k1 = cache.make_key("tenant_acme", "v1.2", "model-a", "idx_2026_12_03", "What is the webhook retry limit?")
cache.set(k1, {"answer": "Webhooks retry up to 5 times.", "citations": ["C1"]})

# Same tenant + versions -> cache hit
print("Same tenant hit:", cache.get(k1))

# Different tenant -> distinct key -> no cross-tenant leak
k2 = cache.make_key("tenant_other", "v1.2", "model-a", "idx_2026_12_03", "What is the webhook retry limit?")
print("Other tenant hit:", cache.get(k2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Caching only means caching final chat responses | You can cache embeddings, deterministic tool lookups, retrieval results, prompt prefixes, and exact responses |
| Semantic caching with a loose threshold is always safe | Slight phrasing differences (`"enable"` vs. `"disable"`, different IDs/dates) can trigger false cache hits and wrong answers |
| Cache keys only need the user's question text | Include tenant/permission scope, `prompt_version`, `model`, and `index_version` (plus TTLs) to avoid stale or unauthorized hits |
| Putting dynamic timestamps at the very start of a prompt doesn't affect prefix caching | Changing leading tokens invalidates prefix matches; put static prefixes first and dynamic text later |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are the main caching layers in a production RAG or agent system?** Exact response caching, prompt/prefix caching (for repeated leading prompt prefixes), embedding caching (for unchanged chunks/queries), deterministic tool/retrieval caching, and (carefully bounded) semantic caching.
* **Q2. What security and correctness risks must you guard against when caching AI responses?** Cross-tenant/cross-user data leakage (if permission/tenant scope isn't part of the cache key), stale answers after document or prompt updates, and false-positive matches in semantic caches when two queries differ in a critical detail.
* **Q3. How should you structure prompts to maximize prompt/prefix cache hits?** Place stable instructions, tool definitions, and shared reference context at the *beginning* of the prompt, and append dynamic user queries or per-request variables at the *end*.
* **Q4. How do you invalidate cached RAG answers when underlying documents or prompts change?** Include `index_version` / document version and `prompt_version` in the cache key (or purge affected keys on update) and configure appropriate TTLs.

## 9. Test your understanding
1. Why must `tenant_id` or user permission scope be part of a RAG response cache key? *(To prevent serving one user's or tenant's private/scoped answer to another.)*
2. Why is semantic caching riskier than exact-key caching? *(Two semantically similar queries can differ in a crucial detail like `"cancel"` vs. `"renew"` or a specific ID/date, causing a wrong answer.)*
3. Where should static system instructions and shared documents sit relative to dynamic user input for prefix caching? *(At the start/prefix of the prompt, before dynamic per-request content.)*
4. Name two things besides final LLM answers that are worth caching in a RAG pipeline. *(Text embeddings and deterministic read-only tool/lookup results.)*

**Key mental model:** Cache at the right layer (prefixes, embeddings, deterministic lookups, exact scoped responses)—always include version and permission scope in keys so speed never compromises correctness or privacy.
