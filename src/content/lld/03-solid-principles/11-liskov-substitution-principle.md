---
title: Liskov Substitution Principle
order: 1011
difficulty: Intermediate
tags: [lld, cpp, solid, lsp, inheritance, contracts]
subsection: "LLD - SOLID Principles"
---

# SOLID Principle: Liskov Substitution Principle (LSP)

**"Subtypes must be substitutable for their base type without altering the correctness of the program."**

In simple words:
If a function works with a base class `Base`, replacing it with a derived class `Derived` must keep the program behaving as expected—not throw `"Not supported"` exceptions, silently do nothing, or break invariants callers rely on.

---

### 1. Real-Life Example: Read-Only vs. Writable Documents

Suppose a document editor exposes a `Document` abstraction with `write(text)` and `getContent()`. If a `ReadOnlyTemplate` inherits from `Document` and throws an exception or silently ignores `write(text)`, any caller that saves edits to a `Document` will unexpectedly fail or lose data. A true subtype must honor the contract promised by its base type.

---

### 2. How LSP Works in C++

Let's model a `PaymentMethod` contract where only refundable payment instruments inherit from `RefundablePayment`, keeping non-refundable instruments honest without throwing runtime exceptions.

```cpp
#include <iostream>
#include <string>
using namespace std;

class PaymentMethod {
public:
    virtual bool pay(double amount) = 0;
    virtual ~PaymentMethod() = default;
};

class RefundablePayment : public PaymentMethod {
public:
    virtual bool refund(const string& txId, double amount) = 0;
};

class CardPayment : public RefundablePayment {
public:
    bool pay(double amount) override {
        cout << "[Card] Charged Rs. " << amount << "\n";
        return true;
    }

    bool refund(const string& txId, double amount) override {
        cout << "[Card] Refunded Rs. " << amount << " for " << txId << "\n";
        return true;
    }
};

// Promotional/voucher pass cannot be refunded: does not inherit RefundablePayment
class PromoVoucherPayment : public PaymentMethod {
public:
    bool pay(double amount) override {
        cout << "[Voucher] Applied Rs. " << amount << " promo credit\n";
        return true;
    }
};

void settleOrder(PaymentMethod& method, double amount) {
    method.pay(amount);
}

void processRefund(RefundablePayment& method, const string& txId, double amount) {
    method.refund(txId, amount);
}

int main() {
    CardPayment card;
    PromoVoucherPayment voucher;

    settleOrder(card, 1500.0);
    settleOrder(voucher, 300.0);
    processRefund(card, "TX-900", 1500.0);

    return 0;
}
```

**Output:**
```text
[Card] Charged Rs. 1500
[Voucher] Applied Rs. 300 promo credit
[Card] Refunded Rs. 1500 for TX-900
```

---

### 3. Understand the Important Parts

#### A. Behavioral Subtyping > Syntactic Inheritance
Compiling with `class Derived : public Base` only checks signatures—LSP checks **semantics, preconditions, postconditions, and invariants**. A derived class must never **strengthen preconditions** (e.g., demanding extra constraints the base didn't require) or **weaken postconditions** (failing to deliver guarantees the base promised).

#### B. Classic Warning Signs of an LSP Violation
- Overriding a method to throw `"UnsupportedOperationException"` or `"Not implemented"`.
- Silently ignoring a call where the base promises a state change (such as `Square::setWidth()` breaking a `Rectangle` caller that expects `setWidth(5); setHeight(10);` to give area `50`, or `Penguin` inheriting `Bird::fly()` and throwing).

---

### 4. What Happens Internally?

```text
Caller expecting PaymentMethod:
  settleOrder(method, amount) ──► works identically for CardPayment & PromoVoucherPayment

Caller expecting RefundablePayment:
  processRefund(method, txId, amount) ──► statically restricted to RefundablePayment subtypes
                                          (PromoVoucherPayment cannot be passed by mistake)
```

---

### 5. LSP vs. OCP

| Principle | Primary Question Answered | Focus |
| :--- | :--- | :--- |
| **OCP** | Can I add new types without editing existing caller code? | Extensibility via abstractions |
| **LSP** | Will every subtype honor the base type's behavioral contract when substituted? | Behavioral correctness & substitutability |

---

### 6. Interview Answer

> *"The Liskov Substitution Principle states that subtypes must be substitutable for their base types without breaking program correctness. If a subclass throws 'not supported' errors, silently no-ops expected guarantees, or breaks base-class invariants like Rectangle's independent width and height, it violates LSP—which we fix by refining the abstraction hierarchy or using composition."*

**The Key Idea:** If a subtype cannot fulfill a base method's contract, separate the capability into its own interface or composition rather than faking support.
