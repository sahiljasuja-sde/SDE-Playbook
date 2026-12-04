---
title: "OOP Concepts Reference"
order: 1006
difficulty: Beginner
tags: [lld, cpp, oop, interfaces, polymorphism, enums]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concepts Reference

Object-oriented design groups state and behavior behind explicit contracts. These concepts help model domain rules while keeping ownership, invariants, and change boundaries clear.

## Core concepts

### Classes and objects

A **class** defines a type's state, behavior, and access rules. An **object** is a concrete instance with its own state and lifetime.

### Enumerations

Prefer `enum class` for a closed set of domain values. It scopes enumerators and prevents implicit conversion to integers.

```cpp
enum class PaymentStatus {
    Pending,
    Authorized,
    Failed
};
```

### Interfaces

C++ models an interface with an abstract class: pure virtual operations and a virtual destructor. Clients can depend on that contract rather than a concrete implementation.

```cpp
class PaymentProcessor {
public:
    virtual ~PaymentProcessor() = default;
    virtual PaymentStatus charge(int amountCents) = 0;
};
```

### Encapsulation and abstraction

- **Encapsulation** protects internal state and invariants behind controlled operations.
- **Abstraction** exposes what a component does while hiding how it does it.

For example, an account can expose `withdraw(amount)` rather than allowing callers to mutate its balance directly. A payment processor interface can hide whether a charge uses a card network, wallet, or test double.

### Inheritance and polymorphism

Use public inheritance to express a genuine substitutable **is-a** relationship, most often between an implementation and an abstract contract. Runtime polymorphism uses virtual dispatch through a base reference or pointer. Compile-time polymorphism uses templates, overloads, or concepts when types are known at compile time.

Prefer composition and small interfaces over deep concrete inheritance trees. Runtime polymorphism supports runtime selection; templates can avoid virtual dispatch and enable inlining, at the cost of more compile-time specialization.

## Example: an invariant-protecting account

```cpp
#include <stdexcept>
#include <string>
#include <utility>

class WalletAccount {
public:
    explicit WalletAccount(std::string ownerId, int initialCents = 0)
        : ownerId_(std::move(ownerId)), balanceCents_(initialCents) {
        if (ownerId_.empty() || initialCents < 0) {
            throw std::invalid_argument("Invalid account initialization");
        }
    }

    void deposit(int cents) {
        if (cents <= 0) {
            throw std::invalid_argument("Deposit must be positive");
        }
        balanceCents_ += cents;
    }

    bool withdraw(int cents) {
        if (cents <= 0 || cents > balanceCents_) {
            return false;
        }
        balanceCents_ -= cents;
        return true;
    }

    int balanceCents() const { return balanceCents_; }

private:
    std::string ownerId_;
    int balanceCents_;
};
```

The class owns the balance invariant; callers cannot set a negative balance or bypass withdrawal validation. For real financial systems, use a sufficiently wide integer representation and define overflow and currency rules explicitly.

## Interview checklist

- State the invariant each class protects.
- Explain the difference between hiding representation and simplifying a contract.
- Check that derived classes preserve the base contract.
- Add an abstraction only when it represents a real boundary or variation point.

