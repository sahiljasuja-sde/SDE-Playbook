---
title: "Rate Limiting & API Design"
order: 1115
subsection: "HLD Concepts - API Design and Communication"
tags: [hld, system-design, topic-15]
---

# Rate Limiting & API Design — Complete SDE2 Interview Guide

Rate limiting protects services from abusive clients, noisy neighbors, runaway retry loops, and DDoS bursts—returning `HTTP 429 Too Many Requests` (ideally with `Retry-After` and `X-RateLimit-*` headers). Combined with clean API design principles, it is a core pillar of SDE2 interviews.

You should be able to explain:
- The four rate-limiting algorithms: **Fixed Window**, **Sliding Window Log/Counter**, **Token Bucket**, and **Leaky Bucket**
- Burst tolerance vs. boundary spikes vs. memory/accuracy tradeoffs
- Distributed rate limiting (Redis atomic Lua / `INCR` + `EXPIRE`, race conditions, and fail-open vs. fail-closed on Redis outage)
- REST/API design best practices (plural resources, status codes, filtering/sorting, validation)
- Follow-up questions an interviewer might ask

---

## 1. Rate-Limiting Algorithms Compared

```text
Token Bucket:
  [Tokens refill at r/sec, up to burst B] ---> [Request arrives: token available? -> Allow & remove 1, else 429]
  *Allows controlled bursts up to bucket capacity B while enforcing average rate r.*

Leaky Bucket:
  [Requests enter queue (cap B)] ---> [Drain at steady rate r/sec to backend]
  *Smooths bursty traffic into a constant outflow rate; rejects/drops if queue full.*

Fixed Window vs. Sliding Window Counter:
  Fixed [12:00..12:01): 100 reqs at 12:00:59 + 100 reqs at 12:01:01 = 200 reqs in 2 seconds!
  Sliding Counter weights previous + current window proportionally to smooth boundary spikes.
```

| Algorithm | Burst Handling | Boundary Spike Issue | Memory / Complexity | Best Fit |
| :--- | :--- | :--- | :--- | :--- |
| **Fixed Window** | Allows full quota at once | Yes (up to $2\times$ quota across window edge) | $O(1)$ counter per key | Simple coarse quotas |
| **Sliding Window Log** | Smooth rolling window | No | $O(N)$ timestamps per key (heavier RAM) | Strict low-volume per-user limits |
| **Sliding Window Counter** | Smooth rolling approximation | Mitigated via weighted overlap | $O(1)$ two-window counters | High-scale distributed rate limiting |
| **Token Bucket** | **Supports controlled bursts** up to capacity $B$ | No artificial boundary spike | $O(1)` (`tokens`, `lastRefillTs`) | Public APIs & user quotas allowing bursts |
| **Leaky Bucket** | **Flattens bursts** into steady drain rate | No | Bounded queue depth | Downstream protection / traffic shaping |

---

## 2. Distributed Rate Limiting & Fail-Open vs. Fail-Closed

In a multi-instance deployment, per-instance memory counters allow a client hitting 10 app instances to exceed a `100 req/min` limit by $10\times$ (`1,000 req/min`). A shared store (such as **Redis** with atomic Lua scripts or pipelined commands) coordinates counters across nodes:

- **Fail-Open:** If Redis is unreachable, allow requests through so a cache/limiter hiccup doesn't cause a full outage (preferred for non-critical user APIs).
- **Fail-Closed:** If Redis is unreachable, reject requests (`429`/`503`) to protect fragile/expensive downstream resources (preferred for payment/auth/write-heavy protection).

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is the Token Bucket algorithm often preferred over Fixed Window for public APIs?**
Fixed Window suffers from edge-of-window spikes (100 requests at `0:59` plus 100 requests at `1:01` = 200 requests in 2 seconds) and doesn't naturally model legitimate short user bursts (such as a browser loading 15 assets/API calls on page open). Token Bucket accumulates tokens at a steady rate up to `burstCapacity`, allowing legitimate bursts while capping sustained throughput.

**Q2. How do you prevent race conditions in a distributed Redis rate limiter when two app servers read and update the counter simultaneously?**
Executing check-and-increment as two separate network calls (`GET` then `SET`) suffers from lost updates under concurrency. Execute the check-and-update atomically inside a **Redis Lua script** (or `MULTI/EXEC` / atomic counter ops) so Redis evaluates the condition and increments in a single atomic step.

**Q3. What HTTP headers should a well-designed rate-limited API return?**
- `HTTP 429 Too Many Requests` when throttled.
- `Retry-After: <seconds>` telling the client when to retry.
- Optional informational headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

**Q4. How do you choose the rate-limiting key (by IP, User ID, API Key, or Endpoint)?**
- **By User ID / API Key:** Best for authenticated traffic (avoids punishing an entire corporate office or mobile carrier behind one shared NAT IP).
- **By IP Address:** Used at the edge for unauthenticated/login/signup endpoints and DDoS mitigation (watch out for shared NAT/CGNAT IPs).
- **Composite Key (`userId + endpointGroup`):** Prevents expensive endpoints (e.g., `/v1/reports/export`) from starving cheap endpoints (`/v1/health` or `/v1/profile`).

**Q5. What is the difference between Rate Limiting and Quota / Throttling?**
Rate limiting caps **request rate over a short time window** (e.g., `60 req/min` or `10 burst`). A **quota** typically governs cumulative usage over a longer billing/plan period (e.g., `1,000,000 API calls/month`), though both can enforce limits using similar counters.

**Q6. Why should you apply rate limiting at multiple layers (Edge Gateway + Service/DB layer)?**
Edge rate limiting blocks abusive traffic early before it consumes compute or database connections; inner service/resource rate limits protect critical downstream pools (e.g., payment processor or DB write pool) from internal fan-out or misconfigured callers.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Token Bucket** | Refills tokens steadily up to burst cap; allows bursts + average cap |
| **Leaky Bucket** | Drains queued work at a constant rate to smooth bursts |
| **Sliding Window Counter** | Approximates rolling window with two window counts in $O(1)$ space |
| **Atomic Distributed Check** | Use Redis Lua scripts so read-modify-write cannot race across nodes |
| **Fail-Open vs. Fail-Closed** | Allow vs. reject traffic if the rate-limiter store itself goes down |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 17 — Rate Limiting (Throttling & Load Protection)

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Token Bucket, Leaky Bucket, Sliding Window Counter, `429 Too Many Requests`, Distributed Race Conditions (Lua/Redis)

---

### [Topic 17] 1. Detailed Explanation

**Rate limiting** controls how many requests a client, IP, API key, or tenant can make within a given time window—protecting services from **abuse, scraping, noisy neighbors, and traffic spikes**.

#### Core Rate-Limiting Algorithms
1. **Token Bucket:**
   * Bucket holds up to `capacity` tokens and refills at `refillRate` tokens/sec.
   * Each request consumes `1` (or `cost`) token; if `tokens >= cost`, allow and decrement; else reject (`429`).
   * **Allows controlled bursts** up to `capacity` while enforcing a long-term average rate.
2. **Leaky Bucket:**
   * Requests enter a FIFO queue of capacity `B` and drain out at a **constant fixed rate** (`outRate`).
   * **Smooths bursty traffic** into a steady outbound rate; drops or rejects excess when queue is full.
3. **Fixed Window Counter:**
   * Divides time into discrete buckets (e.g., `10:00:00–10:00:59`). Simple and low memory, but suffers from the **boundary spike problem** (`100` requests at `10:00:59` + `100` requests at `10:01:00` = `200` requests in `2` seconds!).
4. **Sliding Window Counter:**
   * Weights the previous window's count by the fraction of time remaining in the sliding window:
     $$\text{estCount} = \text{prevCount} \times \left(1 - \frac{\text{elapsedInCurrWindow}}{\text{windowSize}}\right) + \text{currCount}$$
   * Smooths boundary spikes with **constant $O(1)$ memory** per key.

#### Standard HTTP Response Headers on `429 Too Many Requests`
* `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, and `Retry-After`.

---

### [Topic 17] 2. Example with Walkthrough

#### Scenario: Token Bucket Allowing `10` Burst Requests & `2` Tokens/Sec Sustained Rate
* Bucket `capacity = 10`, `refillPerSec = 2.0`.
* At `t = 0.0s`, user sends `12` rapid requests:
  * First `10` requests consume tokens `10 -> 0` and succeed (`200 OK`).
  * Requests `11` and `12` see `0` tokens and receive `429 Too Many Requests` (`Retry-After: 1`).
* At `t = 1.0s`, `2.0` tokens have refilled (`min(10, 0 + 2.0) = 2.0`), allowing `2` more requests.

---

### [Topic 17] 3. C++ Example: Thread-Safe Token Bucket Rate Limiter

```cpp
#include <algorithm>
#include <chrono>
#include <mutex>
using namespace std;

class TokenBucketLimiter {
private:
    using Clock = chrono::steady_clock;
    double capacity_;
    double refillTokensPerSec_;
    double tokens_;
    Clock::time_point lastRefill_;
    mutex mu_;

public:
    TokenBucketLimiter(double capacity, double refillTokensPerSec)
        : capacity_(capacity),
          refillTokensPerSec_(refillTokensPerSec),
          tokens_(capacity),
          lastRefill_(Clock::now()) {}

    bool allowRequest(double cost = 1.0) {
        lock_guard<mutex> lock(mu_);
        auto now = Clock::now();
        double elapsedSec = chrono::duration<double>(now - lastRefill_).count();
        if (elapsedSec > 0.0) {
            tokens_ = min(capacity_, tokens_ + elapsedSec * refillTokensPerSec_);
            lastRefill_ = now;
        }

        if (tokens_ >= cost) {
            tokens_ -= cost;
            return true;
        }
        return false;
    }
};
```



### [Topic 17] Interview Patterns & When to Apply

Multi-Instance Distributed Rate Limiting: Across many API gateway nodes, use centralized Redis with an atomic Lua script (or INCR + EXPIRE) so check-and-decrement is race-free; fall back to a local in-memory limiter if Redis is unreachable so a cache hiccup doesn't fail open into a DDoS or fail closed into total outage.Layered Keys: Limit by IP (pre-auth edge protection), user/API-key (per-account fairness), and global/route (protecting scarce downstream resources).

### [Topic 17] Tradeoffs

AlgorithmBurst HandlingMemory per KeyEdge Case / LimitationToken BucketSupports bursts up to capacity$O(1)$ (tokens, last_ts)Tuning burst vs. steady rate requires careLeaky BucketSmooths bursts into steady output rate$O(1)$ / queue sizeCan add queuing delay rather than immediate feedbackFixed WindowVulnerable to 2x spike at window boundary$O(1)$ counter + TTLBoundary burst can double load over a short intervalSliding Window LogExact per-timestamp window$O(K)$ timestamps per keyHigh memory if limit K is largeSliding Window CounterSmooth approximation across boundaries$O(1)$ (prev_cnt, curr_cnt)Approximate (not exact timestamp log)

### [Topic 17] Interview Follow-Ups & Q&A

Q: Why can a naive GET followed by INCR in Redis fail under high concurrency?A: Two gateway instances can both read count = 99 (limit = 100) simultaneously and both allow the request (100 and 101); execute the check-and-increment atomically inside a Redis Lua script or use atomic Redis commands.Q: Why is rate-limiting by client IP alone problematic behind mobile carriers or corporate NATs?A: Thousands of legitimate users can share a single carrier-grade NAT IP address, so a strict per-IP limit can block innocent users; combine IP limits with authenticated user_id / api_key / tenant_id keys.

## Supplemental Guide 18 — Practical API Design Principles (REST, RPC & Streaming)

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Resource Modeling, Status Codes, Filtering & Sorting, Timeouts & Cancellation, Backward Compatibility

---

### [Topic 18] 1. Detailed Explanation

Strong **API design** makes endpoints intuitive for developers, resilient under partial failures, and evolvable without breaking existing integrations:

1. **Resource-Oriented Naming & Proper Verbs:**
   * Use plural nouns for collections (`/v1/orders`, `/v1/orders/{orderId}/items`), avoid verbs in resource paths when HTTP methods already express intent, and use `POST` for actions that don't map cleanly to a single CRUD mutation (e.g., `/v1/orders/{orderId}/cancel`).
2. **Consistent Filtering, Sorting & Field Selection:**
   * Support explicit query filters (`?status=PAID&from=2026-12-01`), safe sort allow-lists (`?sort=-created_at`), and optional sparse fieldsets (`?fields=id,status,total`) where appropriate.
3. **Strict Input Validation & Predictable Errors:**
   * Validate types, ranges, enums, and required fields at the boundary; return structured error payloads (`code`, `message`, `details`, `request_id`).
4. **Timeouts, Retries & Cancellation Propagation:**
   * Every API call must have a finite timeout; pass `request_id` and remaining deadline/trace context downstream, and cancel downstream work if a client disconnects early.

---

### [Topic 18] 2. Example with Walkthrough

#### Scenario: Designing a Clean Order Creation & Retrieval API
* **Create Order (`POST /v1/orders`):**
  * Headers: `Idempotency-Key: ord_req_8821`, `Authorization: Bearer <token>`, `Content-Type: application/json`.
  * Body: `{ "cart_id": "cart_19", "currency": "USD", "shipping_address_id": "addr_7" }`.
  * Response (`201 Created`): `{ "order_id": "ord_5001", "status": "PENDING_PAYMENT", "total_cents": 12900, "request_id": "req_abc" }`.
* **Fetch Order (`GET /v1/orders/ord_5001`):**
  * Response (`200 OK`): returns order resource; if nonexistent or unauthorized/hidden, return `404 Not Found` (or `403 Forbidden` per security policy).
* **Duplicate Retry (`POST /v1/orders` with `Idempotency-Key: ord_req_8821`):**
  * Returns `201 Created` (or `200 OK`) with the **same `order_id: "ord_5001"`** without creating a second order or reserving inventory twice.

---

### [Topic 18] 3. C++ Example: Strongly Typed API Request Validator & Response Builder

```cpp
#include <string>
#include <vector>
using namespace std;

struct CreateOrderRequest {
    string idempotencyKey;
    string cartId;
    string currency;
    long long amountCents = 0;
};

struct ApiError {
    int httpStatus;
    string code;
    string message;
};

vector<ApiError> validateCreateOrder(const CreateOrderRequest& req) {
    vector<ApiError> errors;
    if (req.idempotencyKey.empty()) {
        errors.push_back({400, "MISSING_IDEMPOTENCY_KEY", "Idempotency-Key header is required"});
    }
    if (req.cartId.empty()) {
        errors.push_back({400, "INVALID_CART_ID", "cart_id must not be empty"});
    }
    if (req.currency.size() != 3) {
        errors.push_back({400, "INVALID_CURRENCY", "currency must be a 3-letter ISO code"});
    }
    if (req.amountCents <= 0) {
        errors.push_back({422, "INVALID_AMOUNT", "amount_cents must be positive"});
    }
    return errors;
}
```



### [Topic 18] Interview Patterns & When to Apply

Walking Through APIs Early in HLD Interviews: Right after scoping functional/non-functional requirements and high-level components, sketch 2–4 key API endpoints (method, path, key request fields, response/status codes, and idempotency/pagination behavior) to anchor data flow and edge cases.Async Long-Running Jobs (202 Accepted): When an operation takes seconds/minutes (video transcoding, report export, bulk import), return 202 Accepted with a job_id and GET /v1/jobs/{jobId} status endpoint (or webhook callback) instead of holding an HTTP connection open until timeout.

### [Topic 18] Tradeoffs

API Design ChoiceBenefitCost / TradeoffSync Request/Response (200/201)Immediate result for fast reads/writes (< hundreds of ms)Ties up client & server connections if downstream work is slowAsync Job (202 Accepted + Poll/Webhook)Prevents gateway timeouts & handles heavy background workAdds polling/webhook state tracking & eventual completion handlingFine-Grained CRUD EndpointsClear resource semantics & per-endpoint caching/authMay require multiple round trips for composite screensCoarse / Aggregated EndpointsFewer network round trips for complex UIsLarger payloads or tighter coupling to specific consumer views6. Interview Follow-Ups & Q&AQ: When should you return 409 Conflict vs. 422 Unprocessable Entity vs. 400 Bad Request?A: Use 400 for malformed syntax/JSON/missing required headers, 422 for syntactically valid fields that fail domain/business rules (e.g., negative quantity or invalid date range), and 409 for state or concurrency conflicts (e.g., optimistic lock version mismatch, duplicate active resource, or conflicting payload for an existing idempotency key).Q: How do you design PATCH updates safely when multiple clients edit the same resource concurrently?A: Require an ETag / version field and send If-Match: "<version>" (optimistic concurrency control); if the server's current version differs, reject with 412 Precondition Failed or 409 Conflict so concurrent edits don't silently overwrite each other (lost update).
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Token Bucket & Sliding Window Rate Limiter — SDE2 LLD Implementation

We'll implement a thread-safe **Multi-Key Rate Limiter** in C++17 supporting:
1. **Token Bucket Limiter** (`refillRatePerSec`, `burstCapacity`) allowing controlled bursts while enforcing average rate
2. **Sliding Window Counter Limiter** (`windowSizeSec`, `maxRequestsPerWindow`) using weighted overlap from the previous window
3. **Per-Key Isolation** (`userId` / `clientIp` / `apiKey`) with `std::mutex` thread safety and `retryAfterSec` calculation

---

## 1. Design

```text
TokenBucketRateLimiter (mutex)
 ├── bucketsByKey: key -> {tokens, lastRefillTimeMs}
 └── allowRequest(key, nowMs, tokensCost = 1) -> {allowed, remainingTokens, retryAfterSec}

SlidingWindowRateLimiter (mutex)
 ├── windowsByKey: key -> {prevCount, currCount, currWindowStartSec}
 └── allowRequest(key, nowSec) -> {allowed, estimatedCount}
```

---

## 2. Complete C++17 Code (`rate_limiter.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>

using namespace std;

struct RateLimitDecision {
    bool allowed;
    double remainingTokens;
    double retryAfterSec;
};

// ============================================================
// 1. Token Bucket Rate Limiter (Burst-Tolerant)
// ============================================================

class TokenBucketRateLimiter {
private:
    struct Bucket {
        double tokens;
        long long lastRefillMs;
    };

    mutable mutex mtx;
    double refillRatePerSec;
    double capacity;
    unordered_map<string, Bucket> buckets;

public:
    TokenBucketRateLimiter(double ratePerSec, double burstCapacity)
        : refillRatePerSec(ratePerSec), capacity(burstCapacity) {
        if (refillRatePerSec <= 0.0 || capacity <= 0.0) {
            throw invalid_argument("Rate and capacity must be positive.");
        }
    }

    RateLimitDecision allow(const string& key, long long nowMs, double cost = 1.0) {
        lock_guard<mutex> lk(mtx);
        auto it = buckets.find(key);
        if (it == buckets.end()) {
            it = buckets.emplace(key, Bucket{capacity, nowMs}).first;
        }

        Bucket& b = it->second;
        if (nowMs > b.lastRefillMs) {
            double elapsedSec = static_cast<double>(nowMs - b.lastRefillMs) / 1000.0;
            b.tokens = min(capacity, b.tokens + elapsedSec * refillRatePerSec);
            b.lastRefillMs = nowMs;
        }

        if (b.tokens >= cost) {
            b.tokens -= cost;
            return RateLimitDecision{true, b.tokens, 0.0};
        }

        double deficit = cost - b.tokens;
        double waitSec = deficit / refillRatePerSec;
        return RateLimitDecision{false, b.tokens, waitSec};
    }
};

// ============================================================
// 2. Sliding Window Counter Rate Limiter (Boundary-Smooth)
// ============================================================

class SlidingWindowCounterLimiter {
private:
    struct WindowState {
        long long currWindowId;
        double currCount;
        double prevCount;
    };

    mutable mutex mtx;
    long long windowSizeSec;
    double maxRequests;
    unordered_map<string, WindowState> states;

public:
    SlidingWindowCounterLimiter(long long windowSec, double limit)
        : windowSizeSec(windowSec), maxRequests(limit) {
        if (windowSizeSec <= 0 || maxRequests <= 0.0) {
            throw invalid_argument("Window size and limit must be positive.");
        }
    }

    bool allow(const string& key, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        long long winId = nowSec / windowSizeSec;
        double elapsedInCurr = static_cast<double>(nowSec % windowSizeSec);
        double prevWeight = max(0.0, (static_cast<double>(windowSizeSec) - elapsedInCurr) /
                                      static_cast<double>(windowSizeSec));

        auto it = states.find(key);
        if (it == states.end()) {
            states[key] = WindowState{winId, 1.0, 0.0};
            return true;
        }

        WindowState& st = it->second;
        if (winId > st.currWindowId) {
            long long gap = winId - st.currWindowId;
            st.prevCount = (gap == 1) ? st.currCount : 0.0;
            st.currCount = 0.0;
            st.currWindowId = winId;
        }

        double estimated = st.prevCount * prevWeight + st.currCount;
        if ((estimated + 1.0) > maxRequests) {
            return false;
        }

        st.currCount += 1.0;
        return true;
    }
};

int main() {
    // 5 tokens/sec refill, burst capacity = 3
    TokenBucketRateLimiter tb(5.0, 3.0);
    for (int i = 1; i <= 5; ++i) {
        auto d = tb.allow("user:42", 1000);
        cout << "[TokenBucket burst #" << i << "] allowed=" << d.allowed
             << " remaining=" << d.remainingTokens
             << " retryAfter=" << d.retryAfterSec << "s\n";
    }

    // After 400ms -> 0.4 * 5 = 2.0 tokens refilled
    auto dAfter = tb.allow("user:42", 1400);
    cout << "[TokenBucket after 400ms] allowed=" << dAfter.allowed
         << " remaining=" << dAfter.remainingTokens << "\n\n";

    // Sliding window counter demo: 5 requests per 60s window
    SlidingWindowCounterLimiter sw(60, 5.0);
    int accepted = 0;
    for (int i = 0; i < 7; ++i) {
        if (sw.allow("ip:198.51.100.1", 120)) ++accepted;
    }
    cout << "[SlidingWindow] Accepted " << accepted << " of 7 requests\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread rate_limiter.cpp -o rate_limiter
./rate_limiter
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Lazy Refill on Lookup (`nowMs > b.lastRefillMs`):** Avoids spawning a background timer thread per user bucket by computing accrued tokens lazily whenever a request for `key` arrives.
- **Weighted Sliding Window Approximation:** Combines `prevCount * prevWeight + currCount` in $O(1)$ memory to smooth window-edge bursts without storing every individual timestamp.
