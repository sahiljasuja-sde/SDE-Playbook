---
title: The 6-Step Machine Coding Blueprint
order: 1032
difficulty: Intermediate
tags: [lld, cpp, machine-coding, interview-guide, lld-framework]
subsection: "LLD - Concurrency and Machine Coding"
---

# Machine Coding & LLD Interview Blueprint: The 6-Step Framework

In a Low-Level Design or machine coding interview (typically 45–90 minutes), strong candidates don't jump straight into coding every class—they structure requirements, boundaries, entities, patterns, edge cases, and clean modular code methodically.

In simple words:
Clarify **what** you're building and **what's out of scope**, sketch the **core entities and interactions**, pick **patterns only where they earn their keep**, verify **edge cases & concurrency**, and write **clean, runnable code**.

---

### 1. Real-Life Example: Designing a Parking Lot or Rate Limiter Under Time Pressure

Suppose an interviewer asks you to design a **Parking Lot** or **Rate Limiter**:
- Jumping straight into coding without asking about vehicle types (`Motorcycle`, `Car`, `Truck`), spot allocation rules (nearest available vs. tier-matched), ticket/pricing calculation, or multi-threaded check-in/check-out leads to rewrites midway.
- Following a disciplined 6-step loop keeps you calm, structured, and aligned with what the interviewer actually evaluates.

---

### 2. The 6-Step Execution Blueprint

1. **Clarify Requirements & Scope (5–8 mins):**
   - Ask targeted questions on core user flows, entity rules, pricing/allocation policies, and concurrency expectations.
   - Explicitly state assumptions and park non-essential extras (YAGNI) unless requested.
2. **Identify Core Entities & Relationships (8–10 mins):**
   - Model domain nouns (`ParkingLot`, `Floor`, `Spot`, `Vehicle`, `Ticket`) and relationships (`HAS-A` composition vs. aggregation, `IS-A` vs. interfaces).
   - Protect invariants in constructors and use `enum class` for states/types.
3. **Define Public Interfaces & Core Workflows (8–10 mins):**
   - Sketch key service methods (`parkVehicle(...)`, `unparkVehicle(...)`) and trace step-by-step sequence flow across objects.
4. **Apply SOLID & Design Patterns Pragmatically (5–8 mins):**
   - Use Strategy for swappable pricing/allocation rules, Factory for object creation where helpful, State/Observer only if truly needed—avoid over-engineering.
5. **Address Edge Cases & Concurrency (5 mins):**
   - Check invalid inputs, capacity full / not found, duplicate IDs, state transitions, and thread safety (`std::mutex` / `std::lock_guard`) if concurrent access applies.
6. **Implement Clean, Modular Code & Walk Through Tests (Remaining time):**
   - Write well-structured classes with clear separation of concerns, verify happy path + key edge/error paths, and note how you'd extend it further.

---

### 3. Compact C++ Reference Example: Token Bucket Rate Limiter

Here is a concise, self-contained C++ example showing clean entity modeling, invariant checks, and thread safety for a per-key rate limiter.

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
using namespace std;

class RateLimiter {
private:
    struct Bucket {
        double tokens;
        long long lastRefillSec;
    };

    const double capacity;
    const double refillPerSec;
    mutable mutex mtx;
    unordered_map<string, Bucket> buckets;

public:
    RateLimiter(double maxTokens, double tokensPerSec)
        : capacity(maxTokens), refillPerSec(tokensPerSec) {
        if (capacity <= 0.0 || refillPerSec <= 0.0) {
            throw invalid_argument("Capacity and refill rate must be positive.");
        }
    }

    bool allowRequest(const string& clientKey, long long nowSec) {
        lock_guard<mutex> lock(mtx);
        auto it = buckets.find(clientKey);
        if (it == buckets.end()) {
            it = buckets.emplace(clientKey, Bucket{capacity, nowSec}).first;
        }

        Bucket& b = it->second;
        if (nowSec > b.lastRefillSec) {
            long long elapsed = nowSec - b.lastRefillSec;
            b.tokens = min(capacity, b.tokens + elapsed * refillPerSec);
            b.lastRefillSec = nowSec;
        }

        if (b.tokens >= 1.0) {
            b.tokens -= 1.0;
            return true;
        }
        return false;
    }
};

int main() {
    RateLimiter limiter(2.0, 1.0); // Burst of 2, +1 token/sec

    cout << "Req 1 (t=10): " << (limiter.allowRequest("client-A", 10) ? "ALLOW" : "DENY") << "\n";
    cout << "Req 2 (t=10): " << (limiter.allowRequest("client-A", 10) ? "ALLOW" : "DENY") << "\n";
    cout << "Req 3 (t=10): " << (limiter.allowRequest("client-A", 10) ? "ALLOW" : "DENY") << "\n";
    cout << "Req 4 (t=11): " << (limiter.allowRequest("client-A", 11) ? "ALLOW" : "DENY") << "\n";

    return 0;
}
```

**Output:**
```text
Req 1 (t=10): ALLOW
Req 2 (t=10): ALLOW
Req 3 (t=10): DENY
Req 4 (t=11): ALLOW
```

---

### 4. Time Allocation & Checklist Summary

| Step | Target Window | What to Deliver |
| :--- | :--- | :--- |
| **1. Requirements & Scope** | ~5–8 min | Functional scope, rules, assumptions, out-of-scope items |
| **2. Core Entities** | ~8–10 min | Domain classes, fields, ownership (`unique_ptr` vs. refs), `enum class` |
| **3. APIs & Flows** | ~8–10 min | Service methods & step-by-step execution flow |
| **4. SOLID & Patterns** | ~5–8 min | Justified abstractions/patterns (no pattern dumping) |
| **5. Edge Cases & Concurrency** | ~5 min | Boundary inputs, invalid transitions, mutex protection |
| **6. Code & Walkthrough** | Remaining time | Clean, compiling code + test trace + extensibility notes |

---

### 5. Interview Answer

> *"In LLD and machine coding interviews, I follow a structured 6-step flow: clarify requirements and boundaries first, model cohesive domain entities and relationships, define key operations and workflows, apply SOLID and design patterns only where they solve real variation, handle edge cases and concurrency, and then write clean modular code."*

**The Key Idea:** Structure first, justify patterns by real needs rather than force-fitting them, and verify invariants and edge cases before wrapping up.
