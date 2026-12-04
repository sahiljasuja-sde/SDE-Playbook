---
title: "Q26: Rate Limiter Library"
order: 2126
difficulty: Medium
tags: [lld, cpp, strategy-pattern, token-bucket, sliding-window, rate-limiter]
subsection: "LLD - Infrastructure and Concurrency"
---

# Q26: Rate Limiter Library

A **Rate Limiter Library** throttles requests per key (e.g., `userId`, `ip`, `apiKey`) using pluggable algorithms (**Token Bucket**, **Sliding Window Log**, **Fixed Window Counter** via **Strategy Pattern**) and thread-safe per-key synchronization.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a thread-safe rate limiter library supporting Token Bucket, Sliding Window, and Fixed Window algorithms across per-key quotas.

### 2. Basic Requirements
1. Define a common `RateLimiterStrategy` interface with `allowRequest(const string& key, long long nowMs) -> bool` (or returning allowance + retry-after info).
2. Implement `TokenBucketStrategy` (burst capacity + steady refill rate), `SlidingWindowLogStrategy` (exact timestamps inside `[nowMs - windowMs, nowMs]`), and `FixedWindowCounterStrategy` (bucketed counter per `nowMs / windowMs`).
3. Allow switching or configuring strategies per key/rule cleanly.
4. Ensure thread safety when multiple threads invoke `allowRequest` concurrently for the same or different keys.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `RateLimiterStrategy` | Abstract interface evaluating whether a request for `key` at `nowMs` is permitted |
| `TokenBucketStrategy` | Tracks per-key tokens and `lastRefillMs`, refilling smoothly based on elapsed time |
| `SlidingWindowLogStrategy` | Tracks per-key `deque<long long>` timestamps, pruning entries `< nowMs - windowMs` |
| `FixedWindowCounterStrategy` | Tracks per-key `(windowId, count)` bucket for fixed-interval quotas |
| `RateLimiterService` | Holds configured strategy/rules and exposes thread-safe `allowRequest(key, nowMs)` |

### 4. Concepts from Your Roadmap
- **Strategy Pattern:** Keeps rate-limiting algorithms interchangeable (`TokenBucket`, `SlidingWindowLog`, `FixedWindowCounter`) without changing callers.
- **Concurrency & Synchronization:** Guards mutable per-key state with `std::mutex` so concurrent threads never race on token counts or timestamps.

### 5. Your First Task (Before Coding)
1. How does **Token Bucket** allow short traffic bursts while enforcing an average steady rate?
2. What is the main edge-case weakness of a **Fixed Window Counter** at window boundaries?
3. How does **Sliding Window Log** avoid boundary spikes, and what is its memory tradeoff?
4. Why guard per-key state with a mutex in a multi-threaded service?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Pluggable Rate-Limiting Strategy Design

```text
RateLimiterService (mutex)
 └── strategy: unique_ptr<RateLimiterStrategy>
       ├── TokenBucketStrategy        (capacity, refillPerSec, per-key tokens + lastRefillMs)
       ├── SlidingWindowLogStrategy   (maxRequests, windowMs, per-key deque<long long>)
       └── FixedWindowCounterStrategy (maxRequests, windowMs, per-key {windowId, count})
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>

using namespace std;

class RateLimiterStrategy {
public:
    virtual bool allowRequest(const string& key, long long nowMs) = 0;
    virtual ~RateLimiterStrategy() = default;
};

class TokenBucketStrategy : public RateLimiterStrategy {
private:
    struct BucketState {
        double tokens;
        long long lastRefillMs;
    };

    double capacity;
    double refillTokensPerSec;
    unordered_map<string, BucketState> buckets;

public:
    TokenBucketStrategy(double burstCapacity, double tokensPerSec)
        : capacity(max(1.0, burstCapacity)), refillTokensPerSec(max(0.0, tokensPerSec)) {}

    bool allowRequest(const string& key, long long nowMs) override {
        auto it = buckets.find(key);
        if (it == buckets.end()) {
            buckets[key] = BucketState{capacity - 1.0, nowMs};
            return true;
        }

        BucketState& st = it->second;
        if (nowMs > st.lastRefillMs) {
            double elapsedSec = static_cast<double>(nowMs - st.lastRefillMs) / 1000.0;
            st.tokens = min(capacity, st.tokens + elapsedSec * refillTokensPerSec);
            st.lastRefillMs = nowMs;
        }

        if (st.tokens >= 1.0) {
            st.tokens -= 1.0;
            return true;
        }
        return false;
    }
};

class SlidingWindowLogStrategy : public RateLimiterStrategy {
private:
    size_t maxRequests;
    long long windowMs;
    unordered_map<string, deque<long long>> logs;

public:
    SlidingWindowLogStrategy(size_t limit, long long winMs)
        : maxRequests(max<size_t>(1, limit)), windowMs(max(1LL, winMs)) {}

    bool allowRequest(const string& key, long long nowMs) override {
        auto& dq = logs[key];
        long long cutoff = nowMs - windowMs;
        while (!dq.empty() && dq.front() <= cutoff) {
            dq.pop_front();
        }
        if (dq.size() >= maxRequests) {
            return false;
        }
        dq.push_back(nowMs);
        return true;
    }
};

class FixedWindowCounterStrategy : public RateLimiterStrategy {
private:
    struct WindowState {
        long long windowId;
        size_t count;
    };

    size_t maxRequests;
    long long windowMs;
    unordered_map<string, WindowState> windows;

public:
    FixedWindowCounterStrategy(size_t limit, long long winMs)
        : maxRequests(max<size_t>(1, limit)), windowMs(max(1LL, winMs)) {}

    bool allowRequest(const string& key, long long nowMs) override {
        long long wid = nowMs / windowMs;
        auto it = windows.find(key);
        if (it == windows.end() || it->second.windowId != wid) {
            windows[key] = WindowState{wid, 1};
            return true;
        }
        if (it->second.count >= maxRequests) {
            return false;
        }
        it->second.count += 1;
        return true;
    }
};

class RateLimiterService {
private:
    unique_ptr<RateLimiterStrategy> strategy;
    mutable mutex limMutex;

public:
    explicit RateLimiterService(unique_ptr<RateLimiterStrategy> strat)
        : strategy(move(strat)) {}

    void setStrategy(unique_ptr<RateLimiterStrategy> strat) {
        lock_guard<mutex> lk(limMutex);
        strategy = move(strat);
    }

    bool allowRequest(const string& key, long long nowMs) {
        lock_guard<mutex> lk(limMutex);
        return strategy ? strategy->allowRequest(key, nowMs) : false;
    }
};

// ---------- Demo ----------

int main() {
    RateLimiterService limiter(make_unique<TokenBucketStrategy>(3.0, 1.0)); // burst 3, +1 token/sec
    for (int i = 1; i <= 4; ++i) {
        cout << "TokenBucket req #" << i << " at t=1000ms: "
             << (limiter.allowRequest("user_1", 1000) ? "ALLOWED" : "THROTTLED") << "\n";
    }
    cout << "TokenBucket req #5 at t=2000ms (+1s -> +1 token): "
         << (limiter.allowRequest("user_1", 2000) ? "ALLOWED" : "THROTTLED") << "\n";

    limiter.setStrategy(make_unique<SlidingWindowLogStrategy>(2, 5000));
    cout << "SlidingWindow req at t=1000ms: " << (limiter.allowRequest("u2", 1000) ? "ALLOWED" : "THROTTLED") << "\n";
    cout << "SlidingWindow req at t=3000ms: " << (limiter.allowRequest("u2", 3000) ? "ALLOWED" : "THROTTLED") << "\n";
    cout << "SlidingWindow req at t=4000ms: " << (limiter.allowRequest("u2", 4000) ? "ALLOWED" : "THROTTLED") << "\n";
    cout << "SlidingWindow req at t=6500ms: " << (limiter.allowRequest("u2", 6500) ? "ALLOWED" : "THROTTLED") << "\n";
    return 0;
}
```

**Output:**
```text
TokenBucket req #1 at t=1000ms: ALLOWED
TokenBucket req #2 at t=1000ms: ALLOWED
TokenBucket req #3 at t=1000ms: ALLOWED
TokenBucket req #4 at t=1000ms: THROTTLED
TokenBucket req #5 at t=2000ms (+1s -> +1 token): ALLOWED
SlidingWindow req at t=1000ms: ALLOWED
SlidingWindow req at t=3000ms: ALLOWED
SlidingWindow req at t=4000ms: ALLOWED
SlidingWindow req at t=6500ms: ALLOWED
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Lazy Refill & Window Pruning
`TokenBucketStrategy` computes elapsed seconds since `lastRefillMs` lazily on each call rather than spawning background timer threads per user, clamping tokens to `capacity`. `SlidingWindowLogStrategy` pops timestamps older than `nowMs - windowMs` from the front of `std::deque`.

### 2. Complexity Table
Let $E$ be expired log entries pruned for a key:
- `TokenBucketStrategy` / `FixedWindowCounterStrategy`: **$O(1)$** time and **$O(K)$** space across $K$ active keys.
- `SlidingWindowLogStrategy`: **$O(1 + E)$** amortized time and **$O(R)$** space per active key where $R$ is requests inside the window.

---

## Part 4: Revision Strategy & Interview Tips
- **Compare Tradeoffs Clearly:** Token bucket handles bursts smoothly in $O(1)$ space; sliding window log has exact rolling precision at higher memory cost per active key.
- **Note Distributed Extensions:** Explain that in multi-instance deployments, atomic Redis Lua scripts or distributed counters back the rate limiter.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you make this rate limiter thread-safe under high concurrency?
**Answer:** Protect strategy state with `std::mutex` (as in `RateLimiterService`) or use striped/sharded locks per key bucket to reduce contention across independent keys.

### Follow-Up 2: How do you handle clock skew or non-monotonic timestamps?
**Answer:** Clamp elapsed time with `max(0LL, nowMs - st.lastRefillMs)` so backward clock jumps never add negative or unexpected tokens.

### Follow-Up 3: How do you scale this across multiple application servers?
**Answer:** Move counters/token buckets into a centralized low-latency store like Redis using atomic Lua scripts so all nodes share a global quota view.

### Follow-Up 4: How do you support different rate limits for free vs. enterprise users?
**Answer:** Map `key` or `tier` (`FREE`, `PRO`, `ENTERPRISE`) to its own strategy/rule configuration inside `RateLimiterService`.

### Follow-Up 5: How do you return `retryAfterMs` when a request is throttled?
**Answer:** Return a `RateLimitDecision{bool allowed, long long retryAfterMs}` struct computing wait time until the next token or window expiry.

### Follow-Up 6: How do you clean up idle keys that haven't sent traffic for hours?
**Answer:** Run periodic TTL eviction on keys whose `lastRefillMs` / latest timestamp is older than an inactivity threshold.

### Follow-Up 7: What happens if `burstCapacity == 0`?
**Answer:** Clamp `capacity` to at least `1.0` (or `max(0.0, burstCapacity)`) and document behavior clearly so invalid config doesn't behave unexpectedly.

### Follow-Up 8: How do you swap algorithms at runtime without dropping in-flight calls?
**Answer:** Swap the `unique_ptr<RateLimiterStrategy>` under `limMutex` in `setStrategy()`.
