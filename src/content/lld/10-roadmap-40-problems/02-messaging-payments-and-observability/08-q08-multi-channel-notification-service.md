---
title: "Q08: Multi-Channel Notification Service"
order: 2108
difficulty: Medium
tags: [lld, cpp, observer-pattern, factory-method, decorator-pattern, chain-of-responsibility, notification]
subsection: "LLD - Messaging, Payments, and Observability"
---

# Q08: Multi-Channel Notification Service

A **Multi-Channel Notification Service** showcases **Factory Method** (creating channel senders), **Decorator Pattern** (template formatting & per-user rate limiting), **Observer Pattern** (delivery event subscribers), and **Chain of Responsibility** (fallback delivery if a primary channel fails).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a notification framework sending messages via Email, SMS, and Push channels with user preferences, template formatting, rate limiting, and priority queues.

### 2. Basic Requirements
1. Support delivery channels: `EMAIL`, `SMS`, and `PUSH`.
2. Respect user channel preferences (e.g., user opted out of `SMS` or prefers `PUSH` first).
3. Format notifications using templates / decorators without hardcoding string formatting inside senders.
4. Enforce per-user rate limits so users aren't spammed.
5. Support fallback routing if a primary channel fails (e.g., `SMS` fails $\rightarrow$ fallback to `EMAIL`).
6. Process notifications with priority ordering (`HIGH`, `NORMAL`, `LOW`).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Notification` | Payload (`recipientId`, `subject`, `body`, `Priority`, `preferredChannel`) |
| `UserPreference` | Stores per-user enabled channels and priority order |
| `ChannelSender` | Interface (`send(const Notification&) -> bool`) for Email, SMS, Push |
| `SenderFactory` (Factory Method) | Creates `unique_ptr<ChannelSender>` by `ChannelType` |
| `FormattedSenderDecorator` & `RateLimitedSenderDecorator` | Decorators adding template formatting and per-user rate limiting |
| `FallbackChainHandler` | Chain of Responsibility trying primary channel then fallback channels |
| `DeliveryObserver` | Observer notified on delivery success or failure |
| `NotificationService` | Priority queue + coordinator applying user preferences, fallback chain, and observers |

### 4. Concepts from Your Roadmap
- **Factory Method:** Instantiates channel senders cleanly by `ChannelType`.
- **Decorator Pattern:** Layers template formatting and per-user rate limiting around a `ChannelSender`.
- **Chain of Responsibility:** Routes across fallback channels when a channel fails.
- **Observer Pattern:** Publishes delivery outcomes to audit/metrics observers.

### 5. Your First Task (Before Coding)
1. How does `RateLimitedSenderDecorator` wrap a `ChannelSender` without changing `ChannelSender`'s interface?
2. How does a fallback chain (`SMS` $\rightarrow$ `EMAIL` $\rightarrow$ `PUSH`) work when `SMS` returns `false`?
3. Why process queued notifications by `Priority` (`HIGH` before `NORMAL` before `LOW`)?
4. How do we check `UserPreference` before attempting to send?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & Pipeline Design

```text
Priority Queue (HIGH > NORMAL > LOW)
  └── NotificationService
        ├── checks UserPreference
        ├── runs Fallback Chain: Primary Channel ──(fails)──► Fallback Channel
        │                           └── wrapped in RateLimitedDecorator + TemplateDecorator
        └── notifies DeliveryObserver(s)
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <memory>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class ChannelType {
    EMAIL,
    SMS,
    PUSH
};

enum class Priority {
    LOW = 0,
    NORMAL = 1,
    HIGH = 2
};

struct Notification {
    string recipientId;
    string title;
    string body;
    Priority priority = Priority::NORMAL;
    ChannelType primaryChannel = ChannelType::PUSH;
    int seqNumber = 0;
};

struct PriorityComparator {
    bool operator()(const Notification& a, const Notification& b) const {
        if (static_cast<int>(a.priority) != static_cast<int>(b.priority)) {
            return static_cast<int>(a.priority) < static_cast<int>(b.priority); // Higher priority first
        }
        return a.seqNumber > b.seqNumber; // FIFO within same priority
    }
};

struct UserPreference {
    string userId;
    vector<ChannelType> allowedChannels = {ChannelType::PUSH, ChannelType::EMAIL, ChannelType::SMS};
    int maxPerMinute = 5;
};

// ---------- ChannelSender & Decorators ----------

class ChannelSender {
public:
    virtual bool send(const Notification& n) = 0;
    virtual ~ChannelSender() = default;
};

class EmailSender : public ChannelSender {
public:
    bool send(const Notification& n) override {
        cout << "  [EMAIL -> " << n.recipientId << "] " << n.title << " | " << n.body << "\n";
        return true;
    }
};

class SmsSender : public ChannelSender {
private:
    bool simulateFailure;

public:
    explicit SmsSender(bool fail = false) : simulateFailure(fail) {}
    bool send(const Notification& n) override {
        if (simulateFailure) {
            cout << "  [SMS -> " << n.recipientId << "] Delivery failed (gateway error).\n";
            return false;
        }
        cout << "  [SMS -> " << n.recipientId << "] " << n.body << "\n";
        return true;
    }
};

class PushSender : public ChannelSender {
public:
    bool send(const Notification& n) override {
        cout << "  [PUSH -> " << n.recipientId << "] " << n.title << "\n";
        return true;
    }
};

// Decorator 1: Template / Prefix Formatting
class TemplateDecorator : public ChannelSender {
private:
    unique_ptr<ChannelSender> inner;
    string brandPrefix;

public:
    TemplateDecorator(unique_ptr<ChannelSender> wrapped, string prefix)
        : inner(move(wrapped)), brandPrefix(move(prefix)) {}

    bool send(const Notification& n) override {
        Notification formatted = n;
        formatted.body = "[" + brandPrefix + "] " + n.body;
        return inner->send(formatted);
    }
};

// Decorator 2: Per-User Rate Limiting
class RateLimitDecorator : public ChannelSender {
private:
    unique_ptr<ChannelSender> inner;
    int maxPerWindow;
    unordered_map<string, int> sentCount;

public:
    RateLimitDecorator(unique_ptr<ChannelSender> wrapped, int limitPerWindow)
        : inner(move(wrapped)), maxPerWindow(limitPerWindow) {}

    bool send(const Notification& n) override {
        int& used = sentCount[n.recipientId];
        if (used >= maxPerWindow) {
            cout << "  [RateLimit] Throttled notification for " << n.recipientId << "\n";
            return false;
        }
        ++used;
        return inner->send(n);
    }
};

// ---------- Factory Method ----------

class SenderFactory {
public:
    virtual unique_ptr<ChannelSender> createSender(ChannelType type, bool smsFail = false) const = 0;
    virtual ~SenderFactory() = default;
};

class DefaultSenderFactory : public SenderFactory {
public:
    unique_ptr<ChannelSender> createSender(ChannelType type, bool smsFail = false) const override {
        unique_ptr<ChannelSender> base;
        switch (type) {
            case ChannelType::EMAIL: base = make_unique<EmailSender>(); break;
            case ChannelType::SMS:   base = make_unique<SmsSender>(smsFail); break;
            case ChannelType::PUSH:  base = make_unique<PushSender>(); break;
        }
        auto templated = make_unique<TemplateDecorator>(move(base), "PracticalRupee");
        return make_unique<RateLimitDecorator>(move(templated), 3);
    }
};

// ---------- Observer ----------

class DeliveryObserver {
public:
    virtual void onDelivered(const string& recipientId, ChannelType ch, bool success) = 0;
    virtual ~DeliveryObserver() = default;
};

class ConsoleDeliveryObserver : public DeliveryObserver {
public:
    void onDelivered(const string& recipientId, ChannelType ch, bool success) override {
        string chName = (ch == ChannelType::EMAIL) ? "EMAIL" : (ch == ChannelType::SMS ? "SMS" : "PUSH");
        cout << "[Observer] User " << recipientId << " via " << chName
             << " -> " << (success ? "DELIVERED" : "FAILED") << "\n";
    }
};

// ---------- NotificationService ----------

class NotificationService {
private:
    priority_queue<Notification, vector<Notification>, PriorityComparator> pq;
    unordered_map<string, UserPreference> preferences;
    unordered_map<ChannelType, unique_ptr<ChannelSender>> senders;
    vector<DeliveryObserver*> observers;
    int seqCounter = 0;

    bool isChannelAllowed(const string& userId, ChannelType ch) const {
        auto it = preferences.find(userId);
        if (it == preferences.end()) return true;
        for (ChannelType allowed : it->second.allowedChannels) {
            if (allowed == ch) return true;
        }
        return false;
    }

public:
    NotificationService(const SenderFactory& factory, bool simulateSmsFailure = false) {
        senders[ChannelType::EMAIL] = factory.createSender(ChannelType::EMAIL, false);
        senders[ChannelType::SMS]   = factory.createSender(ChannelType::SMS, simulateSmsFailure);
        senders[ChannelType::PUSH]  = factory.createSender(ChannelType::PUSH, false);
    }

    void setUserPreference(const UserPreference& pref) {
        preferences[pref.userId] = pref;
    }

    void addObserver(DeliveryObserver* obs) {
        if (obs) observers.push_back(obs);
    }

    void enqueue(Notification n) {
        n.seqNumber = ++seqCounter;
        pq.push(move(n));
    }

    void processNext() {
        if (pq.empty()) return;
        Notification n = pq.top();
        pq.pop();

        // Fallback order: primaryChannel -> EMAIL -> PUSH
        vector<ChannelType> chain = {n.primaryChannel, ChannelType::EMAIL, ChannelType::PUSH};
        bool delivered = false;
        ChannelType usedChannel = n.primaryChannel;

        for (ChannelType ch : chain) {
            if (!isChannelAllowed(n.recipientId, ch)) continue;
            auto it = senders.find(ch);
            if (it != senders.end() && it->second->send(n)) {
                delivered = true;
                usedChannel = ch;
                break;
            }
        }

        for (DeliveryObserver* obs : observers) {
            if (obs) obs->onDelivered(n.recipientId, usedChannel, delivered);
        }
    }
};

// ---------- Demo ----------

int main() {
    DefaultSenderFactory factory;
    NotificationService svc(factory, true /* simulate SMS failure */);
    ConsoleDeliveryObserver obs;
    svc.addObserver(&obs);

    svc.setUserPreference(UserPreference{
        "U-Sahil",
        {ChannelType::SMS, ChannelType::EMAIL, ChannelType::PUSH},
        3
    });

    svc.enqueue(Notification{"U-Sahil", "Low Priority Digest", "Weekly summary", Priority::LOW, ChannelType::EMAIL});
    svc.enqueue(Notification{"U-Sahil", "Security OTP", "Code is 918273", Priority::HIGH, ChannelType::SMS});

    svc.processNext(); // HIGH priority processed first; SMS fails -> falls back to EMAIL
    svc.processNext(); // LOW priority processed next

    return 0;
}
```

**Output:**
```text
  [SMS -> U-Sahil] Delivery failed (gateway error).
  [EMAIL -> U-Sahil] Security OTP | [PracticalRupee] Code is 918273
[Observer] User U-Sahil via EMAIL -> DELIVERED
  [EMAIL -> U-Sahil] Low Priority Digest | [PracticalRupee] Weekly summary
[Observer] User U-Sahil via EMAIL -> DELIVERED
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Decorator Composition (`RateLimitDecorator` over `TemplateDecorator` over `ChannelSender`)
Every decorator implements `ChannelSender::send()`, so `TemplateDecorator` formats the message body and `RateLimitDecorator` enforces per-user send limits without touching `EmailSender`, `SmsSender`, or `PushSender`.

### 2. Priority Queue + Fallback Chain
`NotificationService` pops highest-priority notifications first (`HIGH` > `NORMAL` > `LOW`), tries the primary channel, and falls back to secondary allowed channels if delivery fails.

### 3. Complexity Table
Let $Q$ be queued notifications and $C$ be fallback channels:
- `enqueue()`: **$O(\log Q)$** heap push.
- `processNext()`: **$O(\log Q + C)$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Show How Patterns Compose:** Explain how Factory Method builds the sender stack, Decorator adds formatting/rate-limiting, Fallback tries backup channels, and Observer records outcomes.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you add fallback channel routing if a primary channel fails?
**Answer:** Iterate over an ordered fallback candidate list (`primaryChannel` followed by backup channels), skipping disallowed channels and stopping on the first `send()` returning `true`.

### Follow-Up 2: How do you support rich templating with dynamic variables without hardcoding?
**Answer:** Replace the simple prefix in `TemplateDecorator` with a `TemplateEngine` (`render(templateId, placeholdersMap)`) so templates can be updated from config without recompiling senders.

### Follow-Up 3: How do you prevent spamming users by enforcing per-user rate limits?
**Answer:** Wrap senders in `RateLimitDecorator` (or a per-user token/window limiter) before dispatch so excess notifications are throttled cleanly.

### Follow-Up 4: How do you make `processNext()` run asynchronously across worker threads?
**Answer:** Use a `std::mutex` + `std::condition_variable` around `pq` so worker threads wait when empty and pop items as soon as `enqueue()` notifies.

### Follow-Up 5: How do you support quiet hours (e.g., no `PUSH`/`SMS` at night except `HIGH` priority)?
**Answer:** Check timestamp hour and `n.priority == Priority::HIGH` in a quiet-hours policy filter before sending.

### Follow-Up 6: How do you track delivery receipts per notification ID?
**Answer:** Assign a unique `notificationId` on `Notification` and pass it into `DeliveryObserver::onDelivered(...)`.

### Follow-Up 7: How do you add a new channel like `SLACK` or `WEBHOOK`?
**Answer:** Add `ChannelType::SLACK`, implement `SlackSender : public ChannelSender`, and add a branch in `DefaultSenderFactory::createSender()`.

### Follow-Up 8: How do you ensure `DeliveryObserver` pointers never dangle?
**Answer:** Unregister observers on destruction or use `std::weak_ptr<DeliveryObserver>` with `std::shared_ptr`.
