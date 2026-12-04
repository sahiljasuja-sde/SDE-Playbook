---
title: Chain of Responsibility Pattern
order: 1029
difficulty: Intermediate
tags: [lld, cpp, design-patterns, behavioral, chain-of-responsibility, middleware]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Pattern: Chain of Responsibility

**Chain of Responsibility** passes a request along a **chain of handler objects**, where each handler decides whether to process/validate the request, short-circuit/reject it, or forward it to the next handler in line.

In simple words:
Line up sequential processing steps—like authentication, rate limiting, and schema validation—so a request flows down the chain until a step handles/rejects it or all steps succeed.

---

### 1. Real-Life Example: API Request Pipeline / Expense Approval Chain

Think about an incoming HTTP API request:
1. **AuthHandler:** Checks whether the token is valid (rejects `401 Unauthorized` if not).
2. **RateLimitHandler:** Checks whether the caller exceeded burst quota (rejects `429 Too Many Requests` if exceeded).
3. **PayloadHandler:** Validates required fields before reaching the controller.

Each handler has one focused check and forwards valid requests to `next`.

---

### 2. How Chain of Responsibility Works in C++

Let's implement a `RequestContext` and a chain of `RequestHandler`s (`AuthHandler` $\rightarrow$ `RateLimitHandler`).

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

struct ApiRequest {
    string token;
    int requestsThisMinute;
    string path;
};

class RequestHandler {
protected:
    unique_ptr<RequestHandler> next;

    bool passToNext(const ApiRequest& req) const {
        if (next) {
            return next->handle(req);
        }
        return true;
    }

public:
    void setNext(unique_ptr<RequestHandler> nextHandler) {
        next = move(nextHandler);
    }

    virtual bool handle(const ApiRequest& req) const = 0;
    virtual ~RequestHandler() = default;
};

class AuthHandler : public RequestHandler {
public:
    bool handle(const ApiRequest& req) const override {
        if (req.token.empty()) {
            cout << "[AuthHandler] Rejected request to " << req.path << " (missing token)\n";
            return false;
        }
        return passToNext(req);
    }
};

class RateLimitHandler : public RequestHandler {
private:
    int maxPerMinute;

public:
    explicit RateLimitHandler(int limit) : maxPerMinute(limit) {}

    bool handle(const ApiRequest& req) const override {
        if (req.requestsThisMinute > maxPerMinute) {
            cout << "[RateLimitHandler] Rejected request to " << req.path << " (rate limit exceeded)\n";
            return false;
        }
        return passToNext(req);
    }
};

int main() {
    auto auth = make_unique<AuthHandler>();
    auto rateLimit = make_unique<RateLimitHandler>(60);
    auth->setNext(move(rateLimit));

    ApiRequest validReq{"tok_abc123", 12, "/v1/orders"};
    ApiRequest unauthReq{"", 5, "/v1/orders"};

    cout << "Valid request passed?   " << (auth->handle(validReq) ? "Yes" : "No") << "\n";
    cout << "Unauth request passed?  " << (auth->handle(unauthReq) ? "Yes" : "No") << "\n";

    return 0;
}
```

**Output:**
```text
Valid request passed?   Yes
Unauth request passed?  No
```

---

### 3. Understand the Important Parts

#### A. Clear Termination Guarantee
Always decide whether a request that reaches the end of the chain without rejection is considered **accepted** (common in validation/middleware pipelines) or requires **explicit handling** by at least one handler (common in support/approval routing).

#### B. Easy Reordering & Composition
Because handlers link through `setNext()`, you can reorder checks or insert a new filter without rewriting every handler.

---

### 4. What Happens Internally?

```text
ApiRequest
  └── AuthHandler::handle()
        ├── invalid token ──► stops & returns false
        └── valid token   ──► passToNext() ──► RateLimitHandler::handle()
                                                   ├── over limit ──► stops & returns false
                                                   └── within limit ──► passes / succeeds
```

---

### 5. Chain of Responsibility vs. Hardcoded Pipeline

| Aspect | Chain of Responsibility | Hardcoded Sequential Checks |
| :--- | :--- | :--- |
| **Step Ordering / Composition** | Configurable at runtime via `setNext()` | Fixed inside one method body |
| **Adding a New Filter** | Add a new `RequestHandler` subclass and link it | Edit the pipeline method directly |
| **Traceability** | Can get harder to trace if chains become long/dynamic | Immediate top-to-bottom view in one function |

---

### 6. Interview Answer

> *"The Chain of Responsibility pattern routes a request through a sequence of handlers where each handler either processes/validates it, short-circuits on failure, or forwards it to the next handler. It fits request middleware, validation pipelines, and tiered approval flows cleanly, though I keep chains short and clear so control flow stays easy to trace."*

**The Key Idea:** Break sequential checks or handling steps into composable links that can short-circuit or forward cleanly.
