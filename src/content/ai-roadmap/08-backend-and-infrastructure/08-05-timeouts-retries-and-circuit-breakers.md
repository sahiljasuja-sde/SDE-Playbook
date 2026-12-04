---
title: "Timeouts, Retries & Circuit Breakers in Backend & Infrastructure — From Basics to Practical Usage"
order: 805
subsection: "Area 08: Backend and Infrastructure"
tags: [ai-roadmap, backend, area-08, concept-05]
---

# Timeouts, Retries & Circuit Breakers in Backend & Infrastructure — From Basics to Practical Usage

**Timeouts, retries, and circuit breakers** are three core resilience patterns for calling external or downstream services (such as LLM/embedding APIs, rerankers, vector/relational databases, or tools):
* **Timeouts** cap **how long a call may wait** so slow or hung dependencies don't block threads/streams/queues indefinitely.
* **Retries** (with **bounded attempts, exponential backoff, and jitter**) recover cleanly from **transient failures** (like brief network blips, `503`s, or rate limits) without hammering a struggling dependency.
* **Circuit breakers** **temporarily stop sending traffic to a repeatedly failing or unhealthy dependency** (moving `closed` $\rightarrow$ `open` $\rightarrow$ `half-open` probe) so your system **fails fast**, preserves resources/headroom, and gives the downstream service time to recover instead of piling on failing calls.

In AI systems—where LLM calls, retrieval queries, and external tools can stall, rate-limit, or fail intermittently—combining all three prevents cascading outages and runaway tail latency.

## 1. Real-world example: Preventing a slow/failing model or tool from cascading
Suppose your primary LLM endpoint or retrieval service starts timing out (`15s+`) and returning `503` errors across `60%` of calls:
* **Without timeouts, retries & circuit breakers:** Requests hang waiting for slow responses, threads/coroutines pile up, immediate retries multiply load on the failing endpoint, and the whole backend slows to a crawl or times out.
* **With timeouts, retries & circuit breakers:**
  1. **Timeout:** Every call has a strict timeout so a hung call fails/aborts within a bounded window rather than waiting forever.
  2. **Bounded retry with backoff + jitter:** Only retry transient errors a small number of times (e.g., `1–2` retries) with exponential backoff and random jitter (`05-08`)—never retrying non-retryable `400` bad inputs or retrying endlessly.
  3. **Circuit breaker:** After repeated failures cross a threshold, **opens** the circuit for a cooldown period so calls fail fast or route to a fallback/degraded response immediately instead of waiting on doomed calls—then tests recovery in a **half-open** state.

## 2. How the three patterns work together—and why order matters
* **Timeouts bound each attempt:** If each attempt has a `4s` timeout and you allow up to `2` retries with short backoff, worst-case retry latency stays bounded rather than open-ended.
* **Retries sit inside/below circuit breaking carefully:** Retrying *every* failed call when a downstream service is clearly down wastes time and adds load—a circuit breaker stops sending doomed calls once failure rates trip the breaker.

## 3. Practical rules for timeouts, retries & circuit breakers
1. **Set explicit timeouts on every network/DB/model/tool call:** Never leave client timeouts unset (`infinite wait`)—align timeouts with request budgets and streaming needs.
2. **Keep retries bounded, jittered, and selective:** Only retry transient errors (`429`, `502`, `503`, `504`, transient network timeouts)—never retry `400`/`401`/`403` client/auth errors blindly or duplicate non-idempotent side effects without idempotency.
3. **Use circuit breakers + fallbacks to fail fast:** Open on sustained failures, probe cautiously in `half-open`, and pair with fallback models/paths or clear error responses.

## 4. Practical example: Retry storm against an already-overloaded dependency
Suppose a downstream dependency is already struggling at `90%` capacity, and every caller retries `5` times immediately:
* Those extra retry requests add `5x` load onto a struggling service—making recovery harder.
* Bounded attempts, backoff + jitter, and circuit breaking relieve pressure so the dependency can recover.

## 5. Timeouts, Retries & Circuit Breakers in Latency/Throughput, Rate Limits & Incident Response
* **Pairs with `Throughput vs. Latency` (`05-08`), `Provider Rate Limits` (`05-16`), `Rate Limiting and Throttling` (`08-02`), and `Incident Response` (`07-10`):** Foundational reliability building blocks for resilient AI backends.

## 6. Practical: Circuit breaker state machine (`closed` / `open` / `half-open`) in Python
```python
from dataclasses import dataclass
import time

@dataclass
class CircuitBreaker:
    failure_threshold: int = 3
    recovery_timeout_sec: float = 10.0
    state: str = "closed"  # "closed" | "open" | "half_open"
    consecutive_failures: int = 0
    opened_at: float = 0.0

    def allow_request(self, now: float | None = None) -> bool:
        t = time.monotonic() if now is None else now
        if self.state == "closed":
            return True
        if self.state == "open":
            if (t - self.opened_at) >= self.recovery_timeout_sec:
                self.state = "half_open"
                return True
            return False
        # half_open: allow a probe request
        return True

    def record_success(self) -> None:
        self.consecutive_failures = 0
        self.state = "closed"

    def record_failure(self, now: float | None = None) -> None:
        t = time.monotonic() if now is None else now
        self.consecutive_failures += 1
        if self.state == "half_open" or self.consecutive_failures >= self.failure_threshold:
            self.state = "open"
            self.opened_at = t

cb = CircuitBreaker(failure_threshold=2, recovery_timeout_sec=5.0)
for i in range(2):
    if cb.allow_request(now=10.0):
        cb.record_failure(now=10.0)
print("After 2 failures -> state:", cb.state, "| allow at t=11s:", cb.allow_request(now=11.0))
print("Allow after cooldown at t=16s:", cb.allow_request(now=16.0), "| state:", cb.state)
cb.record_success()
print("After probe success -> state:", cb.state)
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Retrying every failed request with zero delay and 10 attempts is always resilient | Unbounded or immediate retries can create retry storms, increase tail latency, and duplicate side effects—keep retries bounded, selective, and jittered |
| A timeout and a circuit breaker do the exact same thing | **Timeouts** cap how long a single call waits; **circuit breakers** temporarily stop calling a repeatedly failing dependency so the system fails fast and lets it recover |
| It is safe to retry non-idempotent side-effecting actions blindly | Only retry safely when transient and idempotent (or protected by idempotency keys/checks)—never blindly duplicate payments, emails, or mutations |
| Circuit breakers stay permanently broken once opened | After a recovery timeout, a circuit breaker transitions to `half-open` to test whether the dependency has recovered before closing again |

## 8. SDE2 / AI engineering interview questions
* **Q1. How do timeouts, retries, and circuit breakers work together to protect an AI backend from downstream failures?** Timeouts bound how long any single call waits so hung requests don't tie up resources indefinitely; bounded retries with exponential backoff and jitter smooth over brief transient errors (`429`/`503`/network blips) without causing retry storms; and circuit breakers stop sending traffic to a repeatedly failing dependency (`open`) so the backend fails fast, falls back cleanly, and probes recovery (`half-open`) rather than piling load onto a broken service.
* **Q2. Which errors should *not* be retried automatically?** Non-retryable client or auth/permission errors (such as invalid request schema `400`, unauthorized `401`, forbidden `403`, or intentionally blocked/policy-rejected requests) and non-idempotent side effects lacking idempotency guarantees.
* **Q3. How do circuit breakers transition between `closed`, `open`, and `half-open` states?** Normally `closed` (requests pass through while failures are tracked); once consecutive/rate failures hit the threshold, it trips to `open` (rejecting/failing fast for a recovery cooldown window); after the cooldown elapses, it enters `half-open` to allow trial/probe requests—returning to `closed` if probes succeed or back to `open` if they fail.
* **Q4. How do timeouts interact with streaming LLM responses?** Streaming needs sensible connection/read/chunk timeouts and stream-level handling so a stalled stream doesn't hang forever while normal longer streams with active tokens aren't killed prematurely by an overly short idle/total cap.

## 9. Test your understanding
1. What is the purpose of a **timeout** on an external/downstream call? *(To bound how long a call can wait so slow or hung dependencies don't block resources indefinitely.)*
2. Why add **backoff and jitter** to bounded retries instead of retrying immediately in a tight loop? *(To avoid overwhelming a struggling or rate-limited dependency and prevent synchronized retry storms.)*
3. What does a **circuit breaker** do when a downstream dependency keeps failing? *(It opens to fail fast and stop piling load onto the failing service, then probes recovery in `half-open` state after a cooldown.)*
4. Should you blindly retry non-idempotent side-effecting tool calls? *(No.)*

**Key mental model:** Bound wait times with timeouts, smooth transient blips with bounded jittered retries, and fail fast on sustained failures with circuit breakers and fallbacks.
Reply next for the next 5 guides of Area 08 (08-06 through 08-10), or tell me which concept or area you want next.
