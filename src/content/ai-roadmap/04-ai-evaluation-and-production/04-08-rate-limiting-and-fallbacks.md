---
title: "Rate Limiting and Fallbacks in AI Production — From Basics to Practical Usage"
order: 408
subsection: "Area 04: AI Evaluation and Production"
tags: [ai-roadmap, production, area-04, concept-08]
---

# Rate Limiting and Fallbacks in AI Production — From Basics to Practical Usage

**Rate limiting and fallbacks** protect AI applications against **traffic spikes, upstream provider `429` rate limits, timeouts, transient `5xx` errors, and runaway token/cost usage**—using token/request quotas, bounded exponential backoff with jitter, circuit breakers, and graceful fallback models/paths so users get predictable, resilient behavior instead of unhandled crashes or runaway bills.

External LLM APIs, embedding endpoints, rerankers, and tools all experience transient latency spikes and quota limits in production—resilience must be designed into the application layer.

## 1. Real-world example: Surviving a provider `429` burst without cascading failure
Suppose your RAG assistant sees a sudden morning traffic spike and your primary LLM endpoint begins returning `HTTP 429 Too Many Requests` and occasional `503` timeouts:
* **Without rate limiting & fallbacks:** Every user request hammers the overloaded endpoint repeatedly in tight loops, causing cascading timeouts, thread/worker exhaustion, and unhandled `500` errors.
* **With proper rate limiting & fallbacks:**
  1. **Per-user / per-tenant rate limiter** (by requests/min and tokens/min) smooths bursts and enforces fair quotas cleanly (`HTTP 429` with `Retry-After` when exceeded).
  2. **Bounded retry with exponential backoff + jitter** retries transient `429`/`503` errors (`1–2` quick retries with jitter—not blind infinite retries).
  3. **Graceful fallback path:** If the primary model or optional reranker stays degraded or times out, fall back cleanly to a secondary/lighter model, unranked hybrid retrieval, or a clear user-friendly retry message.

## 2. Why AI rate limiting needs both request AND token awareness
* **Requests per minute (RPM) alone isn't enough:** One request with `30,000` tokens consumes vastly more capacity and budget than one request with `300` tokens. Tracking **both request counts and token/cost budgets** per user/tenant protects capacity and spend much more accurately.
* **Separate transient errors from permanent errors:** Retry transient errors (`429`, `502`, `503`, `504`, network timeouts) with bounded backoff + jitter; **do not** blindly retry `400 Bad Request` (e.g., prompt exceeds context window) or `401/403` auth errors.

## 3. Core resilience patterns for AI services
1. **Per-tenant / per-user quotas (RPM + TPM / daily budget):** Enforce fair usage and hard spend caps so one noisy client or runaway loop cannot starve everyone else.
2. **Timeouts + bounded retries with exponential backoff & jitter:** Set explicit per-call timeouts and cap retry attempts (e.g., max `2` retries) with randomized jitter to avoid synchronized retry storms ("thundering herd").
3. **Fallback hierarchy & graceful degradation:**
   * Primary model unavailable/slow $\rightarrow$ fall back to a compatible backup model/provider (verified on your eval set!).
   * Optional reranker times out $\rightarrow$ fall back to top-`K` hybrid search results rather than failing the whole request.
   * All backends degraded $\rightarrow$ return a clear, polite degraded-service response without leaking internal stack traces.

## 4. Practical example: Why jitter matters during retries
Suppose `200` concurrent workers all hit an upstream `429` at `10:00:00` and all retry after a fixed `1.0s` delay:
* At `10:00:01`, all `200` workers hit the endpoint simultaneously again, triggering another `429` wave!
* Adding **randomized jitter** (e.g., `base_delay * 2^attempt * random(0.5, 1.5)`) spreads retry attempts out smoothly.

## 5. Rate Limiting & Fallbacks in Latency/Cost, Observability & Evals
* **Log every retry and fallback event:** Track `retry_count`, `fallback_triggered`, `fallback_reason`, and end-to-end latency in traces so silent degradation doesn't go unnoticed.
* **Test fallback behavior on evals:** Verify that your fallback model/path still respects your output schema, safety guardrails, and grounding instructions.

## 6. Practical: Token-bucket rate limiter + bounded backoff/fallback runner in Python
```python
import random
import time
from typing import Callable

class TokenBucketLimiter:
    def __init__(self, capacity: float, refill_per_sec: float):
        self.capacity = capacity
        self.refill_per_sec = refill_per_sec
        self.tokens = capacity
        self.last_refill = time.monotonic()

    def allow(self, cost: float = 1.0) -> bool:
        now = time.monotonic()
        elapsed = max(0.0, now - self.last_refill)
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_sec)
        self.last_refill = now
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False

class TransientApiError(Exception):
    pass

def call_with_retry_and_fallback(
    primary_fn: Callable[[], str],
    fallback_fn: Callable[[], str],
    max_retries: int = 2,
    base_delay_sec: float = 0.05,
) -> dict:
    attempts = 0
    while True:
        try:
            attempts += 1
            res = primary_fn()
            return {"source": "primary", "attempts": attempts, "result": res}
        except TransientApiError:
            if attempts > max_retries:
                break
            delay = base_delay_sec * (2 ** (attempts - 1)) * random.uniform(0.5, 1.5)
            time.sleep(delay)

    fb_res = fallback_fn()
    return {"source": "fallback", "attempts": attempts, "result": fb_res}

limiter = TokenBucketLimiter(capacity=5, refill_per_sec=1.0)
print("Request 1 allowed:", limiter.allow(cost=2))

state = {"calls": 0}
def flaky_primary() -> str:
    state["calls"] += 1
    raise TransientApiError("HTTP 429 rate limited")

def backup_model() -> str:
    return "Answered via backup model path."

print("Call outcome:", call_with_retry_and_fallback(flaky_primary, backup_model, max_retries=2))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Rate limiting only needs to count HTTP requests per minute | Token/cost usage varies wildly across requests—enforce both request and token/budget limits |
| Retrying every failed LLM call 10 times without backoff fixes outages | Unbounded or tight retries amplify upstream overload and blow up user latency—cap retries and use exponential backoff + jitter |
| You should retry `400 Bad Request` or context-overflow errors | Client/validation errors will fail repeatedly until input/request is fixed; retry only transient errors |
| A fallback model never needs to be tested on your eval set | Fallback models can differ in formatting, tool calling, or refusal/grounding behavior—test fallbacks on your golden dataset |

## 8. SDE2 / AI engineering interview questions
* **Q1. Why should rate limiting for LLM endpoints track both requests and tokens/cost?** Because token payload sizes vary dramatically—a small number of huge-context requests can exhaust token quotas and budgets even when request counts look modest.
* **Q2. Why do we use exponential backoff with randomized jitter on transient `429`/`5xx` errors?** Exponential backoff reduces pressure on an overloaded upstream service, and jitter prevents synchronized retry bursts ("thundering herd") from multiple workers retrying at the exact same instant.
* **Q3. How do you design graceful fallbacks in a RAG or agent pipeline?** Set clear timeouts and bounded retries, then degrade gracefully—for example, switching to a secondary model/endpoint, bypassing an optional timed-out reranker to use hybrid search results directly, or returning a safe retry-later message.
* **Q4. What telemetry should you log whenever retries or fallbacks occur?** Upstream error type/status, attempt count, backoff duration, whether fallback triggered, fallback target, and total end-to-end latency so reliability and quality impacts are visible.

## 9. Test your understanding
1. Why add randomized jitter to exponential backoff delays? *(To avoid synchronized retry spikes from many concurrent requests hitting the service at the same time.)*
2. Should you retry a `400 Bad Request` (e.g., invalid schema or context-window overflow) blindly? *(No—only retry transient errors like `429`, `503`, or temporary network timeouts.)*
3. Why enforce per-tenant token/budget limits in addition to request-rate limits? *(Because large prompts/loops can consume disproportionate tokens and cost per request.)*
4. Should you test your fallback model/path against your golden dataset? *(Yes—to verify schema compliance, safety, and grounding.)*

**Key mental model:** Production AI systems face rate limits and transient failures—protect them with request+token quotas, bounded backoff+jitter, and eval-tested graceful fallbacks.
