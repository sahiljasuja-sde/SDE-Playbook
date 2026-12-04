---
title: "Provider Rate Limits in AI System Design — From Basics to Practical Usage"
order: 516
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-16]
---

# Provider Rate Limits in AI System Design — From Basics to Practical Usage

**Provider rate limits** are usage caps enforced by external LLM, embedding, or reranker APIs—typically measured in **Requests Per Minute (RPM)**, **Tokens Per Minute (TPM)** (often split into input vs. output tokens), or **daily/account quotas**—that return `HTTP 429 Too Many Requests` when exceeded, requiring system-level **throttling/queuing, bounded retries with backoff + jitter, load spreading, and fallback/degradation paths** so traffic bursts don't fail unpredictably.

Even when your application is healthy, exceeding upstream RPM or TPM limits under concurrent traffic or large prompts will throttle calls unless you design for rate limits proactively.

## 1. Real-world example: Hitting a TPM ceiling during a traffic or context spike
Suppose your API tier allows `120,000` input tokens/minute (`TPM`) and `600` requests/minute (`RPM`):
* Normal traffic uses `~40,000` TPM and `120` RPM—well within limits.
* Suddenly a burst of multi-document RAG queries arrives with `12,000` input tokens each (`15` concurrent requests = `180,000` tokens in under a minute):
  * Request count (`15` RPM) looks tiny, **but token rate (`180,000` TPM) exceeds the `120,000` TPM cap**, triggering `429` rate-limit responses!

Handling provider rate limits cleanly means pacing/queuing bursts, applying bounded exponential backoff with jitter on `429`s, trimming unnecessary prompt tokens, and failing over or degrading gracefully when primary quota is saturated.

## 2. Why provider rate limits require architectural handling—not just retries
* **Tight retry loops make rate limits worse:** If `50` workers all get `429` and retry immediately in a tight loop, they keep slamming the rate limiter and starve progress.
* **Both RPM and TPM matter:** Large contexts or verbose generations can hit TPM caps long before RPM caps—and multi-step agents multiply calls and tokens per user request.

## 3. Practical patterns for handling provider rate limits
1. **Client/gateway pacing & token-aware limiting:** Track outgoing request and token rates, enforce per-user/per-tenant quotas so one user doesn't eat shared provider quota, and queue/pace non-urgent work where appropriate.
2. **Bounded exponential backoff + jitter on `429`:** Retry transient `429` responses a small bounded number of times (`1–2` retries) with exponential backoff and randomized jitter (`05-08`), respecting `Retry-After` guidance when provided.
3. **Reduce token pressure & route/fallback:** Cut unnecessary prompt/context bloat (`05-05`, `05-20`), spread load across eligible endpoints/models where validated (`05-01`, `05-02`), and monitor `429` rates in observability (`04-06`).

## 4. Practical example: Multi-step agent hitting TPM limits mid-run
Suppose an agent runs `5` steps in a task, each sending `6,000` tokens (`30,000` tokens per task) across `10` concurrent tasks (`300,000` tokens):
* Without per-run token budgets, step caps, and rate-limit pacing, concurrent agent loops can rapidly exhaust shared provider TPM quotas and stall tasks.

## 5. Provider Rate Limits in Rate Limiting & Fallbacks, Token Budgets & Async Pipelines
* **Pairs with `Rate Limiting and Fallbacks` (`04-08`), `Token Budgets` (`05-05`), and `Async Job Pipelines` (`05-15`):** Combines quota protection, jittered retries, fallback routing, and async queue pacing.

## 6. Practical: TPM/RPM pacing & `429` backoff helper in Python
```python
import random
import time
from dataclasses import dataclass, field

@dataclass
class SlidingWindowRateLimiter:
    max_requests_per_window: int
    max_tokens_per_window: int
    window_seconds: float = 60.0
    # list of (timestamp, tokens_used)
    events: list[tuple[float, int]] = field(default_factory=list)

    def _prune(self, now: float) -> None:
        cutoff = now - self.window_seconds
        self.events = [(ts, tok) for ts, tok in self.events if ts > cutoff]

    def can_acquire(self, tokens_needed: int, now: float | None = None) -> bool:
        t = time.monotonic() if now is None else now
        self._prune(t)
        req_count = len(self.events)
        tok_sum = sum(tok for _, tok in self.events)
        return (req_count + 1 <= self.max_requests_per_window) and (tok_sum + tokens_needed <= self.max_tokens_per_window)

    def acquire_or_wait(self, tokens_needed: int, max_wait_sec: float = 2.0) -> bool:
        deadline = time.monotonic() + max_wait_sec
        while time.monotonic() <= deadline:
            now = time.monotonic()
            if self.can_acquire(tokens_needed, now):
                self.events.append((now, tokens_needed))
                return True
            time.sleep(0.02)
        return False

def compute_429_backoff(attempt: int, base_sec: float = 0.2, cap_sec: float = 5.0) -> float:
    exp_delay = min(cap_sec, base_sec * (2 ** max(0, attempt - 1)))
    return exp_delay * random.uniform(0.5, 1.5)

limiter = SlidingWindowRateLimiter(max_requests_per_window=10, max_tokens_per_window=5000, window_seconds=60.0)
print("Acquire 3000 tokens:", limiter.acquire_or_wait(3000, max_wait_sec=0.1))
print("Acquire 3000 more tokens (exceeds 5000 cap):", limiter.acquire_or_wait(3000, max_wait_sec=0.05))
print("Sample retry backoff (attempt 2):", round(compute_429_backoff(2), 4), "sec")
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Rate limits only measure requests per minute (RPM) | Many LLM providers enforce **both** RPM and TPM (tokens per minute)—large prompts/loops can hit TPM even at low RPM |
| Retrying `429` immediately with zero delay or jitter is ideal | Immediate synchronized retries worsen contention—use bounded retries with exponential backoff and jitter |
| One single user or runaway agent loop can't starve shared quota without per-tenant limits | Enforce per-user/per-tenant quotas and token budgets so one caller doesn't exhaust shared capacity |
| `429` handling means you never need fallback or async queueing | Combine pacing/backoff with fallbacks, token budgets, and async queues for heavy/non-interactive bursts |

## 8. SDE2 / AI engineering interview questions
* **Q1. What are provider rate limits in LLM APIs, and why do both RPM and TPM matter?** Provider rate limits cap request frequency (RPM) and token throughput (TPM, often split by input/output) over time windows; both matter because high concurrency of short prompts can hit RPM while a few long-context prompts or multi-step agent loops can hit TPM and return `429` errors.
* **Q2. How should an AI backend respond when an upstream provider returns `429`?** Classify `429` as a transient rate-limit condition, apply bounded retries (e.g., 1–2 attempts) with exponential backoff and randomized jitter (honoring `Retry-After` when appropriate), and fall back to a backup model/path or return a clean retryable error when retries/budgets are exhausted.
* **Q3. How do per-tenant quotas and async queues help prevent upstream `429`s?** Per-user/per-tenant rate limits and token budgets prevent a single client from monopolizing shared upstream quota, while async queues buffer and pace non-urgent/background workloads instead of bursting all at once.
* **Q4. How do you monitor rate-limit pressure in production?** Track `429` error counts/rates, retry attempts, backoff/queue wait time, and token/request utilization against quota limits, alerting when `429`s or quota utilization climb.

## 9. Test your understanding
1. Why can a system hit a `429` rate limit even when request count (RPM) is low? *(Because token throughput—TPM—can be exceeded by large contexts, long outputs, or multi-step loops.)*
2. Why use jittered exponential backoff instead of tight immediate retries on `429`? *(To back off gracefully and avoid synchronized retry storms.)*
3. How do per-tenant quotas protect shared upstream provider capacity? *(By preventing one noisy tenant/user from consuming all available RPM/TPM or budget.)*
4. Should you monitor `429` rates and retry counts in observability? *(Yes.)*

**Key mental model:** Provider rate limits cap both requests and tokens—protect shared capacity with per-tenant quotas, token budgets, queue pacing, jittered backoff, and fallbacks.
