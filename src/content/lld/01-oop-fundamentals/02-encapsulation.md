---
title: Encapsulation
order: 1002
difficulty: Beginner
tags: [lld, cpp, oop, encapsulation, data-hiding]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concept: Encapsulation

**Encapsulation** means bundling data and the functions that operate on that data into a single unit (class), while restricting direct access to the internal data.

In simple words:
Keep the data protected inside a class and allow users to interact with it through controlled functions.

---

### 1. Real-Life Example: ATM Machine

Imagine you are using an ATM to withdraw ₹5,000 from your bank account.
The ATM internally maintains sensitive state such as:
- Your account balance
- Your PIN verification status
- Daily withdrawal limits
- Transaction audit logs

You cannot directly reach inside the ATM and modify your account balance (e.g., *"Set my account balance to ₹10,00,000"*). Instead, you must use the public interface exposed by the machine:
1. Insert card and enter your PIN.
2. Select **Withdraw** and enter the amount.
3. The ATM validates your PIN, daily limit, and sufficient balance.
4. Only if all checks pass does it dispense cash and decrement your internal balance.

This is encapsulation: the ATM hides its internal data and exposes only controlled, validated operations.

---

### 2. How Encapsulation Works in C++

Let's implement a simplified `BankAccount` class.

```cpp
#include <iostream>
using namespace std;

class BankAccount {
private:
    int balance;

public:
    BankAccount(int initialBalance) {
        balance = (initialBalance >= 0) ? initialBalance : 0;
    }

    void deposit(int amount) {
        if (amount <= 0) {
            cout << "Invalid deposit amount\n";
            return;
        }
        balance += amount;
    }

    void withdraw(int amount) {
        if (amount <= 0) {
            cout << "Invalid withdrawal amount\n";
            return;
        }
        if (amount > balance) {
            cout << "Insufficient balance\n";
            return;
        }
        balance -= amount;
    }

    int getBalance() const {
        return balance;
    }
};

int main() {
    BankAccount account(10000);

    account.deposit(2000);
    account.withdraw(3000);

    cout << account.getBalance() << "\n";

    return 0;
}
```

**Output:**
```text
9000
```

---

### 3. Understand the Important Parts

#### A. Data is Hidden Using `private`
```cpp
private:
    int balance;
```
The variable `balance` cannot be accessed directly outside the class. Attempting `account.balance = 1000000;` produces an immediate **compile-time error**.

#### B. Controlled Access Through `public`
```cpp
public:
    void deposit(int amount);
    void withdraw(int amount);
    int getBalance() const;
```
These member functions form the public contract of the class. Callers can change `balance` *only* through these controlled entry points.

#### C. Validation Protects Business Invariants
```cpp
if (amount > balance) {
    cout << "Insufficient balance\n";
    return;
}
```
Without encapsulation, external code could write `account.balance = -40000;`, breaking the domain rule that a savings balance cannot go negative.

---

### 4. What Happens Internally?

```text
┌──────────────────────────────────────────────────────────┐
│ BankAccount Object                                       │
│                                                          │
│   ┌──────────────────────────────────────────────────┐   │
│   │ PRIVATE DATA (Blocked from direct external access)│   │
│   │   int balance = 9000;                            │   │
│   └────────────────────────▲─────────────────────────┘   │
│                            │ Validated mutations only    │
│   ┌────────────────────────┴─────────────────────────┐   │
│   │ PUBLIC INTERFACE                                 │   │
│   │   deposit(amount)   -> checks amount > 0         │   │
│   │   withdraw(amount)  -> checks 0 < amount <= bal  │   │
│   │   getBalance()      -> read-only snapshot        │   │
│   └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

---

### 5. Why is Encapsulation Useful?

| Benefit | Explanation |
| :--- | :--- |
| **Data Protection** | Prevents direct, accidental, or malicious state corruption. |
| **Invariant Validation** | Ensures every state transition obeys business rules. |
| **Maintainability** | You can change `int balance` to `long long` or add audit logging inside `withdraw()` without breaking any caller code. |
| **Controlled Concurrency** | Centralizing mutations inside class methods gives you a single place to add a `std::mutex` later. |

---

### 6. Encapsulation vs. Data Hiding

- **Encapsulation:** Combining data and related functions into a single cohesive unit (class) and governing how they interact.
- **Data Hiding:** Restricting visibility of internal representation details using access specifiers (`private`, `protected`).

---

### 7. Interview Answer

> *"Encapsulation is an OOP principle that binds data and the methods operating on that data into a single unit, typically a class, while restricting direct access to internal state. For example, a `BankAccount` keeps its `balance` private and exposes `deposit()` and `withdraw()` methods that enforce validation rules before modifying state."*

**The Key Idea:** Encapsulation is not just wrapping variables and getters inside a class—it is protecting the object's invariants and controlling how its state can change.
