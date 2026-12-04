---
title: Abstraction
order: 1003
difficulty: Beginner
tags: [lld, cpp, oop, abstraction, interfaces, virtual-functions]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concept: Abstraction

**Abstraction** means hiding complex internal implementation details and exposing only the essential features or operations to the user through a clean interface.

In simple words:
Show **what** an object can do, and hide **how** it actually does it.

---

### 1. Real-Life Example: Driving a Car

When you sit in the driver's seat of a car, you interact with a simple, standardized interface:
- **Steering wheel** (turn left/right)
- **Accelerator pedal** (go faster)
- **Brake pedal** (slow down)

You do **not** need to know whether the car runs on a petrol internal combustion engine, a diesel turbocharged engine, or a dual-motor lithium-ion electric drivetrain. Pressing the accelerator works the exact same way for the driver, while all mechanical, fuel-injection, or battery-inverter complexity is hidden beneath the hood.

This is abstraction: the dashboard and pedals define the **contract**, while the engine mechanism is the **hidden implementation**.

---

### 2. How Abstraction Works in C++

In C++, abstraction is achieved using **abstract classes** (classes with at least one pure virtual function `= 0`) and access specifiers. Let's model a `PaymentProcessor` abstraction.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Abstract Interface (Contract)
class PaymentProcessor {
public:
    virtual bool processPayment(double amount) = 0;
    virtual bool refundPayment(const string& transactionId, double amount) = 0;
    virtual ~PaymentProcessor() = default;
};

// Concrete Implementation 1: Stripe
class StripePaymentProcessor : public PaymentProcessor {
private:
    void authenticateWithStripeAPI() {
        cout << "[Stripe] Authenticating TLS session & API keys...\n";
    }

public:
    bool processPayment(double amount) override {
        authenticateWithStripeAPI();
        cout << "[Stripe] Charged Rs. " << amount << " via card network.\n";
        return true;
    }

    bool refundPayment(const string& transactionId, double amount) override {
        cout << "[Stripe] Refunded Rs. " << amount << " for Tx: " << transactionId << "\n";
        return true;
    }
};

// Concrete Implementation 2: Razorpay
class RazorpayPaymentProcessor : public PaymentProcessor {
private:
    void generateUpiIntent() {
        cout << "[Razorpay] Generating signed UPI collect intent...\n";
    }

public:
    bool processPayment(double amount) override {
        generateUpiIntent();
        cout << "[Razorpay] Settled Rs. " << amount << " via UPI.\n";
        return true;
    }

    bool refundPayment(const string& transactionId, double amount) override {
        cout << "[Razorpay] Instant UPI refund of Rs. " << amount << " for Tx: " << transactionId << "\n";
        return true;
    }
};

// High-level checkout depends ONLY on the abstraction
void checkoutOrder(PaymentProcessor& processor, double orderTotal) {
    if (processor.processPayment(orderTotal)) {
        cout << "Order confirmed!\n\n";
    }
}

int main() {
    StripePaymentProcessor stripe;
    RazorpayPaymentProcessor razorpay;

    checkoutOrder(stripe, 2499.0);
    checkoutOrder(razorpay, 850.0);

    return 0;
}
```

**Output:**
```text
[Stripe] Authenticating TLS session & API keys...
[Stripe] Charged Rs. 2499 via card network.
Order confirmed!

[Razorpay] Generating signed UPI collect intent...
[Razorpay] Settled Rs. 850 via UPI.
Order confirmed!
```

---

### 3. Understand the Important Parts

#### A. Pure Virtual Functions Define the Contract (`= 0`)
```cpp
virtual bool processPayment(double amount) = 0;
```
Setting `= 0` makes `PaymentProcessor` an abstract class—it cannot be instantiated directly (`PaymentProcessor p;` fails to compile) and forces every derived gateway to implement `processPayment()`.

#### B. Virtual Destructor Prevents Resource Leaks
```cpp
virtual ~PaymentProcessor() = default;
```
Whenever a class has virtual functions, always declare a `virtual` destructor so deleting a derived object through a `PaymentProcessor*` pointer invokes the derived destructor cleanly.

#### C. Internal Helper Steps Remain Private
`authenticateWithStripeAPI()` and `generateUpiIntent()` are `private`. `checkoutOrder()` never knows or cares about gateway-specific handshakes.

---

### 4. What Happens Internally?

```text
Caller: checkoutOrder(PaymentProcessor& processor, 2499.0)
                 │
                 ▼  (Knows ONLY the abstract contract)
┌──────────────────────────────────────────────────────────┐
│ <<abstract>> PaymentProcessor                            │
│   + processPayment(amount) = 0                           │
│   + refundPayment(txId, amount) = 0                      │
└────────────────┬───────────────────────────┬─────────────┘
                 │ implements                │ implements
       ┌─────────▼─────────┐       ┌─────────▼──────────┐
       │ StripeProcessor   │       │ RazorpayProcessor  │
       │ - authStripeAPI() │       │ - genUpiIntent()   │
       └───────────────────┘       └────────────────────┘
```

---

### 5. Abstraction vs. Encapsulation

| Dimension | Abstraction | Encapsulation |
| :--- | :--- | :--- |
| **Core Focus** | **Design level:** Hiding implementation complexity behind a clean interface. | **Implementation level:** Wrapping data + methods together and restricting direct field access. |
| **Problem Solved** | Reduces coupling so callers depend on *what* is done, not *how*. | Protects object state and enforces validation invariants. |
| **C++ Mechanism** | Abstract classes, pure virtual functions (`= 0`), header/interface separation. | Classes with `private` / `protected` data members and `public` methods. |

---

### 6. Interview Answer

> *"Abstraction is the practice of hiding complex implementation details behind a simplified interface so callers depend only on what an operation does rather than how it works. In C++, we define abstract base classes with pure virtual functions—such as a `PaymentProcessor` interface implemented by `StripeProcessor` and `RazorpayProcessor`—allowing checkout logic to remain completely decoupled from gateway internals."*

**The Key Idea:** Encapsulation hides *data* inside a capsule; abstraction hides *complexity* behind a contract.
