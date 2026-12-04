---
title: Classes and Objects
order: 1001
difficulty: Beginner
tags: [lld, cpp, oop, classes, objects, domain-modeling]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concept: Classes and Objects

A **Class** is a blueprint or template that defines attributes (data state) and methods (behavior). An **Object** is a concrete instance of a class allocated in memory with its own distinct state and identity.

In simple words:
A class is the architectural drawing of a house; an object is the actual house built from that drawing—you can build 100 houses from one blueprint, and painting one house blue does not change the others.

---

### 1. Real-Life Example: Car Manufacturing Blueprint vs. Actual Cars

Imagine an automobile company like Tata Motors designing the **Nexon EV**:
- **The Class (`Car` Blueprint):** Engineers create one master engineering specification defining what every car *has* (chassis number, color, battery level, current speed) and what every car *can do* (`accelerate()`, `brake()`, `chargeBattery()`). The blueprint itself cannot be driven on a road.
- **The Objects (`car1`, `car2`):** From that single blueprint, the factory manufactures thousands of physical cars:
  - `car1`: White Nexon EV (`KA-01-AB-1234`), battery at `85%`, speed `60 km/h`.
  - `car2`: Grey Nexon EV (`KA-05-XY-9876`), battery at `20%`, speed `0 km/h`.

Each physical car occupies its own physical space, maintains its own independent battery and speed, and responds to the same controls defined in the blueprint.

---

### 2. How Classes and Objects Work in C++

Let's implement a `Customer` entity with constructor invariant validation and rich domain behavior (avoiding anemic models that only expose raw getters/setters).

```cpp
#include <iostream>
#include <stdexcept>
#include <string>
using namespace std;

class Customer {
private:
    const string customerId; // Immutable identity
    string name;
    string email;
    double walletBalance;

public:
    // Constructor enforces valid initial state (invariants)
    Customer(const string& id, const string& customerName,
             const string& customerEmail, double initialBalance)
        : customerId(id), name(customerName), email(customerEmail), walletBalance(initialBalance) {
        if (customerId.empty()) {
            throw invalid_argument("Customer ID cannot be empty.");
        }
        if (initialBalance < 0.0) {
            throw invalid_argument("Initial wallet balance cannot be negative.");
        }
    }

    // Rich domain behavior rather than raw setWalletBalance()
    void addFunds(double amount) {
        if (amount <= 0.0) {
            throw invalid_argument("Deposit amount must be positive.");
        }
        walletBalance += amount;
    }

    bool deductFunds(double amount) {
        if (amount <= 0.0 || amount > walletBalance) {
            return false;
        }
        walletBalance -= amount;
        return true;
    }

    string getCustomerId() const { return customerId; }
    string getName() const { return name; }
    double getBalance() const { return walletBalance; }
};

int main() {
    // Two distinct objects instantiated from the Customer blueprint
    Customer sahil("CUST-101", "Sahil", "sahil@example.com", 5000.0);
    Customer rohit("CUST-102", "Rohit", "rohit@example.com", 1200.0);

    sahil.deductFunds(1500.0);
    rohit.addFunds(800.0);

    cout << sahil.getName() << " (" << sahil.getCustomerId() << ") Balance: Rs. "
         << sahil.getBalance() << "\n";
    cout << rohit.getName() << " (" << rohit.getCustomerId() << ") Balance: Rs. "
         << rohit.getBalance() << "\n";

    return 0;
}
```

**Output:**
```text
Sahil (CUST-101) Balance: Rs. 3500
Rohit (CUST-102) Balance: Rs. 2000
```

---

### 3. Understand the Important Parts

#### A. Constructor Invariants Protect Object Creation
```cpp
if (customerId.empty()) {
    throw invalid_argument("Customer ID cannot be empty.");
}
```
A well-designed class never allows an object to be constructed in an invalid or half-initialized state.

#### B. Rich Domain Models vs. Anemic Domain Models
- **Anemic Model (Anti-Pattern):** A class with only `getBalance()` and `setBalance(double)` where external services manually compute `cust.setBalance(cust.getBalance() - 1500)`.
- **Rich Domain Model (Best Practice):** The object owns the behavior (`cust.deductFunds(1500)`), keeping business rules co-located with the state they mutate.

#### C. `const` Correctness on Read Methods
```cpp
double getBalance() const { return walletBalance; }
```
Marking observer methods `const` guarantees at compile time that calling them will never mutate object state, enabling safe usage on `const Customer&` references.

---

### 4. What Happens Internally?

```text
Class Blueprint: Customer
├── Attributes: customerId, name, email, walletBalance
└── Methods:    addFunds(), deductFunds(), getBalance()

Memory Instances (Objects):
┌─────────────────────────────────┐    ┌─────────────────────────────────┐
│ Object: sahil (0x7ffee1a0)      │    │ Object: rohit (0x7ffee1d0)      │
│ customerId    = "CUST-101"      │    │ customerId    = "CUST-102"      │
│ walletBalance = 3500.0          │    │ walletBalance = 2000.0          │
└─────────────────────────────────┘    └─────────────────────────────────┘
```
Each object gets its own copy of instance attributes in memory, while member functions are shared across all instances via a hidden `this` pointer.

---

### 5. Class vs. Object Comparison

| Dimension | Class | Object |
| :--- | :--- | :--- |
| **Nature** | Logical blueprint / compile-time type definition | Concrete runtime instance allocated in memory |
| **Memory** | Occupies no instance data memory until instantiated | Allocates memory for all non-static member fields |
| **Multiplicity** | Defined once in code | Instantiated zero, one, or thousands of times |
| **State** | Declares field names and types | Holds actual runtime values (e.g., `balance = 3500.0`) |

---

### 6. Interview Answer

> *"A class is a logical blueprint defining state and behavior, whereas an object is a runtime instance with its own identity and memory allocation. In Low-Level Design, I model classes as rich domain entities—validating invariants in constructors and exposing domain operations like `deductFunds()` rather than anemic getters and setters."*

**The Key Idea:** A good class is not a passive struct of getters and setters—it is an active domain entity that protects its invariants and owns its behavior.
