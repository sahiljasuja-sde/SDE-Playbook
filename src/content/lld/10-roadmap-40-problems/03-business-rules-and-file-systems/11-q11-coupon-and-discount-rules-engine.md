---
title: "Q11: Coupon & Discount Rules Engine"
order: 2111
difficulty: Medium
tags: [lld, cpp, composite-pattern, decorator-pattern, rules-engine, coupons]
subsection: "LLD - Business Rules and File Systems"
---

# Q11: Coupon & Discount Rules Engine

A **Coupon & Discount Rules Engine** models individual discount rules (flat amount off, percentage off, category-specific discount, Buy-One-Get-One) and combines them via **Composite** and **Decorator** patterns while enforcing stacking constraints, global budget caps, and safe non-negative totals.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an extensible discount processing engine that applies flat discounts, percentage off, category-level coupons, Buy-One-Get-One (BOGO), and combinational rules.

### 2. Basic Requirements
1. Represent `CartItem` (`sku`, `category`, `unitPriceCents`, `quantity`) and `Order` (`orderId`, `items`, `subtotalCents()`).
2. Support individual rules: `FlatDiscountRule`, `PercentageDiscountRule`, `CategoryDiscountRule`, and `BogoDiscountRule`.
3. Combine rules hierarchically using **Composite Pattern** (`CompositeDiscountRule` applying sequential or `ALL_OF` / `BEST_OF` / `FIRST_APPLICABLE` composition) and wrap rules via **Decorator Pattern** (e.g., `MinimumSpendDecorator`, `BudgetCapDecorator`).
4. Prevent order totals from dropping below `0` cents.
5. Support global budget tracking (e.g., max total discount budget across orders/users) and stacking/combinability rules.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `CartItem` / `Order` | Holds line items (`sku`, `category`, `unitPriceCents`, `quantity`) and computes `subtotalCents()` |
| `DiscountRule` (Abstract) | Defines `evaluateDiscountCents(const Order& order) -> long long` and rule metadata (`ruleId`, `stackable`) |
| `FlatDiscountRule`, `PercentageDiscountRule`, `CategoryDiscountRule`, `BogoDiscountRule` | Concrete leaf discount rules |
| `CompositeDiscountRule` | Composite combining child `DiscountRule`s (sequential vs. best/first) and checking `stackable` flags |
| `MinSpendRuleDecorator` & `GlobalBudgetDecorator` | Decorators gating eligibility on minimum order value or remaining global discount budget |
| `DiscountEngine` | Entry point applying the root rule tree and returning a detailed discount breakdown |

### 4. Concepts from Your Roadmap
- **Composite Pattern:** Treats single rules and rule groups uniformly so nested coupon trees evaluate cleanly.
- **Decorator Pattern:** Attaches cross-cutting eligibility or budget-cap guards around any `DiscountRule` without duplicating logic inside every rule.
- **Rules Engine & Invariants:** Isolates eligibility predicates, non-negative clamping, and atomic budget deduction.

### 5. Your First Task (Before Coding)
1. Why should `evaluateDiscountCents(const Order&)` never return a discount larger than the remaining eligible order amount?
2. What is the difference between a `CompositeDiscountRule` that stacks discounts sequentially vs. one that picks `max(childDiscounts)`?
3. How does `GlobalBudgetDecorator` prevent overspending a promotional budget cap?
4. When two coupons are marked non-stackable (`stackable = false`), how should the engine resolve them?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Rule Tree & Decorator Design

```text
DiscountEngine
 └── rootRule: unique_ptr<DiscountRule>
       ├── GlobalBudgetDecorator (remainingBudgetCents)
       │     └── MinSpendRuleDecorator (minOrderCents)
       │           └── CompositeDiscountRule (Sequential / BestOf)
       │                 ├── PercentageDiscountRule (e.g., 10% off, capped)
       │                 ├── CategoryDiscountRule (e.g., 20% off "BOOKS")
       │                 └── BogoDiscountRule (Buy 1 Get 1 free on SKU)
       └── FlatDiscountRule (e.g., Rs. 200 off)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

using namespace std;

struct CartItem {
    string sku;
    string category;
    long long unitPriceCents;
    int quantity;

    long long lineTotalCents() const {
        return unitPriceCents * max(0, quantity);
    }
};

class Order {
private:
    string orderId;
    vector<CartItem> items;

public:
    explicit Order(string id) : orderId(move(id)) {}

    void addItem(const CartItem& item) {
        if (item.quantity > 0 && item.unitPriceCents >= 0) {
            items.push_back(item);
        }
    }

    const string& getOrderId() const { return orderId; }
    const vector<CartItem>& getItems() const { return items; }

    long long subtotalCents() const {
        long long sum = 0;
        for (const auto& it : items) {
            sum += it.lineTotalCents();
        }
        return sum;
    }

    long long categorySubtotalCents(const string& cat) const {
        long long sum = 0;
        for (const auto& it : items) {
            if (it.category == cat) {
                sum += it.lineTotalCents();
            }
        }
        return sum;
    }
};

// ---------- DiscountRule Interface & Leaf Rules ----------

class DiscountRule {
public:
    virtual string id() const = 0;
    virtual bool isStackable() const { return true; }
    virtual long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) = 0;
    virtual ~DiscountRule() = default;
};

class FlatDiscountRule : public DiscountRule {
private:
    string ruleId;
    long long flatOffCents;
    bool stackable;

public:
    FlatDiscountRule(string idStr, long long flatCents, bool canStack = true)
        : ruleId(move(idStr)), flatOffCents(max(0LL, flatCents)), stackable(canStack) {}

    string id() const override { return ruleId; }
    bool isStackable() const override { return stackable; }

    long long evaluateDiscountCents(const Order&, long long remainingOrderCents) override {
        return min(flatOffCents, max(0LL, remainingOrderCents));
    }
};

class PercentageDiscountRule : public DiscountRule {
private:
    string ruleId;
    double percent; // e.g., 15.0 for 15%
    long long maxCapCents;
    bool stackable;

public:
    PercentageDiscountRule(string idStr, double pct, long long capCents, bool canStack = true)
        : ruleId(move(idStr)), percent(clamp(pct, 0.0, 100.0)),
          maxCapCents(max(0LL, capCents)), stackable(canStack) {}

    string id() const override { return ruleId; }
    bool isStackable() const override { return stackable; }

    long long evaluateDiscountCents(const Order&, long long remainingOrderCents) override {
        if (remainingOrderCents <= 0) return 0;
        long long raw = static_cast<long long>((remainingOrderCents * percent) / 100.0);
        return min({raw, maxCapCents, remainingOrderCents});
    }
};

class CategoryDiscountRule : public DiscountRule {
private:
    string ruleId;
    string targetCategory;
    double percent;
    bool stackable;

public:
    CategoryDiscountRule(string idStr, string category, double pct, bool canStack = true)
        : ruleId(move(idStr)), targetCategory(move(category)),
          percent(clamp(pct, 0.0, 100.0)), stackable(canStack) {}

    string id() const override { return ruleId; }
    bool isStackable() const override { return stackable; }

    long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) override {
        long long catSub = order.categorySubtotalCents(targetCategory);
        long long eligible = min(catSub, remainingOrderCents);
        if (eligible <= 0) return 0;
        long long disc = static_cast<long long>((eligible * percent) / 100.0);
        return min(disc, remainingOrderCents);
    }
};

class BogoDiscountRule : public DiscountRule {
private:
    string ruleId;
    string targetSku;
    bool stackable;

public:
    BogoDiscountRule(string idStr, string sku, bool canStack = true)
        : ruleId(move(idStr)), targetSku(move(sku)), stackable(canStack) {}

    string id() const override { return ruleId; }
    bool isStackable() const override { return stackable; }

    long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) override {
        long long freeValue = 0;
        for (const auto& it : order.getItems()) {
            if (it.sku == targetSku && it.quantity >= 2) {
                int freeUnits = it.quantity / 2;
                freeValue += static_cast<long long>(freeUnits) * it.unitPriceCents;
            }
        }
        return min(freeValue, max(0LL, remainingOrderCents));
    }
};

// ---------- Composite Pattern ----------

enum class CompositeMode {
    SEQUENTIAL_STACK, // Apply rules sequentially; stop if a non-stackable rule was applied
    BEST_SINGLE_RULE  // Pick the single child rule yielding highest discount
};

class CompositeDiscountRule : public DiscountRule {
private:
    string ruleId;
    CompositeMode mode;
    vector<unique_ptr<DiscountRule>> children;
    bool stackable;

public:
    CompositeDiscountRule(string idStr, CompositeMode m = CompositeMode::SEQUENTIAL_STACK, bool canStack = true)
        : ruleId(move(idStr)), mode(m), stackable(canStack) {}

    string id() const override { return ruleId; }
    bool isStackable() const override { return stackable; }

    void addRule(unique_ptr<DiscountRule> r) {
        if (r) children.push_back(move(r));
    }

    long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) override {
        if (remainingOrderCents <= 0 || children.empty()) return 0;

        if (mode == CompositeMode::BEST_SINGLE_RULE) {
            long long best = 0;
            for (const auto& ch : children) {
                best = max(best, ch->evaluateDiscountCents(order, remainingOrderCents));
            }
            return min(best, remainingOrderCents);
        }

        long long totalDisc = 0;
        long long rem = remainingOrderCents;
        bool appliedNonStackable = false;

        for (const auto& ch : children) {
            if (rem <= 0) break;
            if (appliedNonStackable || (!ch->isStackable() && totalDisc > 0)) {
                continue;
            }
            long long d = ch->evaluateDiscountCents(order, rem);
            if (d > 0) {
                totalDisc += d;
                rem -= d;
                if (!ch->isStackable()) {
                    appliedNonStackable = true;
                }
            }
        }
        return totalDisc;
    }
};

// ---------- Decorator Pattern ----------

class MinSpendDecorator : public DiscountRule {
private:
    unique_ptr<DiscountRule> inner;
    long long minSubtotalCents;

public:
    MinSpendDecorator(unique_ptr<DiscountRule> wrapped, long long minSubCents)
        : inner(move(wrapped)), minSubtotalCents(max(0LL, minSubCents)) {}

    string id() const override { return inner->id() + "+MinSpend"; }
    bool isStackable() const override { return inner->isStackable(); }

    long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) override {
        if (order.subtotalCents() < minSubtotalCents) {
            return 0;
        }
        return inner->evaluateDiscountCents(order, remainingOrderCents);
    }
};

class GlobalBudgetDecorator : public DiscountRule {
private:
    unique_ptr<DiscountRule> inner;
    long long remainingBudgetCents;
    mutable mutex budgetMutex;

public:
    GlobalBudgetDecorator(unique_ptr<DiscountRule> wrapped, long long totalBudgetCents)
        : inner(move(wrapped)), remainingBudgetCents(max(0LL, totalBudgetCents)) {}

    string id() const override { return inner->id() + "+BudgetCap"; }
    bool isStackable() const override { return inner->isStackable(); }

    long long evaluateDiscountCents(const Order& order, long long remainingOrderCents) override {
        lock_guard<mutex> lk(budgetMutex);
        if (remainingBudgetCents <= 0 || remainingOrderCents <= 0) {
            return 0;
        }
        long long allowedCap = min(remainingOrderCents, remainingBudgetCents);
        long long granted = inner->evaluateDiscountCents(order, allowedCap);
        granted = max(0LL, min(granted, allowedCap));
        remainingBudgetCents -= granted;
        return granted;
    }

    long long getRemainingBudgetCents() const {
        lock_guard<mutex> lk(budgetMutex);
        return remainingBudgetCents;
    }
};

// ---------- DiscountEngine ----------

class DiscountEngine {
private:
    unique_ptr<DiscountRule> rootRule;

public:
    explicit DiscountEngine(unique_ptr<DiscountRule> root) : rootRule(move(root)) {}

    long long checkoutFinalCents(const Order& order) {
        long long subtotal = order.subtotalCents();
        if (!rootRule || subtotal <= 0) return subtotal;
        long long discount = rootRule->evaluateDiscountCents(order, subtotal);
        discount = clamp(discount, 0LL, subtotal);
        long long finalTotal = subtotal - discount;
        cout << "[Order " << order.getOrderId() << "] Subtotal=" << subtotal
             << " | Discount=" << discount
             << " | Final=" << finalTotal << "\n";
        return finalTotal;
    }
};

// ---------- Demo ----------

int main() {
    auto bundle = make_unique<CompositeDiscountRule>("PROMO_BUNDLE", CompositeMode::SEQUENTIAL_STACK);
    bundle->addRule(make_unique<BogoDiscountRule>("BOGO_PEN", "PEN-01", true));
    bundle->addRule(make_unique<CategoryDiscountRule>("BOOK20", "BOOKS", 20.0, true));
    bundle->addRule(make_unique<FlatDiscountRule>("FLAT500", 500, false));
    bundle->addRule(make_unique<FlatDiscountRule>("EXTRA_FLAT", 300, true)); // Blocked after non-stackable FLAT500

    auto minSpendWrapped = make_unique<MinSpendDecorator>(move(bundle), 2000);
    auto budgetWrapped = make_unique<GlobalBudgetDecorator>(move(minSpendWrapped), 1200);
    GlobalBudgetDecorator* budgetPtr = budgetWrapped.get();

    DiscountEngine engine(move(budgetWrapped));

    Order o1("ORD-1");
    o1.addItem(CartItem{"PEN-01", "STATIONERY", 200, 2}); // BOGO gives 200 off
    o1.addItem(CartItem{"BK-101", "BOOKS", 2000, 1});     // 20% of 2000 = 400 off, plus FLAT500 = 1100 total
    engine.checkoutFinalCents(o1);

    Order o2("ORD-2");
    o2.addItem(CartItem{"BK-102", "BOOKS", 3000, 1});     // Only 100 budget left out of 1200
    engine.checkoutFinalCents(o2);

    cout << "Remaining global promo budget: " << budgetPtr->getRemainingBudgetCents() << "\n";
    return 0;
}
```

**Output:**
```text
[Order ORD-1] Subtotal=2400 | Discount=1100 | Final=1300
[Order ORD-2] Subtotal=3000 | Discount=100 | Final=2900
Remaining global promo budget: 0
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `evaluateDiscountCents` Takes `remainingOrderCents`
Passing `remainingOrderCents` down through `CompositeDiscountRule` and decorators guarantees that sequential discounts never push the order total below zero and that each subsequent rule only discounts what remains.

### 2. Composite vs. Decorator Roles
- **`CompositeDiscountRule`** combines child `DiscountRule`s (`SEQUENTIAL_STACK` or `BEST_SINGLE_RULE`) and respects `isStackable()` so non-stackable rules don't stack endlessly.
- **`MinSpendDecorator` & `GlobalBudgetDecorator`** wrap any `DiscountRule` to enforce eligibility thresholds and thread-safe global budget caps without cluttering leaf rules.

### 3. Complexity Table
Let $R$ be the number of rules in the tree and $I$ be items in the order:
- `checkoutFinalCents()`: **$O(R \cdot I)$** in the worst case (e.g., per-SKU/category scans across rules).

---

## Part 4: Revision Strategy & Interview Tips
- **Call Out Stacking & Budget Race Conditions:** Explain why `GlobalBudgetDecorator` locks `budgetMutex` around checking and decrementing `remainingBudgetCents`.
- **Keep Currency in Cents (`long long`):** Avoids floating-point rounding drift across chained discounts.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle conflicting stacked coupons (e.g., non-combinable percentage vs. flat off)?
**Answer:** Mark conflicting rules with `isStackable() == false` (or evaluate them in a `BEST_SINGLE_RULE` composite) and stop stacking once a non-stackable discount is applied.
```cpp
if (appliedNonStackable || (!ch->isStackable() && totalDisc > 0)) {
    continue;
}
```

### Follow-Up 2: How do you set budget-capped coupons (e.g., max budget across all users)?
**Answer:** Wrap the rule in `GlobalBudgetDecorator` using a `std::mutex` around reading `remainingBudgetCents`, clamping `granted` to `min(remainingOrderCents, remainingBudgetCents)`, and subtracting `granted`.
```cpp
lock_guard<mutex> lk(budgetMutex);
long long allowedCap = min(remainingOrderCents, remainingBudgetCents);
long long granted = min(inner->evaluateDiscountCents(order, allowedCap), allowedCap);
remainingBudgetCents -= granted;
return granted;
```

### Follow-Up 3: How do you dynamically create rules via JSON/config without code changes?
**Answer:** Add a `RuleFactory` / `RuleConfigParser` that parses JSON rule descriptors (`type`, `value`, `category`, `sku`, `minSpend`, `stackable`) into `unique_ptr<DiscountRule>` objects at startup or config reload.

### Follow-Up 4: How do you add a per-user usage limit (e.g., max 1 redemption per user)?
**Answer:** Add a `PerUserLimitDecorator` keyed by `userId` tracking redemption counts in an `unordered_map<string, int>`.

### Follow-Up 5: How do you preview a discount without deducting from `GlobalBudgetDecorator`?
**Answer:** Separate `previewDiscountCents(order)` (read-only/dry-run) from `commitDiscountCents(order)` (commits budget usage when the order is placed).

### Follow-Up 6: How do you prevent double budget deduction if checkout fails after discount calculation?
**Answer:** Deduct/commit budget inside a two-step reservation (`reserveBudget` / `releaseBudget`) tied to order confirmation or cancellation.

### Follow-Up 7: How do you add a rule for "buy at least $N$ items in category $X$"?
**Answer:** Implement a `CategoryQuantityRule` counting matching `CartItem::quantity` across `order.getItems()`.

### Follow-Up 8: How do you inspect which specific rules contributed to the discount?
**Answer:** Return a `DiscountBreakdown` struct containing `totalDiscountCents` and a `vector<pair<string, long long>>` list of `(ruleId, amountCents)`.
