---
title: Strategy Pattern
order: 1025
difficulty: Beginner
tags: [lld, cpp, design-patterns, behavioral, strategy, polymorphism]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Pattern: Strategy

**Strategy** defines a family of interchangeable algorithms, encapsulates each one inside its own class behind a common interface, and makes them **swappable at runtime** independently of the context that uses them.

In simple words:
Extract each algorithm variant (`SortByPrice`, `SortByRating`, `SortByDistance`) into its own strategy class so the context (`SearchService`) can switch algorithms dynamically without `if/else` sprawl.

---

### 1. Real-Life Example: Navigation Route Planner

When planning a trip in a map app, the destination and origin stay the same, but the routing algorithm can switch dynamically:
- **Fastest Route** (minimizes travel time)
- **Shortest Distance** (minimizes kilometers)
- **Toll-Free Route** (avoids toll plazas)

Switching from "Fastest" to "Toll-Free" swaps the routing strategy without rewriting the map screen or trip state.

---

### 2. How Strategy Works in C++

Let's implement a `PricingStrategy` interface with `StandardPricing` and `PeakSurgePricing` strategies injected into `RideEstimator`.

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

// Strategy Interface
class PricingStrategy {
public:
    virtual double estimateFare(double distanceKm, double baseFare) const = 0;
    virtual string label() const = 0;
    virtual ~PricingStrategy() = default;
};

// Concrete Strategy 1: Standard
class StandardPricing : public PricingStrategy {
public:
    double estimateFare(double distanceKm, double baseFare) const override {
        return baseFare + distanceKm * 12.0;
    }
    string label() const override { return "Standard"; }
};

// Concrete Strategy 2: Peak Surge (1.5x per-km rate)
class PeakSurgePricing : public PricingStrategy {
public:
    double estimateFare(double distanceKm, double baseFare) const override {
        return baseFare + distanceKm * 12.0 * 1.5;
    }
    string label() const override { return "Peak Surge (1.5x)"; }
};

// Context holding a swappable Strategy
class RideEstimator {
private:
    unique_ptr<PricingStrategy> strategy;

public:
    explicit RideEstimator(unique_ptr<PricingStrategy> initialStrategy)
        : strategy(move(initialStrategy)) {}

    void setStrategy(unique_ptr<PricingStrategy> newStrategy) {
        strategy = move(newStrategy);
    }

    double calculate(double distanceKm, double baseFare) const {
        double fare = strategy->estimateFare(distanceKm, baseFare);
        cout << "[" << strategy->label() << "] " << distanceKm
             << " km -> Rs. " << fare << "\n";
        return fare;
    }
};

int main() {
    RideEstimator estimator(make_unique<StandardPricing>());
    estimator.calculate(10.0, 40.0);

    estimator.setStrategy(make_unique<PeakSurgePricing>());
    estimator.calculate(10.0, 40.0);

    return 0;
}
```

**Output:**
```text
[Standard] 10 km -> Rs. 160
[Peak Surge (1.5x)] 10 km -> Rs. 220
```

---

### 3. Understand the Important Parts

#### A. Strategy vs. State
Both delegate work to an object behind a polymorphic interface, but:
- **Strategy** is typically chosen or swapped by the caller/context to select *how* an algorithm runs (e.g., sorting or pricing policy), and strategies are often stateless or stateless-friendly.
- **State** represents internal *lifecycle states* of an object where transitions happen based on events and valid transitions depend on the current state.

#### B. Keep Small Fixed Algorithms Simple
If there are only two trivial lines and no expected growth, a simple function or lambda can be cleaner than creating a full class hierarchy (KISS/YAGNI).

---

### 4. What Happens Internally?

```text
RideEstimator (Context)
  └── strategy ──► <<interface>> PricingStrategy
                       ├── StandardPricing
                       └── PeakSurgePricing   [Swapped at runtime via setStrategy()]
```

---

### 5. Strategy vs. State

| Dimension | Strategy | State |
| :--- | :--- | :--- |
| **Core Purpose** | Interchangeable algorithms / policies | Lifecycle state & allowed state transitions |
| **Who Triggers Change** | Caller / configuration / context policy | Internal events & current state rules |
| **Statefulness** | Often stateless or pure calculation | Carries state-specific behavior & transition logic |

---

### 6. Interview Answer

> *"The Strategy pattern encapsulates a family of interchangeable algorithms behind a common interface so a context class can switch behavior at runtime without growing conditional branches. It aligns directly with the Open/Closed Principle and differs from State in that Strategy selects an algorithm variant whereas State models lifecycle behavior and transitions."*

**The Key Idea:** Encapsulate interchangeable algorithms behind an interface so behavior can vary cleanly at runtime.
