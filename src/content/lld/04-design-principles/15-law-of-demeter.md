---
title: Law of Demeter
order: 1015
difficulty: Intermediate
tags: [lld, cpp, law-of-demeter, coupling, encapsulation]
subsection: "LLD - Everyday Design Principles"
---

# LLD Principle: Law of Demeter (Don't Talk to Strangers)

The **Law of Demeter (Principle of Least Knowledge)** states that a method on an object should only interact with its **immediate/close collaborators**—avoiding long "train-wreck" chains (`a.getB().getC().getD().doSomething()`) that expose and couple callers to the internal structure of distant objects.

In simple words:
Ask your **direct friend** to handle its own internal parts instead of reaching inside it to poke at strangers.

---

### 1. Real-Life Example: Ordering at a Cafe vs. Walking Behind the Counter

When you order a latte at a coffee shop, you tell the **Barista** (`barista.makeLatte()`). You do **not** walk behind the counter, reach into the espresso machine's boiler valve, adjust the grinder burr directly, and pull the shot yourself. Letting the barista coordinate its internal equipment keeps responsibilities and boundaries clean.

---

### 2. How Law of Demeter Works in C++

Let's compare reaching through an `Order -> Customer -> Address -> City` chain against encapsulating `getShippingCity()` on `Order`.

```cpp
#include <iostream>
#include <string>
using namespace std;

class Address {
private:
    string city;

public:
    explicit Address(const string& cityName) : city(cityName) {}
    const string& getCity() const { return city; }
};

class Customer {
private:
    Address shippingAddress;

public:
    explicit Customer(const Address& addr) : shippingAddress(addr) {}
    const Address& getShippingAddress() const { return shippingAddress; }
};

class Order {
private:
    Customer customer;

public:
    explicit Order(const Customer& cust) : customer(cust) {}

    // Encapsulates internal navigation so callers don't chain through internals
    const string& getShippingCity() const {
        return customer.getShippingAddress().getCity();
    }
};

class DispatchService {
public:
    // Talks cleanly to Order's direct method rather than navigating Customer & Address
    void dispatch(const Order& order) const {
        cout << "[Dispatch] Routing shipment to city: " << order.getShippingCity() << "\n";
    }
};

int main() {
    Address addr("Bengaluru");
    Customer cust(addr);
    Order ord(cust);

    DispatchService dispatchService;
    dispatchService.dispatch(ord);

    return 0;
}
```

**Output:**
```text
[Dispatch] Routing shipment to city: Bengaluru
```

---

### 3. Understand the Important Parts

#### A. Why Long Chains (`a.getB().getC().getD()`) Hurt Maintainability
If `Customer` later stores multiple addresses or renames its address field, every caller doing `order.getCustomer().getAddress().getCity()` breaks. Hiding that behind `order.getShippingCity()` isolates the change inside `Order`.

#### B. Nuance: Fluent Builders & String Operations Are Not Violations
Chaining on a fluent builder (`builder.setTimeout(5000).build()`) or standard string/stream APIs is normal and idiomatic—the Law of Demeter targets **navigating across unrelated domain object graphs** where a caller learns too much about internal object structure.

---

### 4. What Happens Internally?

```text
Train-Wreck Coupling:
  DispatchService ──► Order ──► Customer ──► Address ──► city
  (DispatchService knows internal structure of Order, Customer, and Address)

Law of Demeter Delegation:
  DispatchService ──► Order::getShippingCity() ──(internal to Order)──► Address::getCity()
```

---

### 5. Demeter-Violating Chain vs. Clean Delegation

| Pattern | Caller Coupling | Impact When Internal Structure Changes |
| :--- | :--- | :--- |
| `order.getCustomer().getAddress().getCity()` | Coupled to `Customer` and `Address` layout | Breaks all callers using the chain |
| `order.getShippingCity()` | Coupled only to `Order`'s method contract | Change stays localized inside `Order` |

---

### 6. Interview Answer

> *"The Law of Demeter—or principle of least knowledge—advises objects to talk only to their close friends rather than reaching through chained getters into the internals of other objects. Instead of writing `order.getCustomer().getAddress().getCity()`, I expose a method like `order.getShippingCity()` so callers stay decoupled from internal object graph changes."*

**The Key Idea:** Delegate to your direct collaborator rather than chaining through internal sub-objects.
