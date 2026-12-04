---
title: Builder Pattern
order: 1019
difficulty: Beginner
tags: [lld, cpp, design-patterns, creational, builder]
subsection: "LLD - Creational Design Patterns"
---

# Creational Pattern: Builder

**Builder** separates the step-by-step construction of a complex object from its final representation, allowing callers to configure required and optional fields fluently via method chaining before calling `build()`.

In simple words:
Instead of passing 8 positional arguments—or half of them as defaults/nulls—into one big constructor, set named properties step-by-step (`setTimeout(5000).setBody(...)`) and finish with `.build()`.

---

### 1. Real-Life Example: Customizing an Order / Query

Imagine configuring an outbound HTTP request or a search query:
- A URL or search index is **required**.
- Headers, timeout, retry count, body payload, or filters are **optional** and have sensible defaults.

A **Builder** makes every step readable by name and produces a complete object once `.build()` is called.

---

### 2. How Builder Works in C++

Let's implement an `HttpRequest` product with a fluent nested `Builder` and a `build()` method.

```cpp
#include <iostream>
#include <map>
#include <string>
using namespace std;

class HttpRequest {
private:
    string url;
    string method;
    int timeoutMs;
    string body;
    map<string, string> headers;

    // Private constructor: constructed via Builder::build()
    HttpRequest(const string& u, const string& m, int timeout,
                const string& reqBody, const map<string, string>& hdrs)
        : url(u), method(m), timeoutMs(timeout), body(reqBody), headers(hdrs) {}

public:
    void printSummary() const {
        cout << method << " " << url << " (timeout=" << timeoutMs << "ms)\n";
        for (const auto& [k, v] : headers) {
            cout << "  Header " << k << ": " << v << "\n";
        }
        if (!body.empty()) {
            cout << "  Body: " << body << "\n";
        }
    }

    class Builder {
    private:
        string url;
        string method = "GET";
        int timeoutMs = 3000;
        string body;
        map<string, string> headers;

    public:
        explicit Builder(const string& targetUrl) : url(targetUrl) {}

        Builder& setMethod(const string& m) {
            method = m;
            return *this;
        }

        Builder& setTimeoutMs(int ms) {
            timeoutMs = ms;
            return *this;
        }

        Builder& setBody(const string& b) {
            body = b;
            return *this;
        }

        Builder& addHeader(const string& key, const string& val) {
            headers[key] = val;
            return *this;
        }

        HttpRequest build() const {
            return HttpRequest(url, method, timeoutMs, body, headers);
        }
    };
};

int main() {
    HttpRequest req = HttpRequest::Builder("[https://api.example.com/v1/items](https://api.example.com/v1/items)")
                          .setMethod("POST")
                          .setTimeoutMs(1500)
                          .addHeader("Content-Type", "application/json")
                          .setBody(R"({"name":"Keyboard"})")
                          .build();

    req.printSummary();
    return 0;
}
```

**Output:**
```text
POST [https://api.example.com/v1/items](https://api.example.com/v1/items) (timeout=1500ms)
  Header Content-Type: application/json
  Body: {"name":"Keyboard"}
```

---

### 3. Understand the Important Parts

#### A. Returning `Builder&` (`*this`) Enables Fluent Chaining
Each setter mutates a field on the builder and returns `*this` so calls can chain cleanly until `.build()` constructs the final `HttpRequest`.

#### B. Optional Director Helper
If the exact same multi-step builder sequence is repeated across multiple places, you can extract a preset helper (a **Director**); for one-off configurations, calling the builder directly is cleaner.

---

### 4. What Happens Internally?

```text
HttpRequest::Builder(url)
  ──► .setMethod("POST")       ──┐
  ──► .setTimeoutMs(1500)    ──┼──► Accumulates configuration in Builder state
  ──► .addHeader(...)          ──┤
  ──► .setBody(...)            ──┘
  ──► .build()                 ──► Produces assembled HttpRequest instance
```

---

### 5. Builder vs. Telescoping Constructor vs. Factory

| Approach | Strengths | Limitations |
| :--- | :--- | :--- |
| **Telescoping Constructors** | Simple for 1–2 fields | Hard to read with many optional/same-typed parameters |
| **Builder** | Readable named steps, optional defaults, step-by-step assembly | Extra boilerplate for small/simple classes |
| **Factory** | Decides *which* product subtype to instantiate | Not designed for configuring many optional fields step-by-step |

---

### 6. Interview Answer

> *"The Builder pattern constructs a complex object step-by-step using fluent setters that return `*this` and a final `build()` step, avoiding telescoping constructors and unclear positional arguments. I use it when an object has several optional parameters or sensible defaults, and skip it for simple classes with only two or three fields."*

**The Key Idea:** Use Builder for step-by-step assembly of objects with many optional options—not for simple structs.
