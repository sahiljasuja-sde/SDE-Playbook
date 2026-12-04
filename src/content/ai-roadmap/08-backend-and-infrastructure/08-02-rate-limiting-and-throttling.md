---
title: "Rate Limiting & Throttling in Backend & Infrastructure — From Basics to Practical Usage"
order: 802
subsection: "Area 08: Backend and Infrastructure"
tags: [ai-roadmap, backend, area-08, concept-02]
---

# Rate Limiting & Throttling in Backend & Infrastructure — From Basics to Practical Usage

**Rate limiting & throttling** control **how many requests, tokens, or concurrent operations a client, user, tenant, or IP can make over a time window**—rejecting excess bursts cleanly (e.g., `HTTP 429 Too Many Requests` with clear retry guidance) or **throttling/pacing** traffic so **one noisy user/tenant, runaway client, or sudden spike cannot exhaust shared compute, database/vector capacity, or upstream LLM provider quotas** and degrade service for everyone else.

Without rate limiting and throttling at your backend boundary, a single buggy script, retry storm, or heavy tenant can starve shared resources and take down healthy traffic.

## 1. Real-world example: Protecting shared API & LLM quota from a burst or runaway loop
Suppose your AI service has shared compute and an upstream LLM quota, and one client or script fires `400` requests in `10 seconds`:
* **Without rate limiting:** All `400` requests hit your backend and upstream LLM provider simultaneously—causing `429`s across *other* users, queue spikes, higher latency, and unexpected token spend.
* **With rate limiting & throttling:**
  1. Enforces per-user / per-tenant / per-endpoint limits (requests per minute and/or token budgets) at the API/gateway layer.
  2. Returns a clear `429 Too Many Requests` when a caller exceeds their allowed rate—protecting shared capacity for other users and legitimate traffic.
  3. Pairs with client-side jittered backoff (`05-08`, `05-16`) so callers back off smoothly instead of hammering the server.

## 2. Rate limiting vs. throttling—and why token-aware limits matter in AI
* **Rate limiting (hard cap / rejection):** Rejects requests above the allowed rate/quota over a window (typically `429 Too Many Requests`), protecting backend and upstream capacity immediately.
* **Throttling / pacing:** Slows down or queues/paces traffic to a sustainable rate so bursts don't overwhelm downstream systems.
* **Request rate vs. token rate:** In AI backends, a user sending `5` tiny prompts uses minimal compute, while a user sending `5` huge `25,000`-token prompts uses `125,000` tokens—so combining **request limits** with **token/spend budgets** is often much more effective than request counts alone.

## 3. Practical rules for rate limiting & throttling
1. **Key limits by authenticated user/tenant (not just spoofable headers/IPs alone):** Use verified user/tenant identity where authenticated, and keep sensible per-IP/unauthenticated limits on public entry points.
2. **Protect both your backend and upstream LLM/DB dependencies:** Set limits aligned with what your infrastructure and upstream provider quotas can safely sustain (`05-16`).
3. **Return clear `429` responses & monitor limit hits:** Make `429` responses informative and retryable, and track rate-limit hit rates so you can spot abusive clients or tune tiers/quotas intentionally.

## 4. Practical example: Retry loop without backoff hammering a rate-limited endpoint
Suppose a client gets `429` and immediately retries `10` times per second with `0` delay:
* Without backoff/jitter on the client, retries keep hitting the rate limiter and add load.
* Good APIs return `429` cleanly, and good clients back off with jitter (`05-08`).

## 5. Rate Limiting & Throttling in Provider Rate Limits, Token Budgets & Multi-Tenant Design
* **Pairs with `Provider Rate Limits` (`05-16`), `Token Budgets` (`05-05`), `Multi-Tenant Design` (`05-17`), and `Timeouts, Retries & Circuit Breakers` (`08-05`):** Protects shared capacity across users, tenants, and upstream providers.

## 6. Practical: Token-bucket rate limiter per tenant/user in Python
```python
from dataclasses import dataclass
import time

@dataclass
class TokenBucket:
    capacity: float
    refill_per_sec: float
    tokens: float
    last_refill: float

class RateLimiterStore:
    def __init__(self, capacity: float = 20.0, refill_per_sec: float = 2.0):
        self.capacity = capacity
        self.refill_per_sec = refill_per_sec
        self._buckets: dict[str, TokenBucket] = {}

    def allow_request(self, key: str, cost: float = 1.0, now: float | None = None) -> tuple[bool, float]:
        t = time.monotonic() if now is None else now
        bucket = self._buckets.get(key)
        if bucket is None:
            bucket = TokenBucket(
                capacity=self.capacity,
                refill_per_sec=self.refill_per_sec,
                tokens=self.capacity,
                last_refill=t,
            )
            self._buckets[key] = bucket

        elapsed = max(0.0, t - bucket.last_refill)
        bucket.tokens = min(bucket.capacity, bucket.tokens + elapsed * bucket.refill_per_sec)
        bucket.last_refill = t

        if bucket.tokens >= cost:
            bucket.tokens -= cost
            return True, 0.0

        deficit = cost - bucket.tokens
        retry_after_sec = deficit / bucket.refill_per_sec if bucket.refill_per_sec > 0 else 1.0
        return False, round(retry_after_sec, 3)

limiter = RateLimiterStore(capacity=3.0, refill_per_sec=1.0)
for i in range(5):
    allowed, retry_after = limiter.allow_request("tenant_a:user_1", cost=1.0, now=100.0)
    print(f"Req {i+1}: allowed={allowed}, retry_after={retry_after}s")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Rate limiting is only for external public APIs | Internal endpoints, background/ingestion triggers, and multi-tenant AI APIs also benefit from rate limits and quotas to prevent noisy neighbors or runaway loops |
| Counting only HTTP requests per minute is enough for LLM apps | Large prompts/outputs or multi-step calls vary hugely in token cost—pair request limits with token/spend budgets |
| Returning `429 Too Many Requests` means your system is broken | `429` is a healthy protective signal when demand exceeds a caller's rate/quota—provided limits are fair and well-monitored |
| Rate limiting alone prevents all abuse or prompt/tool attacks | Rate limiting controls request/resource frequency—still enforce auth, permissions, guardrails, sandboxing, and HITL gates |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why is rate limiting and throttling important in AI backend systems?** It protects shared compute, databases/vector stores, queues, and upstream LLM/embedding quotas from traffic bursts, noisy tenants, buggy clients, or runaway loops—preventing one caller from degrading latency or exhausting quota for everyone else.
* **Q2. How do request-based rate limits and token/budget limits complement each other in LLM services?** Request rate limits (e.g., RPM) cap burst frequency and connection/worker churn, while token or spend budgets (e.g., TPM or daily/per-run token caps) bound heavy compute and cost from long contexts, large outputs, or multi-step agent loops.
* **Q3. How do you key rate limiters in a multi-tenant AI application?** Typically by verified authenticated identity (such as `tenant_id` and/or `user_id` + route/tier) from trusted auth context—often combining per-user limits, per-tenant limits, and global/upstream capacity protection.
* **Q4. How should clients behave when they receive `429 Too Many Requests` from an API?** Treat `429` as rate-limited/throttled rather than a permanent failure—apply bounded retries with exponential backoff and randomized jitter (respecting `Retry-After` if provided) or queue/defer non-urgent work.

## 9. Test your understanding
1. What problem does rate limiting solve for shared backend and LLM resources? *(Prevents traffic bursts, noisy callers, or runaway loops from starving shared capacity or upstream quotas.)*
2. Why pair request rate limits with token/spend limits in AI apps? *(Because requests vary widely in token size and cost—5 long-context or multi-step requests can consume far more tokens than 5 short prompts.)*
3. What HTTP status code is standard when rejecting excess requests due to rate limits? *(`429 Too Many Requests`.)*
4. Should rate limits rely on verified caller/tenant identity when authenticated? *(Yes.)*

**Key mental model:** Rate-limit and throttle by verified caller/tenant and token/request budgets—protecting shared infrastructure and upstream quotas under bursts while guiding callers to back off cleanly.
