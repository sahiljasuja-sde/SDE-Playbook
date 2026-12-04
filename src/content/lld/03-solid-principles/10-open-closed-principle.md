---
title: Open/Closed Principle
order: 1010
difficulty: Beginner
tags: [lld, cpp, solid, ocp, polymorphism, extensibility]
subsection: "LLD - SOLID Principles"
---

# SOLID Principle: Open/Closed Principle (OCP)

**"Software entities (classes, modules, functions) should be open for extension, but closed for modification."**

In simple words:
When a new variation or feature is added, you should be able to **add new code** rather than repeatedly editing existing, battle-tested code.

---

### 1. Real-Life Example: Power Strip / USB Hub

A modern power strip has standardized sockets:
- Today you plug in a **laptop charger** and a **desk lamp**.
- Tomorrow you buy a **phone fast-charger** or a **USB fan**.

You do **not** open up the power strip's wiring and solder new circuits every time you buy a new appliance—the strip's interface stays unchanged (**closed for modification**) while new devices plug into it (**open for extension**).

---

### 2. How OCP Works in C++

Instead of adding `else if (type == "NEW_TYPE")` branches inside a central calculator/processor, define an abstract interface and add a new subclass for each new variation.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Closed for modification once stable; open for extension via new subclasses
class DiscountStrategy {
public:
    virtual double apply(double originalPrice) const = 0;
    virtual string name() const = 0;
    virtual ~DiscountStrategy() = default;
};

class SeasonalDiscount : public DiscountStrategy {
public:
    double apply(double originalPrice) const override {
        return originalPrice * 0.90; // 10% off
    }
    string name() const override { return "Seasonal 10%"; }
};

class FestivalDiscount : public DiscountStrategy {
public:
    double apply(double originalPrice) const override {
        return originalPrice * 0.75; // 25% off
    }
    string name() const override { return "Festival 25%"; }
};

// Adding a new tier (e.g., VipDiscount) requires ZERO changes to CheckoutService
class CheckoutService {
public:
    double finalPrice(const DiscountStrategy& strategy, double basePrice) const {
        double discounted = strategy.apply(basePrice);
        cout << "[" << strategy.name() << "] Rs. " << basePrice
             << " -> Rs. " << discounted << "\n";
        return discounted;
    }
};

int main() {
    CheckoutService checkout;
    SeasonalDiscount seasonal;
    FestivalDiscount festival;

    checkout.finalPrice(seasonal, 2000.0);
    checkout.finalPrice(festival, 2000.0);

    return 0;
}
```

**Output:**
```text
[Seasonal 10%] Rs. 2000 -> Rs. 1800
[Festival 25%] Rs. 2000 -> Rs. 1500
```

---

### 3. Understand the Important Parts

#### A. OCP Does NOT Ban Bug Fixes or Every `if` Statement
Fixing a genuine bug in existing code is normal maintenance, and simple fixed checks (like `if (amount <= 0)`) do not need a class hierarchy. OCP targets **genuine points of recurring variation** (payment methods, discount rules, notification channels, sorting/routing policies).

#### B. Extensibility Without Re-Testing Untouched Branches
Because `CheckoutService` only calls `strategy.apply(basePrice)`, introducing a new `DiscountStrategy` subclass leaves `CheckoutService` and existing discount classes untouched.

---

### 4. What Happens Internally?

```text
Without OCP:
  CheckoutService::calculate() -> if (A) ... else if (B) ... [Must edit & retest on every new rule]

With OCP:
  CheckoutService ──► DiscountStrategy (pure virtual interface)
                         ▲              ▲
                         │              │ (New class added without editing existing code)
                SeasonalDiscount  FestivalDiscount  [NewVipDiscount]
```

---

### 5. Common Mistakes vs. Good OCP Practice

| Anti-Pattern / Misconception | OCP-Aligned Practice |
| :--- | :--- |
| Growing `if/else` or `switch` chains for every new variant | Polymorphic abstraction + concrete strategy/handler classes |
| Creating abstract factories/strategies for a single unchanging rule | Apply OCP only where variation is real or explicitly required |
| Believing OCP means "never touch a file again" | Means avoid *repeatedly modifying* core logic when adding new extensions |

---

### 6. Interview Answer

> *"The Open/Closed Principle says modules should be open for extension but closed for modification—so adding new behavior means writing new classes that implement an abstraction rather than repeatedly editing existing code. In C++, I use interfaces with pure virtual methods so high-level services stay unchanged as new variants are added."*

**The Key Idea:** Design stable abstractions around real variation points so new extensions plug in without modifying existing logic.
