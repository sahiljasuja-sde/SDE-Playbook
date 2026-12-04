---
title: Inheritance
order: 1004
difficulty: Beginner
tags: [lld, cpp, oop, inheritance, diamond-problem, composition]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concept: Inheritance

**Inheritance** allows a derived class (subclass) to acquire attributes and behaviors from a base class (superclass), establishing a strict **"IS-A"** relationship and enabling code reuse and polymorphic hierarchies.

In simple words:
Define shared traits and behaviors once in a parent class, and let specialized child classes inherit and extend them.

---

### 1. Real-Life Example: Bank Accounts

A bank offers multiple types of accounts—**Savings Account** and **Current (Checking) Account**:
- **Shared Core (`BankAccount` base class):** Every bank account has an `accountNumber`, `holderName`, `balance`, `deposit()`, and `getBalance()`.
- **Specialized Behavior:**
  - A **Savings Account** *IS-A* `BankAccount` that adds an `interestRate` and `applyAnnualInterest()`.
  - A **Current Account** *IS-A* `BankAccount` that adds an `overdraftLimit` allowing business withdrawals up to that limit.

Instead of copy-pasting account number and deposit logic across both account classes, both inherit from `BankAccount`.

---

### 2. How Inheritance Works in C++

Let's implement the `BankAccount` hierarchy in C++.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Base Class (Superclass)
class BankAccount {
protected:
    string accountNumber;
    double balance;

public:
    BankAccount(const string& accNum, double initialBalance)
        : accountNumber(accNum), balance(initialBalance) {}

    void deposit(double amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    double getBalance() const { return balance; }
    string getAccountNumber() const { return accountNumber; }
    virtual ~BankAccount() = default;
};

// Derived Class 1: SavingsAccount IS-A BankAccount
class SavingsAccount : public BankAccount {
private:
    double interestRate; // e.g., 0.04 for 4%

public:
    SavingsAccount(const string& accNum, double initialBalance, double rate)
        : BankAccount(accNum, initialBalance), interestRate(rate) {}

    void applyInterest() {
        double interest = balance * interestRate;
        balance += interest;
        cout << "[Savings " << accountNumber << "] Credited interest: Rs. " << interest << "\n";
    }
};

// Derived Class 2: CurrentAccount IS-A BankAccount
class CurrentAccount : public BankAccount {
private:
    double overdraftLimit;

public:
    CurrentAccount(const string& accNum, double initialBalance, double overdraft)
        : BankAccount(accNum, initialBalance), overdraftLimit(overdraft) {}

    bool withdrawWithOverdraft(double amount) {
        if (amount <= balance + overdraftLimit) {
            balance -= amount;
            cout << "[Current " << accountNumber << "] Withdrew Rs. " << amount << "\n";
            return true;
        }
        cout << "[Current " << accountNumber << "] Exceeded overdraft limit!\n";
        return false;
    }
};

int main() {
    SavingsAccount savings("SAV-001", 10000.0, 0.05);
    savings.deposit(2000.0);     // Inherited from BankAccount
    savings.applyInterest();     // Specific to SavingsAccount
    cout << "Savings Balance: Rs. " << savings.getBalance() << "\n\n";

    CurrentAccount current("CUR-901", 5000.0, 10000.0);
    current.withdrawWithOverdraft(12000.0); // Uses overdraft
    cout << "Current Balance: Rs. " << current.getBalance() << "\n";

    return 0;
}
```

**Output:**
```text
[Savings SAV-001] Credited interest: Rs. 600
Savings Balance: Rs. 12600

[Current CUR-901] Withdrew Rs. 12000
Current Balance: Rs. -7000
```

---

### 3. Understand the Important Parts

#### A. Public Inheritance Models "IS-A" (`class Derived : public Base`)
With `public` inheritance, `public` members of `BankAccount` remain `public` in `SavingsAccount`, and `protected` members remain accessible to derived classes while staying hidden from external callers.

#### B. Constructor Chaining
```cpp
SavingsAccount(const string& accNum, double initialBalance, double rate)
    : BankAccount(accNum, initialBalance), interestRate(rate) {}
```
Base class subobjects are always constructed **first** before derived class members are initialized, and destroyed in **reverse** order.

#### C. Pitfall 1: The Diamond Problem in C++ Multiple Inheritance
If `Class B` and `Class C` both inherit from `Class A`, and `Class D` inherits from both `B` and `C`, `D` ends up with **two duplicate copies** of `A`'s members—causing ambiguity!
- **C++ Fix:** Use **virtual inheritance** (`class B : virtual public A`, `class C : virtual public A`) so `D` shares a single base subobject of `A`, or avoid multiple state inheritance altogether by inheriting only pure interfaces.

#### D. Pitfall 2: Fragile Base Class & Misusing Inheritance for "HAS-A"
- **Wrong:** `class Car : public Engine` — A `Car` is **not** an `Engine`; it **has** an `Engine` (`Engine engine;` member variable).
- **Rule of Thumb:** Favor **Composition over Inheritance** unless there is a true behavioral **IS-A** taxonomy.

---

### 4. What Happens Internally?

```text
Memory Layout of SavingsAccount Object:
┌─────────────────────────────────────────┐
│ BankAccount Base Subobject              │
│   vptr (pointer to vtable)              │
│   accountNumber = "SAV-001"             │
│   balance       = 12600.0               │
├─────────────────────────────────────────┤
│ SavingsAccount Derived Fields           │
│   interestRate  = 0.05                  │
└─────────────────────────────────────────┘
```

---

### 5. Inheritance vs. Composition

| Dimension | Inheritance (`IS-A`) | Composition (`HAS-A`) |
| :--- | :--- | :--- |
| **Coupling** | Tight (subclass depends on superclass internals) | Loose (communicates through clean interfaces) |
| **Binding Time** | Fixed at compile time | Swappable at runtime (e.g., Strategy injection) |
| **Best Used For** | True type hierarchies & interface realization | Code reuse, pluggable behaviors, modular assembly |

---

### 6. Interview Answer

> *"Inheritance enables a derived class to reuse and specialize behavior from a base class under a true behavioral 'IS-A' relationship. However, deep inheritance hierarchies create tight coupling and fragile base classes—and in C++ multiple inheritance can trigger the Diamond Problem—so in LLD we keep inheritance shallow and favor composition over inheritance for behavioral reuse."*

**The Key Idea:** Use inheritance strictly for true behavioral **IS-A** relationships and interface realization—never just to borrow utility methods from another class.
