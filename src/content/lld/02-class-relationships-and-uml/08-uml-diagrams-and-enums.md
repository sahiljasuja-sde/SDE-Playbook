---
title: UML Diagrams and State-Aware Enums
order: 1008
difficulty: Beginner
tags: [lld, cpp, uml, enums, state-machine, modeling]
subsection: "LLD - Class Relationships and UML"
---

# LLD Modeling: UML Diagrams and State-Aware Enums

In Low-Level Design interviews, **UML diagrams** give a crisp visual blueprint of classes, interactions, and lifecycles, while **type-safe `enum class` types** prevent "primitive obsession" (using raw strings or magic integers like `"PAID"` or `status = 2` for states).

In simple words:
UML diagrams show **how classes connect and evolve over time**, and strongly typed enums ensure **only valid states or types can ever be represented**.

---

### 1. Real-Life Example: Order Fulfillment Lifecycle

Consider an e-commerce order (`Order`):
- **States:** `CREATED` $\rightarrow$ `PAID` $\rightarrow$ `SHIPPED` $\rightarrow$ `DELIVERED` (or `CANCELLED` before shipping).
- If status is stored as a plain `string`, someone might accidentally assign `"PAYD"` (typo) or transition straight from `CREATED` to `DELIVERED` without payment.
- Using a strongly typed enum and explicit state-transition rules prevents invalid states and makes the lifecycle self-documenting.

---

### 2. How UML Diagrams and Strongly Typed Enums Work in C++

Let's express a class hierarchy in ASCII UML and implement a type-safe `OrderStatus` state guard in C++.

```text
UML Class Diagram (Order & PaymentProcessor):
┌────────────────────────────────────────────┐
│           <<interface>> / Abstract         │
│              PaymentProcessor              │
├────────────────────────────────────────────┤
│ + processPayment(amount: double): bool     │
│ + ~PaymentProcessor()                      │
└─────────────────────▲──────────────────────┘
                      │ (Realization / Implements)
         ┌────────────┴────────────┐
         │                         │
┌────────┴─────────┐    ┌──────────┴────────┐
│   CardPayment    │    │     UpiPayment    │
├──────────────────┤    ├───────────────────┤
│ - last4: string  │    │ - vpaId: string   │
├──────────────────┤    ├───────────────────┤
│ + processPayment │    │ + processPayment  │
└──────────────────┘    └───────────────────┘

UML State Machine Diagram (Order):
  [CREATED] ──(pay)──► [PAID] ──(ship)──► [SHIPPED] ──(deliver)──► [DELIVERED]
     │                   │
     └──(cancel)─────────┴──(cancel)──► [CANCELLED]
```

```cpp
#include <iostream>
#include <string>
using namespace std;

enum class OrderStatus {
    Created,
    Paid,
    Shipped,
    Delivered,
    Cancelled
};

string toString(OrderStatus s) {
    switch (s) {
        case OrderStatus::Created:   return "CREATED";
        case OrderStatus::Paid:      return "PAID";
        case OrderStatus::Shipped:   return "SHIPPED";
        case OrderStatus::Delivered: return "DELIVERED";
        case OrderStatus::Cancelled: return "CANCELLED";
    }
    return "UNKNOWN";
}

bool canTransition(OrderStatus from, OrderStatus to) {
    switch (from) {
        case OrderStatus::Created:
            return to == OrderStatus::Paid || to == OrderStatus::Cancelled;
        case OrderStatus::Paid:
            return to == OrderStatus::Shipped || to == OrderStatus::Cancelled;
        case OrderStatus::Shipped:
            return to == OrderStatus::Delivered;
        case OrderStatus::Delivered:
        case OrderStatus::Cancelled:
            return false; // Terminal states
    }
    return false;
}

class Order {
private:
    string orderId;
    OrderStatus status;

public:
    explicit Order(const string& id)
        : orderId(id), status(OrderStatus::Created) {}

    bool transitionTo(OrderStatus next) {
        if (!canTransition(status, next)) {
            cout << "[Order " << orderId << "] Invalid transition: "
                 << toString(status) << " -> " << toString(next) << "\n";
            return false;
        }
        status = next;
        cout << "[Order " << orderId << "] Status -> " << toString(status) << "\n";
        return true;
    }
};

int main() {
    Order order("ORD-77");
    order.transitionTo(OrderStatus::Delivered); // Blocked: unpaid & unshipped
    order.transitionTo(OrderStatus::Paid);
    order.transitionTo(OrderStatus::Shipped);
    order.transitionTo(OrderStatus::Delivered);
    order.transitionTo(OrderStatus::Cancelled); // Blocked: already delivered

    return 0;
}
```

**Output:**
```text
[Order ORD-77] Invalid transition: CREATED -> DELIVERED
[Order ORD-77] Status -> PAID
[Order ORD-77] Status -> SHIPPED
[Order ORD-77] Status -> DELIVERED
[Order ORD-77] Invalid transition: DELIVERED -> CANCELLED
```

---

### 3. Understand the Important Parts

#### A. Scoped `enum class` Prevents Implicit Conversions and Name Collisions
Unlike unscoped C `enum`s, `enum class` does not implicitly convert to `int` and keeps enumerators inside `OrderStatus::...` scope.

#### B. Centralizing Valid Transitions Prevents Invalid States
Putting `canTransition(from, to)` in one place guarantees an order can never jump from `Created` to `Delivered` or be cancelled after delivery.

---

### 4. What Happens Internally?

```text
OrderStatus::Created ──(valid)──► OrderStatus::Paid ──(valid)──► OrderStatus::Shipped
         │                              │
         └──────────(valid)─────────────┴──► OrderStatus::Cancelled (Terminal)
         │
         └──(invalid: Delivered)──► Rejected by canTransition()
```

---

### 5. Key UML Diagram Types in LLD Interviews

| Diagram Type | What It Models | When to Draw in an Interview |
| :--- | :--- | :--- |
| **Class Diagram** | Classes, visibility (`+`, `-`, `#`), methods, and relationships (`◇`, `◆`, `-->`, `- -▷`) | Core structural overview of entities, interfaces, and services |
| **Sequence Diagram** | Chronological message flow between objects (`-->` sync, `- - ->` return) | Multi-step workflows like checkout, booking, or payment authorization |
| **State Machine Diagram** | Allowed states and event-driven transitions | Entities with strict lifecycles (Order, ATM, Elevator, Ride) |

---

### 6. Interview Answer

> *"I use UML class diagrams to map entities and relationships, sequence diagrams to trace multi-object workflows, and state diagrams when an entity has strict lifecycle rules. In code, I replace raw strings or magic numbers with `enum class` types and explicit transition guards so invalid states cannot occur."*

**The Key Idea:** Use `enum class` instead of string/int status codes, and enforce state transitions explicitly.

---

## 7. Use-Case and Activity Diagrams

Use-case diagrams show actors, system boundaries, and functional scope without exposing internal classes. `<<include>>` represents a required sub-flow; `<<extend>>` represents a conditional optional flow.

```text
[Member] --> (Borrow Book) --<<include>>--> (Check Loan Eligibility)
                 ^
                 | <<extend>> [when overdue]
             (Pay Fine)
```

Activity diagrams model workflow steps, decisions, and parallel work. They are useful when a process has branching, approvals, or fan-out/join behavior.

```text
(Upload) --> <Validate>
                 |
           +-----+-----+
           |           |
        [invalid]    [valid]
           |           |
        (Reject)   ==== fork ====
                   |           |
               (Encode 720p) (Encode 1080p)
                   |           |
                   ==== join ====
                         |
                    (Publish Ready)
```

## 8. Choosing a Diagram

| Diagram | Best for |
| --- | --- |
| Class | Static structure, responsibilities, ownership, and interfaces |
| Use case | Actors, system boundaries, and functional scope |
| Sequence | Time-ordered calls, retries, and collaboration across objects |
| Activity | Branching and parallel business workflows |
| State machine | Valid lifecycle states, events, and guarded transitions |

Draw only the diagram that clarifies the current design question. Keep it consistent with the requirements, object lifetimes, and state-transition rules in the implementation.
