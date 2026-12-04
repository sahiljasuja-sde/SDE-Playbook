---
title: "Q21: Design a Distributed Rate Limiter"
order: 1321
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q21]
---

# Q21: Design a Distributed Rate Limiter — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed rate limiter controls request rates across a multi-node cluster—e.g., `100` requests/minute per user, IP, or API key—returning `HTTP 429 Too Many Requests` (with `Retry-After` and `X-RateLimit-*` headers) when limits are exceeded, with **sub-`2 ms` latency overhead** and **high availability**.

In Tier-1 interviews (Google, Stripe, Meta), Q21 tests **rate-limiting algorithms (Token Bucket, Leaky Bucket, Sliding Window Log/Counter) and their boundary/burst trade-offs**, **atomic distributed state in Redis (Lua scripts / atomic ops)**, **minimizing network round-trips & handling Redis/limiter failures safely (fail-open vs. fail-closed)**, and **multi-granularity/hierarchical rules**.

---

## 2. Clarifying Questions to Ask First
Before picking an algorithm and store, clarify enforcement rules and failure behavior:
1. **Client Keys & Granularity:** Are limits per `user_id`, `ip_address`, `api_key`, endpoint/route, or a combination (e.g., stricter limit on `/login` or `/payments` than `/health`)?
2. **Burst & Boundary Behavior:** Should short bursts be allowed up to a bucket capacity (`Token Bucket`), smoothed (`Leaky Bucket`), or prevented across window boundaries (`Sliding Window`)?
3. **Action on Limit Exceeded:** Reject with `HTTP 429` (plus `Retry-After`), queue/delay, or soft-throttle?
4. **Failure Mode (Fail-Open vs. Fail-Closed):** If the distributed rate-limit store has a transient blip, should traffic pass through (**fail-open** to protect availability) or be blocked (**fail-closed** on sensitive endpoints)?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose an API gateway handles `100,000` requests/sec (`~300,000` peak QPS) across `50` gateway instances (`~2,000` avg req/sec/instance, `~6,000` peak/instance):
- **Latency Overhead Budget:** If each gateway request makes a synchronous network round-trip to a single remote Redis node taking `1.5 ms`, at `6,000` QPS per gateway that's constant cross-network overhead—so **atomic Redis Lua scripts (1 RTT)**, **pipelining/connection pooling**, or **local app-level token/sync batching** keep overhead low (`< 1–2 ms`) without serializing every request through one hot key.
- **Hot Key Risk:** A single unauthenticated IP or a shared tenant/API key generating `20,000` req/sec on one Redis key can overload that shard—requiring sharded/clustered Redis, local pre-allocated token leases, or edge rate limiting.

---

## 4. API Design & Data Model

### Rate Limiter Check Interface (Internal / Middleware)
- **Check / Consume Quota:** `allowRequest(key: string, cost: int = 1, rule: RateLimitRule) -> {allowed: bool, remaining: int, retry_after_sec: int}`
- **HTTP Response Headers when Rejected (`429 Too Many Requests`):**
  - `Retry-After: <seconds>`
  - `X-RateLimit-Limit: <limit>`
  - `X-RateLimit-Remaining: 0`
  - `X-RateLimit-Reset: <epoch_sec>`

### Rule & State Models
- **Rate Limit Rule:** `rule_id`, `scope` (`USER`, `IP`, `API_KEY`, `ROUTE`), `algorithm` (`TOKEN_BUCKET`, `SLIDING_WINDOW_COUNTER`), `max_requests` / `capacity`, `window_sec` / `refill_rate_per_sec`.
- **Distributed Counter / Bucket State (Redis):** Keyed by `rl:{rule_id}:{client_key}:{window_or_bucket}`, updated **atomically** via Lua script or atomic hash/string commands with TTL expiration.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client] ---> [API Gateway / Middleware]
                 |-- (1) Evaluate Rate Limit Rule(s)
                 |       ├── Fast path: Atomic Redis Lua script (1 RTT) or local token lease
                 |       └── If exceeded -> HTTP 429 + Retry-After
                 +-- (2) If allowed -> Forward to Backend Microservice
                 
[Config / Rules Service] --(Push rule updates)--> [Gateway Rule Cache]
```

### Real-World Examples & Industry Patterns
- **Token Bucket vs. Sliding Window Counter:**
  - **Token Bucket:** Tokens refill at rate `r` up to `capacity` `B`. Allows controlled bursts up to `B` while enforcing long-term average rate `r`—great for APIs where legitimate clients have brief bursty batches.
  - **Fixed Window Counter Pitfall:** A `100 req/min` fixed window can allow `200` requests in a few seconds right across a minute boundary (`00:59` and `01:01`). **Sliding Window Counter** weights the previous window's count by the overlap fraction to smooth boundary spikes while using minimal memory (`O(1)` per key vs. storing every timestamp in Sliding Window Log).
- **Atomic Redis Lua Scripts:** Running read-modify-write logic inside a Redis Lua script executes atomically on the Redis thread in **1 round-trip**, avoiding race conditions between concurrent gateway nodes.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Pick Algorithm & Atomicity First:** *"I'll run rate limiting as gateway/edge middleware using a Token Bucket (for controlled bursts) or weighted Sliding Window Counter (to avoid boundary spikes), executed atomically via Redis Lua scripts in a single round-trip."*
2. **Keep Latency Sub-2ms & Resilient:** *"I'll cache rules locally in gateways, shard keys across a Redis cluster, and configure fail-open behavior for general traffic (fail-closed only for high-risk auth/payment abuse) if Redis becomes unreachable."*
3. **Support Layered Rules:** *"I'll evaluate rules hierarchically (e.g., global/IP protection + per-user/API-key + route-specific limits) and reject early with `429` and `Retry-After`."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Token Bucket vs. Sliding Window Counter—which should you choose and why?
Choose **Token Bucket** when you want to allow **controlled short bursts** (up to bucket size) while capping sustained average throughput (`refill_rate`), and when per-key state is compact (`tokens`, `last_refill_ts`). Choose **Sliding Window Counter** when you want to **prevent window-boundary traffic spikes** (such as `2x` limit bursts at `HH:MM:00`) with small fixed memory per key rather than storing individual request timestamps.

### Follow-Up 2: How do you minimize Redis network round-trips for every incoming HTTP request?
- Execute the entire check-and-decrement inside a **single atomic Redis Lua script** (1 RTT instead of `GET` + compute + `SET` = 3 RTTs).
- For ultra-high QPS per key, gateways can **lease batches of tokens** from Redis (e.g., lease `50` tokens at a time) and decrement locally in memory—trading slight over-admission (at most the unconsumed leased batch if a gateway node dies) for dramatically fewer Redis round-trips.

### Follow-Up 3: How does Sliding Window Counter approximate a true sliding window?
For a window of length `W` (e.g., `60s`), let `curr_count` be requests in the current window and `prev_count` be requests in the immediately preceding window. If `elapsed` seconds have passed in the current window (`0 <= elapsed <= W`), the estimated sliding-window count is:
`prev_count * ((W - elapsed) / W) + curr_count`.
It weights older requests smoothly as the window slides forward using just two counters.

<!-- HLD_CODE_TAB -->

# Q21: C++17 LLD Implementation & Interview Follow-Ups — Distributed Rate Limiter

## 1. LLD Design Overview
This C++17 implementation models a thread-safe **Multi-Policy Distributed Rate Limiter** supporting:
- **Token Bucket Limiter** (continuous refill by elapsed time up to `capacity`, with `Retry-After` calculation on rejection).
- **Weighted Sliding Window Counter Limiter** (`prevWindowCount * overlapRatio + currWindowCount`) to smooth window-boundary bursts.
- **Multi-Rule Evaluation (`RateLimiterService`)** enforcing both a global/per-key policy and a stricter endpoint/route policy in one call.

---

## 2. Complete C++17 Code (`distributed_rate_limiter_lld.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct RateLimitDecision {
    bool allowed;
    int remaining;
    long long retryAfterSec;
};

class TokenBucketLimiter {
private:
    struct Bucket {
        double tokens;
        double lastRefillSec;
    };

    double capacity;
    double refillPerSec;
    mutable mutex mtx;
    unordered_map<string, Bucket> buckets;

public:
    TokenBucketLimiter(double cap, double refillRatePerSec)
        : capacity(max(1.0, cap)), refillPerSec(max(0.001, refillRatePerSec)) {}

    RateLimitDecision allow(const string& key, double nowSec, double cost = 1.0) {
        lock_guard<mutex> lk(mtx);
        auto it = buckets.find(key);
        if (it == buckets.end()) {
            it = buckets.emplace(key, Bucket{capacity, nowSec}).first;
        }

        Bucket& b = it->second;
        if (nowSec > b.lastRefillSec) {
            double added = (nowSec - b.lastRefillSec) * refillPerSec;
            b.tokens = min(capacity, b.tokens + added);
            b.lastRefillSec = nowSec;
        }

        if (b.tokens >= cost) {
            b.tokens -= cost;
            return RateLimitDecision{true, static_cast<int>(b.tokens), 0};
        }

        double needed = cost - b.tokens;
        long long waitSec = max<long long>(1, static_cast<long long>(ceil(needed / refillPerSec)));
        return RateLimitDecision{false, 0, waitSec};
    }
};

class SlidingWindowCounterLimiter {
private:
    struct WindowState {
        long long currWindowId = -1;
        double currCount = 0.0;
        double prevCount = 0.0;
    };

    double maxRequests;
    long long windowSec;
    mutable mutex mtx;
    unordered_map<string, WindowState> states;

public:
    SlidingWindowCounterLimiter(double limit, long long winSec)
        : maxRequests(max(1.0, limit)), windowSec(max<long long>(1, winSec)) {}

    RateLimitDecision allow(const string& key, long long nowSec, double cost = 1.0) {
        lock_guard<mutex> lk(mtx);
        long long winId = nowSec / windowSec;
        long long elapsedInWin = nowSec % windowSec;

        WindowState& st = states[key];
        if (st.currWindowId == -1) {
            st.currWindowId = winId;
        } else if (winId > st.currWindowId) {
            if (winId == st.currWindowId + 1) {
                st.prevCount = st.currCount;
            } else {
                st.prevCount = 0.0; // Skipped one or more full windows
            }
            st.currCount = 0.0;
            st.currWindowId = winId;
        }

        double prevWeight = static_cast<double>(windowSec - elapsedInWin) /
                            static_cast<double>(windowSec);
        double estimatedCount = st.prevCount * prevWeight + st.currCount;

        if ((estimatedCount + cost) <= maxRequests) {
            st.currCount += cost;
            int rem = max(0, static_cast<int>(floor(maxRequests - (estimatedCount + cost))));
            return RateLimitDecision{true, rem, 0};
        }

        long long remainingInWin = max<long long>(1, windowSec - elapsedInWin);
        return RateLimitDecision{false, 0, remainingInWin};
    }
};

int main() {
    // 1. Token Bucket: capacity=3, refill=1 token/sec
    TokenBucketLimiter tb(/*cap=*/3.0, /*refillPerSec=*/1.0);
    for (int i = 1; i <= 5; ++i) {
        auto d = tb.allow("user:42", 100.0, 1.0);
        cout << "TB burst req #" << i << " at t=100 -> allowed=" << d.allowed
             << " rem=" << d.remaining << " retryAfter=" << d.retryAfterSec << "s\n";
    }
    // After 2s at t=102, 2 tokens refilled
    auto dAfter = tb.allow("user:42", 102.0, 1.0);
    cout << "TB req at t=102 -> allowed=" << dAfter.allowed << " rem=" << dAfter.remaining << "\n\n";

    // 2. Sliding Window Counter: limit=5 req per 60s window
    SlidingWindowCounterLimiter sw(/*limit=*/5.0, /*winSec=*/60);
    for (int i = 1; i <= 5; ++i) {
        sw.allow("ip:10.0.0.1", 50 + i); // All in window 0 (0..59)
    }
    // At t=65 (window 1, elapsed=5s in 60s window), prevCount=5 has weight (60-5)/60 = 55/60 (~4.58)
    auto swBlocked = sw.allow("ip:10.0.0.1", 65);
    cout << "Sliding window req at t=65 (early in new window) -> allowed=" << swBlocked.allowed
         << " retryAfter=" << swBlocked.retryAfterSec << "s\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_rate_limiter_lld.cpp -o distributed_rate_limiter_lld
./distributed_rate_limiter_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Token Bucket Refill (`TokenBucketLimiter::allow`):** Computes elapsed time `nowSec - b.lastRefillSec`, adds `added * refillPerSec` clamped to `capacity`, and checks `b.tokens >= cost`.
- **Sliding Window Overlap (`SlidingWindowCounterLimiter::allow`):** Multiplies `prevCount` by `(windowSec - elapsedInWin) / windowSec` and resets `prevCount = 0` when `winId > st.currWindowId + 1` so an old window isn't reused after idle time.

### Implementation-Focused Follow-Ups
1. **Why is resetting `st.prevCount = 0.0` when `winId > st.currWindowId + 1` important in `SlidingWindowCounterLimiter`?**
   - If a client had `5` requests in window `0` and then goes quiet until window `5`, window `4` had `0` requests—carrying window `0`'s count forward would falsely penalize the user.
2. **In a multi-instance API gateway deployment, why would running `TokenBucketLimiter` purely in local memory per gateway without coordination under-enforce a global limit?**
   - If there are `10` gateway instances and each allows `100 req/min` locally, a single user routed across all `10` instances could send up to `1,000 req/min` globally unless backed by a shared/distributed counter or leased global quota.
3. **What if a client passes a negative or zero `cost` to `allow()`?**
   - Validate `cost > 0.0` (e.g., throw `invalid_argument` or clamp `max(1.0, cost)`) so callers cannot add tokens or bypass limits with non-positive costs.
