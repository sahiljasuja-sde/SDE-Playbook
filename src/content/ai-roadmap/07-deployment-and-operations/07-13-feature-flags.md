---
title: "Feature Flags in Deployment & Ops — From Basics to Practical Usage"
order: 713
subsection: "Area 07: Deployment and Operations"
tags: [ai-roadmap, deployment, area-07, concept-13]
---

# Feature Flags in Deployment & Ops — From Basics to Practical Usage

**Feature flags** (feature toggles) decouple **deploying code/artifacts** from **enabling or exposing features, models, prompts, retrieval/rerank steps, guardrails, or rollouts to users**—allowing you to **toggle behavior dynamically via configuration** (per environment, user/tenant, or traffic percentage) and **turn off risky or misbehaving AI features immediately without a full code redeploy or rollback**.

In AI systems, where prompts, rerankers, agent tools, new model tiers, or experimental guardrails carry real quality, latency, or cost risk, feature flags give you fast **kill switches, gradual rollouts, and targeted enablement** right inside application code.

## 1. Real-world example: Using a feature flag as a fast kill switch & gradual rollout
Suppose you add an optional `query_rewriter` or `reranker` step to your RAG pipeline:
* **Without a feature flag:** If the reranker starts timing out or adding `500ms` of latency in production, turning it off requires a code edit, build, and deployment.
* **With a feature flag (`enable_rag_reranker`):**
  1. Starts enabled for internal/beta users or a small percentage of traffic (`5%`).
  2. If `p95` latency spikes or error rates climb, an operator flips `enable_rag_reranker` to `false` immediately—bypassing the slow/failing step cleanly while keeping core RAG working.
  3. Once tuned and verified, enables it more broadly without another code deploy.

## 2. Why feature flags are especially handy in AI engineering
* **Instant kill switch for expensive or flaky AI steps:** Extra LLM calls, rerankers, agents, or new model routes can suddenly become slow, rate-limited (`429`), or costly—a flag lets you disable or fall back fast.
* **Targeted & gradual enablement:** Roll out new capabilities to internal testers, specific tenants, or small traffic slices before general availability.

## 3. Practical rules for feature flags in AI systems
1. **Clean up stale flags once rolled out or retired:** Flags left behind everywhere create complex `if/else` branches and hard-to-test state combinations—remove flags once a feature is permanent or abandoned.
2. **Define safe fallback behavior when a flag is off or evaluation fails:** Make sure the system behaves cleanly and predictably in both `true` and `false` states (and defaults safely if flag evaluation fails).
3. **Log active flags on traces & test flag combinations in CI/evals:** Record key active flags on request traces for debugging, and test critical flag states so inactive/fallback paths don't silently rot.

## 4. Practical example: Tenant-specific enablement of a beta capability
Suppose a new multi-step research workflow is ready for `tenant_beta_1` and `tenant_beta_2`, but off by default for everyone else:
* Flag evaluation checks environment + tenant/user context cleanly in one place rather than scattering ad-hoc hardcoded tenant lists across the codebase.

## 5. Feature Flags in Canary Deployments, A/B Testing & Incident Response
* **Pairs with `Canary Deployments` (`07-04`), `A/B Testing for AI` (`07-12`), and `Incident Response` (`07-10`):** Provides operational control levers during rollouts, experiments, and incidents.

## 6. Practical: Feature flag evaluator with tenant/percentage targeting & safe fallback in Python
```python
from dataclasses import dataclass
import hashlib

@dataclass(frozen=True)
class FeatureFlag:
    name: str
    enabled: bool = False
    rollout_percent: float = 0.0
    allowed_tenants: frozenset[str] = frozenset()
    default_on_eval_error: bool = False

def is_flag_enabled(flag: FeatureFlag, tenant_id: str = "", user_id: str = "") -> bool:
    try:
        if not flag.enabled:
            return False
        if tenant_id and tenant_id in flag.allowed_tenants:
            return True
        pct = max(0.0, min(100.0, flag.rollout_percent))
        if pct >= 100.0:
            return True
        if pct <= 0.0:
            return False
        key = f"{flag.name}:{tenant_id}:{user_id}".encode("utf-8")
        bucket = (int(hashlib.sha256(key).hexdigest()[:8], 16) % 10_000) / 100.0
        return bucket < pct
    except Exception:
        return flag.default_on_eval_error

rerank_flag = FeatureFlag(
    name="enable_rag_reranker",
    enabled=True,
    rollout_percent=10.0,
    allowed_tenants=frozenset({"beta_tenant_1"}),
)

print("Beta tenant:", is_flag_enabled(rerank_flag, tenant_id="beta_tenant_1", user_id="u1"))
print("Regular tenant (10% rollout):", is_flag_enabled(rerank_flag, tenant_id="acme", user_id="u2"))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Feature flags and A/B testing are the exact same thing | Feature flags control feature rollout/toggles/kill-switches; A/B testing compares experimental variants with structured metrics/analysis (though flags often power rollouts) |
| Keeping dozens of old feature flags forever has zero cost | Stale flags add code complexity, hidden branches, and testing burden—clean up obsolete flags regularly |
| A feature flag replaces proper testing, evals, and security controls | Still test changes with unit/integration/AI evals and enforce auth, permissions, and guardrails in code |
| Flag evaluation errors should crash the entire request | Define safe fallback behavior so a flag service/config hiccup doesn't take down core functionality |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do feature flags help in deploying and operating AI systems?** Feature flags decouple deployment from activation—enabling gradual rollouts, tenant/user targeting, A/B or canary gating, and fast "kill switches" to disable slow, expensive, or regressed AI features/steps (like a reranker, query rewriter, agent tool, or new model path) immediately without waiting for a full code redeploy.
* **Q2. What are the main risks of overusing or never cleaning up feature flags?** Accumulating stale flags creates combinatorial code paths, dead code, confusion over what is actually running in production, and untested branches—so teams should retire/clean up flags once rolled out or deprecated and test critical states.
* **Q3. How should you design fallback behavior when a feature flag turns a step off or flag evaluation fails?** Ensure the main workflow still succeeds cleanly when an optional enhancement flag is off (e.g., falling back from reranked retrieval to standard hybrid/vector retrieval or from a beta model/step to the baseline path), and use safe defaults if flag evaluation fails.
* **Q4. Why log active feature flags on request traces and observability events?** Knowing which flags were active for a request helps engineers diagnose why a specific user or subset of requests saw higher latency, different token costs, or different outputs during debugging or incidents.

## 9. Test your understanding
1. What is a "kill switch" use case for a feature flag in an AI system? *(Quickly disabling a newly enabled step or model—like a slow reranker or noisy agent feature—if latency, errors, or costs spike in production without waiting for a redeploy.)*
2. Why clean up old feature flags once a feature is permanent or retired? *(To avoid code bloat, too many branch combinations, confusion, and maintenance/testing overhead.)*
3. What should happen when an optional enhancement flag (like a reranker) is turned off? *(The core pipeline should still work cleanly via its baseline/fallback path.)*
4. Should you log active flag states on traces for easier debugging? *(Yes.)*

**Key mental model:** Use feature flags as clean operational toggles, gradual rollouts, and fast kill switches—with safe fallback paths, trace visibility, and regular flag cleanup.
