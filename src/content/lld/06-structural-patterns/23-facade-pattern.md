---
title: Facade Pattern
order: 1023
difficulty: Beginner
tags: [lld, cpp, design-patterns, structural, facade, subsystem]
subsection: "LLD - Structural Design Patterns"
---

# Structural Pattern: Facade

**Facade** provides a clean, unified, high-level interface to a set of complex subsystem classes, shielding callers from low-level coordination details while still allowing direct subsystem access when needed.

In simple words:
Give callers **one straightforward `placeOrder()` call** instead of forcing them to manually wire inventory reservation, payment charge, and shipment creation every time.

---

### 1. Real-Life Example: Hotel Concierge vs. Calling Every Department Directly

When checking into a hotel, a **Concierge** desk can coordinate airport pickup, room key activation, and luggage delivery behind a single friendly request—even though separate housekeeping, transport, and front-desk teams still exist underneath.

---

### 2. How Facade Works in C++

Let's implement an `OrderFacade` coordinating `InventoryManager`, `PaymentGateway`, and `ShipmentService` behind a single `checkout()` method.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Complex Subsystem Classes
class InventoryManager {
public:
    bool reserve(const string& itemId, int qty) {
        cout << "[Inventory] Reserved " << qty << "x of " << itemId << "\n";
        return true;
    }
};

class PaymentGateway {
public:
    bool charge(const string& customerId, double amount) {
        cout << "[Payment] Charged Rs. " << amount << " to " << customerId << "\n";
        return true;
    }
};

class ShipmentService {
public:
    void scheduleDispatch(const string& orderId) {
        cout << "[Shipment] Scheduled dispatch for order " << orderId << "\n";
    }
};

// Facade providing a clean entry point over the subsystem
class OrderFacade {
private:
    InventoryManager inventory;
    PaymentGateway payment;
    ShipmentService shipment;

public:
    bool checkout(const string& orderId, const string& customerId,
                  const string& itemId, int qty, double amount) {
        if (!inventory.reserve(itemId, qty)) {
            return false;
        }
        if (!payment.charge(customerId, amount)) {
            return false;
        }
        shipment.scheduleDispatch(orderId);
        cout << "[OrderFacade] Order " << orderId << " completed!\n";
        return true;
    }
};

int main() {
    OrderFacade orderFacade;
    orderFacade.checkout("ORD-501", "CUST-101", "SKU-AIRFRYER", 1, 5999.0);
    return 0;
}
```

**Output:**
```text
[Inventory] Reserved 1x of SKU-AIRFRYER
[Payment] Charged Rs. 5999 to CUST-101
[Shipment] Scheduled dispatch for order ORD-501
[OrderFacade] Order ORD-501 completed!
```

---

### 3. Understand the Important Parts

#### A. Facade Simplifies Coupling—It Does Not Hide Subsystems Forever
Callers that need fine-grained control can still talk directly to subsystem components; the facade simply removes repetitive orchestration boilerplate from common workflows.

#### B. Watch Out for Turning a Facade Into a "God Class"
Keep a facade focused on coordinating a specific subsystem workflow rather than dumping unrelated business logic or every application method into one giant class.

---

### 4. What Happens Internally?

```text
Caller: orderFacade.checkout(...)
  ├── InventoryManager::reserve(...)
  ├── PaymentGateway::charge(...)
  └── ShipmentService::scheduleDispatch(...)
```

---

### 5. Facade vs. Adapter

| Dimension | Facade | Adapter |
| :--- | :--- | :--- |
| **Goal** | Simplify access to a multi-class subsystem | Make one existing interface fit another expected interface |
| **Number of Wrapped Types** | Usually coordinates multiple subsystem components | Typically adapts one incompatible adaptee |
| **Creates New Interface?** | Yes—defines a clean high-level workflow API | Matches an already-expected target interface |

---

### 6. Interview Answer

> *"The Facade pattern exposes a simplified, unified interface over a complex subsystem so callers don't have to coordinate low-level components and ordering steps themselves. Unlike an Adapter—which translates one incompatible interface into another—a Facade streamlines workflows across multiple subsystem classes while keeping those components decoupled from callers."*

**The Key Idea:** A Facade gives callers a clean, high-level entry point over multi-step subsystem coordination.
