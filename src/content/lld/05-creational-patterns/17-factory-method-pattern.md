---
title: Factory Method Pattern
order: 1017
difficulty: Beginner
tags: [lld, cpp, design-patterns, creational, factory-method]
subsection: "LLD - Creational Design Patterns"
---

# Creational Pattern: Factory Method

**Factory Method** defines an interface for creating an object, while letting **subclasses decide which concrete class to instantiate** by overriding a virtual creation method—typically inside a base class that owns a shared workflow.

In simple words:
The parent class defines **the common steps of a process**, and each subclass decides **which specific product object** gets created for that run.

---

### 1. Real-Life Example: Logistics Dispatch Workflow

Imagine an order fulfillment pipeline that always runs the same steps:
1. Validate shipment details
2. Create the appropriate transport carrier (`Truck` vs. `Bike` vs. `Drone`)
3. Dispatch the package and record a tracking receipt

A **Factory Method** lets each regional dispatch subclass choose which carrier object to instantiate while keeping the validation-dispatch-receipt workflow in one place.

---

### 2. How Factory Method Works in C++

Let's model a `NotificationSender` product and a `NotificationWorkflow` base class whose `createSender()` method is overridden by concrete creators.

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

// Product Interface
class NotificationSender {
public:
    virtual void send(const string& message) = 0;
    virtual ~NotificationSender() = default;
};

class EmailSender : public NotificationSender {
public:
    void send(const string& message) override {
        cout << "[Email] Sent: " << message << "\n";
    }
};

class SmsSender : public NotificationSender {
public:
    void send(const string& message) override {
        cout << "[SMS] Sent: " << message << "\n";
    }
};

// Creator Base Class owning the shared workflow
class NotificationWorkflow {
protected:
    // Factory Method overridden by subclasses
    virtual unique_ptr<NotificationSender> createSender() const = 0;

public:
    void dispatch(const string& message) const {
        if (message.empty()) {
            cout << "[Workflow] Skipped empty message.\n";
            return;
        }
        auto sender = createSender();
        sender->send(message);
        cout << "[Workflow] Audit logged.\n";
    }

    virtual ~NotificationWorkflow() = default;
};

class EmailWorkflow : public NotificationWorkflow {
protected:
    unique_ptr<NotificationSender> createSender() const override {
        return make_unique<EmailSender>();
    }
};

class SmsWorkflow : public NotificationWorkflow {
protected:
    unique_ptr<NotificationSender> createSender() const override {
        return make_unique<SmsSender>();
    }
};

int main() {
    EmailWorkflow emailFlow;
    SmsWorkflow smsFlow;

    emailFlow.dispatch("Welcome to the platform!");
    smsFlow.dispatch("Your OTP is 482910");

    return 0;
}
```

**Output:**
```text
[Email] Sent: Welcome to the platform!
[Workflow] Audit logged.
[SMS] Sent: Your OTP is 482910
[Workflow] Audit logged.
```

---

### 3. Understand the Important Parts

#### A. Factory Method vs. Simple Factory
- **Factory Method:** Uses subclassing (`virtual createSender()`) when a base class owns a shared workflow and subclasses vary what gets created.
- **Simple Factory:** A single helper/function (e.g., `makeSender(type)`) that picks a concrete class from a parameter/enum without needing a subclass hierarchy per creator.

#### B. Return Smart Pointers (`std::unique_ptr`)
Returning `unique_ptr<NotificationSender>` makes ownership transfer explicit and prevents raw-pointer leaks.

---

### 4. What Happens Internally?

```text
NotificationWorkflow::dispatch(msg)
  ├── validates input
  ├── calls virtual createSender() ──► resolved dynamically on subclass (EmailWorkflow / SmsWorkflow)
  ├── calls sender->send(msg)
  └── logs audit entry
```

---

### 5. Factory Method vs. Simple Factory

| Dimension | Factory Method | Simple Factory |
| :--- | :--- | :--- |
| **Mechanism** | Virtual `createX()` overridden in subclasses | Factory function / static helper with switch/map |
| **Inheritance Required** | Yes (creator hierarchy) | No |
| **Best Fit** | Shared workflow + subclass-specific product creation | Straightforward object creation by type/config |

---

### 6. Interview Answer

> *"Factory Method defines an interface for creating an object while letting subclasses decide which concrete class to instantiate, typically where a base class orchestrates a common workflow and delegates product creation to a virtual method. If there is no workflow—just creating an object given a type—a simple factory or direct construction is often simpler."*

**The Key Idea:** Use Factory Method when a shared workflow delegates *which* product is instantiated to subclasses.
