---
title: "Semantic Caching in AI System Design — From Basics to Practical Usage"
order: 503
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-03]
---

# Semantic Caching in AI System Design — From Basics to Practical Usage

**Semantic caching** stores responses for past queries along with their **vector embeddings** and returns a cached response for a new incoming query when its **embedding similarity exceeds a chosen threshold** (within matching scope/metadata)—aiming to reuse answers across paraphrased questions that mean the same thing without requiring byte-for-byte identical text.

While exact caching only hits on identical normalized keys, semantic caching attempts to hit on near-equivalent phrasing—at the cost of potential **false-positive matches** if thresholds are too loose or critical details differ.

## 1. Real-world example: Paraphrased FAQ/policy questions
Suppose a user asks:
* **Cached query:** `"How do I reset my two-factor authentication?"` $\rightarrow$ Stored answer + embedding.
* **New query:** `"Steps to re-enroll 2FA on my account?"`

Their embeddings are close in semantic space. If similarity passes the threshold (and matches `tenant_id`, `prompt_version`, `index_version`, and any required metadata filters), a semantic cache can return the saved answer quickly—saving an LLM call and reducing latency.

## 2. Why semantic caching is tricky—and where false positives hurt
* **Near-misses with opposite or different meaning:** In embeddings, two sentences can have high similarity while differing in a crucial word or constraint:
  * `"How do I **enable** webhook retries?"` vs. `"How do I **disable** webhook retries?"`
  * `"Refund policy for **annual** plans in **2026**"` vs. `"Refund policy for **monthly** plans in **2025**"`
* **Threshold & scope trade-offs:**
  * Too low a threshold $\rightarrow$ higher hit rate, but **wrong/stale cached answers** served to users (`false positives`).
  * Too high a threshold $\rightarrow$ safer precision, but low hit rate and extra embedding compute on every lookup.

## 3. Guardrails if you use semantic caching
1. **Strict scope & version keys first:** Always filter/scope by `tenant_id` / access permissions, `prompt_version`, `model_name`, and `index_version` (plus TTL) *before* checking similarity—never let a semantic cache cross tenant or stale-corpus boundaries!
2. **Use a high similarity threshold & test on near-miss pairs:** Build an evaluation set specifically containing **paraphrases that SHOULD hit** and **tricky near-misses that MUST NOT hit** (negations, different IDs/versions/dates/filters).
3. **Avoid semantic caching for dynamic/user-specific/mutating state:** Don't serve cached answers for live account balances, real-time order/incident status, or non-idempotent actions.

## 4. Practical example: Negation / parameter trap in semantic caching
Suppose Query 1 is `"Can I delete a workspace permanently?"` (`"Yes, workspace owners can permanently delete a workspace..."`) and Query 2 is `"Can I **recover** a workspace after deleting it?"`:
* High topical overlap (`"workspace"`, `"delete"`) can fool a loose similarity threshold into returning `"Yes..."` as if recovery were possible.
* Testing near-miss pairs and keeping thresholds conservative helps catch such traps.

## 5. Semantic Caching in AI System Design, Caching & Cost Optimization
* **Compare against simpler alternatives first:** Exact caching + prompt/prefix caching + embedding caching are deterministic and carry zero semantic false-positive risk—benchmark semantic caching carefully against them on precision, hit rate, latency, and cost.

## 6. Practical: Scoped semantic cache prototype with similarity threshold in Python
```bash
pip install numpy
```

```python
import time
import numpy as np

def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)

class ScopedSemanticCache:
    def __init__(self, similarity_threshold: float = 0.92, ttl_seconds: int = 300):
        self.similarity_threshold = similarity_threshold
        self.ttl_seconds = ttl_seconds
        # list of dicts with scope, vec, answer, expires_at
        self._entries: list[dict] = []

    def put(
        self,
        tenant_id: str,
        index_version: str,
        prompt_version: str,
        query_vec: np.ndarray,
        answer: str,
    ) -> None:
        self._entries.append(
            {
                "tenant_id": tenant_id,
                "index_version": index_version,
                "prompt_version": prompt_version,
                "vec": np.asarray(query_vec, dtype=np.float32),
                "answer": answer,
                "expires_at": time.time() + self.ttl_seconds,
            }
        )

    def lookup(
        self,
        tenant_id: str,
        index_version: str,
        prompt_version: str,
        query_vec: np.ndarray,
    ) -> tuple[bool, float, str | None]:
        now = time.time()
        q = np.asarray(query_vec, dtype=np.float32)
        best_sim = -1.0
        best_ans = None

        for item in self._entries:
            if now > item["expires_at"]:
                continue
            if (
                item["tenant_id"] != tenant_id
                or item["index_version"] != index_version
                or item["prompt_version"] != prompt_version
            ):
                continue
            sim = cosine_sim(q, item["vec"])
            if sim > best_sim:
                best_sim = sim
                best_ans = item["answer"]

        if best_ans is not None and best_sim >= self.similarity_threshold:
            return True, round(best_sim, 4), best_ans
        return False, round(max(0.0, best_sim), 4), None

scache = ScopedSemanticCache(similarity_threshold=0.92)
v_cached = np.array([0.90, 0.12, 0.05], dtype=np.float32)
scache.put("t1", "idx_v1", "p_v1", v_cached, "Use the authenticator app settings to reset 2FA.")

v_paraphrase = np.array([0.89, 0.13, 0.05], dtype=np.float32)
v_different = np.array([0.10, 0.92, 0.20], dtype=np.float32)

print("Paraphrase hit:", scache.lookup("t1", "idx_v1", "p_v1", v_paraphrase))
print("Different query hit:", scache.lookup("t1", "idx_v1", "p_v1", v_different))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| High vector similarity always means two questions have the same answer | Negations, different IDs, dates, versions, or constraints can have high topical similarity yet need completely different answers |
| Semantic cache doesn't need tenant/permission or version scoping | Always scope by tenant/permissions, `index_version`, `prompt_version`, `model`, and TTL |
| Semantic caching adds zero lookup cost | Computing a query embedding and searching cached vectors adds lookup latency and embedding cost |
| Lowering the similarity threshold is an easy way to get better cost savings | Lowering the threshold raises false-positive wrong answers—measure precision and false-hit rates carefully |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is semantic caching and how does it differ from exact-key caching?** Exact caching returns a cached result only when normalized lookup keys match identically, whereas semantic caching compares vector embeddings of queries and returns a cached response when similarity meets a threshold—aiming to catch paraphrases while risking false-positive matches on near-misses.
* **Q2. Why can semantic caching return wrong answers on similar-looking queries?** Embedding similarity reflects broad semantic/topical closeness and can miss critical distinctions like negations (`enable` vs. `disable`), specific IDs/versions/dates, or different preconditions—leading to false cache hits if the threshold is too permissive.
* **Q3. What metadata/scope constraints must be enforced alongside semantic cache similarity?** Tenant/user/access permissions, corpus/index version, prompt version, model version, and TTL expiration—so cached answers never cross permission boundaries or serve outdated data.
* **Q4. How do you evaluate and tune a semantic cache before production rollout?** Test on both true paraphrases and tricky near-miss pairs across candidate thresholds, measuring hit rate, false-positive/error rate, latency savings, and net cost savings (including embedding lookup cost).

## 9. Test your understanding
1. What is the main risk of setting a semantic cache similarity threshold too low? *(False-positive cache hits where a similar-sounding query gets a wrong or mismatched cached answer.)*
2. Should semantic cache lookups respect `tenant_id`, `index_version`, and `prompt_version`? *(Yes—strictly.)*
3. Why might `"How do I enable X?"` and `"How do I disable X?"` be risky for a loose semantic cache? *(They share key words/topic space while asking for opposite actions.)*
4. Should you use semantic caching for live/user-specific real-time state? *(No—live/dynamic data should not be served as stale cached answers.)*

**Key mental model:** Semantic caching trades exactness for paraphrase reuse—guard it strictly with tenant/version scoping, conservative thresholds tested on near-misses, and freshness controls.
