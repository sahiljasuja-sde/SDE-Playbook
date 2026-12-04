---
title: Dependency Inversion Principle
order: 1013
difficulty: Intermediate
tags: [lld, cpp, solid, dip, dependency-injection, abstractions]
subsection: "LLD - SOLID Principles"
---

# SOLID Principle: Dependency Inversion Principle (DIP)

**"High-level modules should not depend on low-level modules. Both should depend on abstractions. Abstractions should not depend on details. Details should depend on abstractions."**

In simple words:
Business workflows should depend on an **interface/abstraction** rather than instantiating or calling a concrete database, payment SDK, or notification client directly—and concrete implementations depend on that same abstraction.

---

### 1. Real-Life Example: Wall Power Outlet vs. Hardwired Appliance

Suppose a desk lamp has its power cord hard-soldered directly into a specific generator model. Moving to grid power or a battery inverter requires rewiring the lamp itself. Instead, the lamp depends on a standard **wall socket abstraction** (`230V AC plug`), and both the lamp and various power sources conform to that standard.

---

### 2. How DIP Works in C++

Let's inject an `OrderRepository` abstraction into `OrderService` via constructor injection so `OrderService` never names a concrete database engine.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Abstraction owned by / shared with high-level domain
class OrderRepository {
public:
    virtual void saveOrder(const string& orderId, double amount) = 0;
    virtual ~OrderRepository() = default;
};

// Low-level detail 1
class PostgresOrderRepository : public OrderRepository {
public:
    void saveOrder(const string& orderId, double amount) override {
        cout << "[PostgreSQL] INSERT INTO orders VALUES ('" << orderId << "', " << amount << ")\n";
    }
};

// Low-level detail 2
class InMemoryOrderRepository : public OrderRepository {
public:
    void saveOrder(const string& orderId, double amount) override {
        cout << "[InMemoryStore] Saved order '" << orderId << "' (" << amount << ")\n";
    }
};

// High-level service depends ONLY on OrderRepository abstraction
class OrderService {
private:
    OrderRepository& repo;

public:
    explicit OrderService(OrderRepository& repository) : repo(repository) {}

    void placeOrder(const string& orderId, double amount) {
        cout << "[OrderService] Validating & placing order " << orderId << "...\n";
        repo.saveOrder(orderId, amount);
    }
};

int main() {
    PostgresOrderRepository pgRepo;
    InMemoryOrderRepository memRepo;

    OrderService prodService(pgRepo);
    prodService.placeOrder("ORD-10", 1299.0);

    OrderService testService(memRepo);
    testService.placeOrder("ORD-TEST-1", 499.0);

    return 0;
}
```

**Output:**
```text
[OrderService] Validating & placing order ORD-10...
[PostgreSQL] INSERT INTO orders VALUES ('ORD-10', 1299)
[OrderService] Validating & placing order ORD-TEST-1...
[InMemoryStore] Saved order 'ORD-TEST-1' (499)
```

---

### 3. Understand the Important Parts

#### A. DIP Is a Principle; Dependency Injection (DI) Is a Technique
- **DIP** tells you *what* to depend on (abstractions, not concrete low-level details).
- **Dependency Injection** (most commonly **constructor injection**) is *how* dependencies are supplied from outside rather than hard-instantiated (`new PostgresOrderRepository()`) inside the service.

#### B. Don't Over-Abstract Every Tiny Utility
Use DIP at meaningful architectural boundaries (storage, payment gateways, notification channels, external APIs)—not for a trivial local math helper or simple value struct where an abstraction adds zero value.

---

### 4. What Happens Internally?

```text
Without DIP:
  OrderService ──► ConcreteDatabase (tight coupling; hard to swap or unit test)

With DIP + Constructor Injection:
  OrderService ──► <<interface>> OrderRepository ◄── PostgresOrderRepository
                                                  ◄── InMemoryOrderRepository
```

---

### 5. DIP vs. Dependency Injection

| Concept | Category | Role |
| :--- | :--- | :--- |
| **DIP** | Design Principle | High-level & low-level modules both depend on abstractions |
| **Constructor Injection** | Implementation Technique | Passes required abstractions into the constructor so objects start in a valid state |
| **Setter Injection** | Implementation Technique | Supplies optional or mutable dependencies after construction |

---

### 6. Interview Answer

> *"The Dependency Inversion Principle states that high-level modules shouldn't depend on low-level concrete details; both should depend on abstractions. In practice, I define an interface like `OrderRepository` and inject concrete implementations such as `PostgresOrderRepository` or an in-memory test double via `OrderService`'s constructor."*

**The Key Idea:** Depend on abstractions via constructor injection at real boundaries so high-level business logic stays decoupled from infrastructure details.
