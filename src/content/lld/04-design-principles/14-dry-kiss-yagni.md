---
title: DRY, KISS, and YAGNI
order: 1014
difficulty: Beginner
tags: [lld, cpp, dry, kiss, yagni, clean-code]
subsection: "LLD - Everyday Design Principles"
---

# Pragmatic LLD Principles: DRY, KISS, and YAGNI

Alongside SOLID, three everyday engineering principles keep Low-Level Designs clean, readable, and realistic under interview time constraints:
- **DRY (Don't Repeat Yourself):** Every piece of business knowledge or logic should have a single, authoritative source of truth.
- **KISS (Keep It Simple, Stupid):** Prefer the simplest design that clearly and correctly solves the problem—avoid pattern dumping or over-abstraction.
- **YAGNI (You Aren't Gonna Need It):** Do not build speculative features or frameworks for requirements that aren't actually needed.

In simple words:
- **DRY:** Don't duplicate the same rule in five places.
- **KISS:** Don't build a rocket ship to cross the street.
- **YAGNI:** Don't build a warp drive until someone asks for interstellar travel.

---

### 1. Real-Life Example: Shipping Fee Calculator

Suppose a store calculates shipping cost as `weightKg * 50.0` in three places (`Checkout`, `CartPreview`, `Invoice`)—that violates **DRY** if the per-kg rate changes. However, if the requirement is simply a flat weight rate today, introducing a `ShippingStrategyFactory`, `RateProviderRegistry`, and `CronScheduleOptimizer` for unrequested future rules violates both **KISS** and **YAGNI**.

---

### 2. How DRY, KISS, and YAGNI Work in C++

Let's show a clean, focused implementation that keeps a single authoritative rule (**DRY**), avoids over-engineering (**KISS**), and omits unrequested scheduling/tier frameworks (**YAGNI**).

```cpp
#include <iostream>
#include <stdexcept>
using namespace std;

class ShippingCalculator {
private:
    static constexpr double RATE_PER_KG = 50.0; // Single source of truth (DRY)

public:
    // Simple, direct function matching current requirements (KISS & YAGNI)
    double calculateFee(double weightKg) const {
        if (weightKg < 0.0) {
            throw invalid_argument("Weight cannot be negative.");
        }
        return weightKg * RATE_PER_KG;
    }
};

int main() {
    ShippingCalculator calc;

    double cartWeight = 2.5;
    double cartFee = calc.calculateFee(cartWeight);
    double invoiceFee = calc.calculateFee(cartWeight); // Reuses single authoritative rule

    cout << "Cart shipping fee: Rs. " << cartFee << "\n";
    cout << "Invoice shipping fee: Rs. " << invoiceFee << "\n";

    return 0;
}
```

**Output:**
```text
Cart shipping fee: Rs. 125
Invoice shipping fee: Rs. 125
```

---

### 3. Understand the Important Parts

#### A. DRY Is About Knowledge, Not Identical Lines of Code
Two functions with similar-looking code that represent **two unrelated business concepts** (e.g., calculating a tax rate vs. calculating a distance surcharge) should *not* be forcibly merged if their rules evolve independently. DRY targets **duplicated domain knowledge**.

#### B. KISS and YAGNI Prevent Over-Engineering in Interviews
Interviewers penalize "pattern dumping"—forcing five design patterns onto a straightforward problem. Start with clean classes and clear methods, and introduce patterns only where real variation or complexity exists.

---

### 4. What Happens Internally?

```text
Requirement Change ("per-kg rate changes to Rs. 60"):
  DRY compliant   ──► Update RATE_PER_KG in ONE place; all callers stay consistent.
  KISS & YAGNI    ──► No unused factories, schedulers, or speculative abstractions to maintain.
```

---

### 5. DRY vs. KISS vs. YAGNI

| Principle | Core Rule | Typical Smell When Violated |
| :--- | :--- | :--- |
| **DRY** | Single authoritative source for a business rule | Copy-pasted validation or pricing math across classes |
| **KISS** | Simplest clear structure that solves the problem | 12 classes/interfaces for a basic check or entity |
| **YAGNI** | Don't build unrequested speculative features | "Just in case" plugin engines or unused subsystems |

---

### 6. Interview Answer

> *"I use DRY to keep business rules in one authoritative place, KISS to keep classes and abstractions proportional to actual complexity, and YAGNI to avoid building speculative features not asked for in the requirements. Together, they stop me from both duplicating logic and over-engineering designs in interviews."*

**The Key Idea:** Keep rules in one place (DRY), keep the design clean and straightforward (KISS), and don't build speculative extras (YAGNI).
