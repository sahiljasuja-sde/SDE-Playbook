---
title: Polymorphism
order: 1005
difficulty: Beginner
tags: [lld, cpp, oop, polymorphism, virtual-functions, vtable]
subsection: "LLD - OOP Fundamentals"
---

# OOP Concept: Polymorphism

**Polymorphism** ("many forms") allows objects of different concrete types to be treated uniformly through a common base type or interface, where each object responds according to its own concrete implementation.

In simple words:
Write one piece of code that calls `sender->send(msg)`, and let the exact behavior adapt automatically depending on whether `sender` is an Email, SMS, or Push notification object.

---

### 1. Real-Life Example: Universal Remote / Power Button

Think about pressing the **Power Button** on different appliances:
- On a **Television**, pressing Power turns on the OLED screen and audio decoder.
- On an **Air Conditioner**, pressing Power starts the compressor and sets the fan louvers.
- On a **Laptop**, pressing Power wakes the OS from sleep.

The action (`pressPower()`) is identical across all devices, yet each device executes its own specialized behavior.

---

### 2. How Polymorphism Works in C++

C++ supports two forms of polymorphism:
1. **Compile-Time (Static) Polymorphism:** Function overloading and operator overloading (resolved by the compiler via parameter types).
2. **Runtime (Dynamic) Polymorphism:** Virtual function overriding via base pointers/references (resolved at runtime via `vtable` / `vptr`).

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// Base Interface
class NotificationSender {
public:
    virtual void send(const string& recipient, const string& message) = 0;
    virtual ~NotificationSender() = default;
};

class EmailSender : public NotificationSender {
public:
    void send(const string& recipient, const string& message) override {
        cout << "[Email -> " << recipient << "]: " << message << "\n";
    }
};

class SmsSender : public NotificationSender {
public:
    void send(const string& recipient, const string& message) override {
        cout << "[SMS -> " << recipient << "]: " << message << "\n";
    }
};

class PushSender : public NotificationSender {
public:
    void send(const string& recipient, const string& message) override {
        cout << "[Push -> " << recipient << "]: " << message << "\n";
    }
};

// Compile-time polymorphism (Function Overloading)
class AlertDispatcher {
public:
    void dispatch(NotificationSender& channel, const string& user, const string& msg) {
        channel.send(user, msg); // Dynamic dispatch!
    }

    void dispatch(const vector<unique_ptr<NotificationSender>>& channels,
                  const string& user, const string& msg) {
        for (const auto& ch : channels) {
            ch->send(user, msg); // Polymorphic loop across heterogeneous types
        }
    }
};

int main() {
    vector<unique_ptr<NotificationSender>> channels;
    channels.push_back(make_unique<EmailSender>());
    channels.push_back(make_unique<SmsSender>());
    channels.push_back(make_unique<PushSender>());

    AlertDispatcher dispatcher;
    dispatcher.dispatch(channels, "Sahil", "Your order #409 has shipped!");

    return 0;
}
```

**Output:**
```text
[Email -> Sahil]: Your order #409 has shipped!
[SMS -> Sahil]: Your order #409 has shipped!
[Push -> Sahil]: Your order #409 has shipped!
```

---

### 3. Understand the Important Parts

#### A. Always Use the `override` Keyword
```cpp
void send(const string& recipient, const string& message) override
```
`override` instructs the C++ compiler to verify that the method signature matches a `virtual` method in the base class—catching accidental typos or `const` mismatches at compile time instead of silently hiding the base method.

#### B. Beware of Object Slicing
If you pass a derived object **by value** (`void notify(NotificationSender s)`), C++ slices off the derived portion and calls the base method. Always pass polymorphic types **by reference (`NotificationSender&`) or smart pointer (`unique_ptr<NotificationSender>`)**.

---

### 4. What Happens Internally? (`vptr` and `vtable`)

```text
Object: EmailSender instance        EmailSender vtable (Static per class)
┌───────────────────────────┐       ┌───────────────────────────────────┐
│ vptr ─────────────────────┼──────►│ &EmailSender::send                │
│ (member fields...)        │       │ &EmailSender::~EmailSender        │
└───────────────────────────┘       └───────────────────────────────────┘

Call: ch->send(user, msg)
  1. Dereference ch->vptr to locate concrete class's vtable
  2. Look up slot 0 (&EmailSender::send)
  3. Jump to concrete implementation at runtime
```

---

### 5. Compile-Time vs. Runtime Polymorphism

| Dimension | Compile-Time Polymorphism | Runtime Polymorphism |
| :--- | :--- | :--- |
| **Mechanisms** | Function overloading, operator overloading, templates | `virtual` functions + inheritance + base pointers/refs |
| **Resolution Time** | Resolved by compiler (early binding) | Resolved at runtime via `vtable` (late binding) |
| **Runtime Overhead** | Zero overhead (can be inlined) | One pointer indirection (`vptr -> vtable`) |
| **Extensibility** | Requires recompiling caller with new types | New derived classes plug in without changing caller code |

---

### 6. Interview Answer

> *"Polymorphism allows different concrete classes to be accessed through a uniform base interface while executing their own specialized behavior. In C++, compile-time polymorphism uses overloading and templates, while runtime polymorphism uses `virtual` functions resolved dynamically via each class's `vtable`—which is the backbone of the Open/Closed Principle and Strategy/Factory patterns in LLD."*

**The Key Idea:** Runtime polymorphism replaces brittle `if (type == "EMAIL") ... else if (type == "SMS")` chains with clean dynamic dispatch.
