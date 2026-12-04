---
title: Single Responsibility Principle
order: 1009
difficulty: Beginner
tags: [lld, cpp, solid, srp, cohesion, coupling]
subsection: "LLD - SOLID Principles"
---

# SOLID Principle: Single Responsibility Principle (SRP)

**"A class should have one, and only one, reason to change."**

In simple words:
Each class should own **one coherent area of responsibility**—not mix business rules, database persistence, formatting/reporting, and notifications inside a single "God class."

---

### 1. Real-Life Example: Restaurant Kitchen Roles

In a well-run restaurant kitchen:
- The **Chef** cooks dishes according to recipes.
- The **Billing Clerk** generates the itemized bill.
- The **Delivery Rider** transports the packed order to the customer.

If one person cooked food, calculated taxes, printed receipts, and rode a scooter to deliver orders, a change to tax rules or delivery routing would disrupt the entire kitchen workflow. Separating roles keeps each person focused and easy to replace.

---

### 2. How SRP Works in C++

Let's compare a **God Class (`InvoiceManager`)** that violates SRP against **cohesive classes** separated by responsibility.

```cpp
#include <iostream>
#include <string>
using namespace std;

// SRP COMPLIANT: Separated into focused responsibilities

class Invoice {
private:
    string invoiceId;
    double subtotal;
    double taxRate;

public:
    Invoice(const string& id, double amount, double tax)
        : invoiceId(id), subtotal(amount), taxRate(tax) {}

    double calculateTotal() const {
        return subtotal * (1.0 + taxRate);
    }

    const string& getId() const { return invoiceId; }
};

class InvoiceRepository {
public:
    void save(const Invoice& invoice) const {
        cout << "[DB] Persisted invoice " << invoice.getId()
             << " (Total: Rs. " << invoice.calculateTotal() << ")\n";
    }
};

class InvoicePrinter {
public:
    void printText(const Invoice& invoice) const {
        cout << "=== INVOICE #" << invoice.getId()
             << " | Amount Due: Rs. " << invoice.calculateTotal() << " ===\n";
    }
};

int main() {
    Invoice inv("INV-2026-01", 1000.0, 0.18);
    InvoiceRepository repo;
    InvoicePrinter printer;

    printer.printText(inv);
    repo.save(inv);

    return 0;
}
```

**Output:**
```text
=== INVOICE #INV-2026-01 | Amount Due: Rs. 1180 ===
[DB] Persisted invoice INV-2026-01 (Total: Rs. 1180)
```

---

### 3. Understand the Important Parts

#### A. "One Reason to Change" $\neq$ "Only One Method"
`Invoice` can have `getId()`, `getSubtotal()`, `getTaxRate()`, and `calculateTotal()`—multiple methods all serving **one cohesive responsibility** (invoice data and total calculation). SRP does *not* mean one class per method.

#### B. Avoid Splitting Into Trivial Single-Method Wrappers
Creating 15 tiny classes with one line each harms readability without adding real boundaries. Split along **distinct actors or reasons to change** (pricing/domain rules vs. storage vs. rendering vs. notifications).

---

### 4. What Happens Internally?

```text
SRP Violation (God Class):
  InvoiceManager ──► calculates total + saves to SQL + prints PDF + emails user
  (Any change to DB, PDF layout, or email touches the same class)

SRP Compliant (Cohesive Modules):
  Invoice           ──► domain data & total calculation
  InvoiceRepository ──► persistence concern
  InvoicePrinter    ──► formatting / output concern
```

---

### 5. SRP Impact on Design Quality

| Quality Attribute | Effect of SRP |
| :--- | :--- |
| **Cohesion** | **High:** Methods inside each class belong together around one clear purpose. |
| **Coupling** | **Low:** Domain logic doesn't pull database or UI/print dependencies into every caller. |
| **Testability** | **Easy:** You can unit-test `Invoice::calculateTotal()` without spinning up a database or printer. |
| **Change Blast Radius** | **Small:** Switching storage or report format touches only that specific class. |

---

### 6. Interview Answer

> *"The Single Responsibility Principle states that a class should have one, and only one, reason to change—meaning it owns one coherent responsibility rather than mixing unrelated concerns like business logic, persistence, and notifications. It increases cohesion, lowers coupling, and keeps changes isolated to the relevant module."*

**The Key Idea:** SRP is about **one coherent responsibility / reason to change**, not a limit on the number of methods in a class.
