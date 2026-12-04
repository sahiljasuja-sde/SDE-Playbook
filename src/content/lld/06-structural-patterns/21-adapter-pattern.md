---
title: Adapter Pattern
order: 1021
difficulty: Beginner
tags: [lld, cpp, design-patterns, structural, adapter, wrapper]
subsection: "LLD - Structural Design Patterns"
---

# Structural Pattern: Adapter

**Adapter** converts the interface of an existing class ("Adaptee") into another interface expected by a client ("Target") so incompatible interfaces can work together without modifying the existing class.

In simple words:
Put a translation plug between a socket and a device that have different pin shapes so they connect cleanly.

---

### 1. Real-Life Example: Legacy Metrics Exporter vs. New Telemetry Interface

Suppose your application expects a `TelemetrySink` interface with `recordMetric(name, value)`, while a third-party or legacy library exposes `LegacyStatsClient::pushCounter(metricKey, countValue)` with different method names and parameter ordering. An **Adapter** wraps `LegacyStatsClient` and translates calls into `recordMetric()`.

---

### 2. How Adapter Works in C++

Let's implement an object adapter (`LegacyStatsAdapter`) holding a reference/pointer to `LegacyStatsClient` and translating calls to `TelemetrySink`.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Target interface expected by application code
class TelemetrySink {
public:
    virtual void recordMetric(const string& name, double value) = 0;
    virtual ~TelemetrySink() = default;
};

// Incompatible existing class (Adaptee)
class LegacyStatsClient {
public:
    void pushCounter(double countValue, const string& metricKey) {
        cout << "[LegacyStats] Counter '" << metricKey << "' = " << countValue << "\n";
    }
};

// Adapter translating TelemetrySink -> LegacyStatsClient
class LegacyStatsAdapter : public TelemetrySink {
private:
    LegacyStatsClient& adaptee;

public:
    explicit LegacyStatsAdapter(LegacyStatsClient& client) : adaptee(client) {}

    void recordMetric(const string& name, double value) override {
        // Adapts method name and reverses parameter order
        adaptee.pushCounter(value, name);
    }
};

void publishLatency(TelemetrySink& sink, double ms) {
    sink.recordMetric("request_latency_ms", ms);
}

int main() {
    LegacyStatsClient legacyClient;
    LegacyStatsAdapter adapter(legacyClient);

    publishLatency(adapter, 42.5);
    return 0;
}
```

**Output:**
```text
[LegacyStats] Counter 'request_latency_ms' = 42.5
```

---

### 3. Understand the Important Parts

#### A. Object Adapter (Composition) vs. Class Adapter (Multiple Inheritance)
- **Object Adapter** holds a member pointer/reference to the adaptee and delegates calls—allowing adaptation of existing instances and avoiding multiple-inheritance complexity.
- **Class Adapter** inherits publicly from the target interface and privately/publicly from the adaptee, which is less flexible at runtime.

#### B. Adapter vs. Decorator vs. Facade
- **Adapter** changes an *incompatible interface* into an expected one.
- **Decorator** keeps the *same* interface while layering extra behavior around an object.
- **Facade** provides a *simplified high-level entry point* over a subsystem of multiple classes.

---

### 4. What Happens Internally?

```text
Client: publishLatency(TelemetrySink& sink, 42.5)
  ──► sink.recordMetric("request_latency_ms", 42.5)   [Target call]
        ──► LegacyStatsAdapter::recordMetric(...)
              ──► adaptee.pushCounter(42.5, "request_latency_ms")  [Adaptee call]
```

---

### 5. Structural Pattern Quick Contrast

| Pattern | Main Purpose | Interface Shape |
| :--- | :--- | :--- |
| **Adapter** | Bridge two incompatible interfaces | Translates one interface into another |
| **Decorator** | Add responsibilities dynamically | Preserves and wraps the same interface |
| **Facade** | Simplify complex subsystem calls | Exposes a clean, higher-level entry point |

---

### 6. Interview Answer

> *"The Adapter pattern converts an existing class's incompatible interface into the interface a client expects without modifying the existing class. In C++, I typically use an object adapter—wrapping the adaptee by reference or pointer and translating method names and argument orders inside the overridden target methods."*

**The Key Idea:** Adapter bridges incompatible interfaces without changing the underlying adaptee.
