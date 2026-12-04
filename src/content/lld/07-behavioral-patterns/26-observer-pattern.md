---
title: Observer Pattern
order: 1026
difficulty: Beginner
tags: [lld, cpp, design-patterns, behavioral, observer, pub-sub]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Pattern: Observer

**Observer** defines a **one-to-many dependency** between a subject ("Publisher") and multiple dependent observers ("Subscribers") so that when the subject's state changes, all registered observers are notified automatically.

In simple words:
When something important changes in one place—like a price drop, build completion, or order status update—every interested subscriber gets notified without the publisher hardcoding who each listener is.

---

### 1. Real-Life Example: Stock Price / Deal Alert Watchlist

Suppose you subscribe to alerts for a stock or product price drop:
- A **PriceTracker** (Subject) monitors the live price.
- **EmailAlertObserver**, **PushAlertObserver**, and **AuditLogObserver** register interest.
- As soon as the price crosses a threshold, `PriceTracker` iterates through its active observers and notifies them—without needing to know their internal implementation details.

---

### 2. How Observer Works in C++

Let's implement a clean `StockTicker` subject and `PriceObserver` subscribers using non-owning pointers (`PriceObserver*`) with explicit registration/unregistration so destroyed observers don't dangle.

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>
using namespace std;

class PriceObserver {
public:
    virtual void onPriceChanged(const string& symbol, double newPrice) = 0;
    virtual ~PriceObserver() = default;
};

class StockTicker {
private:
    string symbol;
    double price;
    vector<PriceObserver*> observers;

    void notifyAll() {
        for (PriceObserver* obs : observers) {
            if (obs != nullptr) {
                obs->onPriceChanged(symbol, price);
            }
        }
    }

public:
    StockTicker(string tickerSymbol, double initialPrice)
        : symbol(move(tickerSymbol)), price(initialPrice) {}

    void subscribe(PriceObserver* obs) {
        if (obs != nullptr &&
            find(observers.begin(), observers.end(), obs) == observers.end()) {
            observers.push_back(obs);
        }
    }

    void unsubscribe(PriceObserver* obs) {
        observers.erase(remove(observers.begin(), observers.end(), obs), observers.end());
    }

    void updatePrice(double nextPrice) {
        price = nextPrice;
        notifyAll();
    }
};

class MobileAlertSubscriber : public PriceObserver {
private:
    string user;

public:
    explicit MobileAlertSubscriber(string userName) : user(move(userName)) {}

    void onPriceChanged(const string& symbol, double newPrice) override {
        cout << "[Push -> " << user << "] " << symbol << " is now Rs. " << newPrice << "\n";
    }
};

class AnalyticsLoggerSubscriber : public PriceObserver {
public:
    void onPriceChanged(const string& symbol, double newPrice) override {
        cout << "[AnalyticsLog] Recorded tick for " << symbol << ": " << newPrice << "\n";
    }
};

int main() {
    StockTicker ticker("NIFTY50", 24500.0);
    MobileAlertSubscriber sahilAlert("Sahil");
    AnalyticsLoggerSubscriber logger;

    ticker.subscribe(&sahilAlert);
    ticker.subscribe(&logger);

    ticker.updatePrice(24620.0);

    ticker.unsubscribe(&logger);
    ticker.updatePrice(24480.0);

    return 0;
}
```

**Output:**
```text
[Push -> Sahil] NIFTY50 is now Rs. 24620
[AnalyticsLog] Recorded tick for NIFTY50: 24620
[Push -> Sahil] NIFTY50 is now Rs. 24480
```

---

### 3. Understand the Important Parts

#### A. Watch Out for Dangling Observers & Re-Entrancy
If an observer is destroyed without calling `unsubscribe()`—or unsubscribes itself *inside* `onPriceChanged()`—iterating directly over a raw vector can invalidate iterators or dereference freed memory. Using `std::weak_ptr` or safe unsubscribe handling prevents lifetime bugs in production code.

#### B. Observer vs. Event Broker / Pub-Sub
- **In-process Observer:** Subject maintains subscriber references directly and notifies them synchronously during state changes.
- **Event Bus / Message Broker:** Decouples publishers and subscribers further through named topics/queues and asynchronous delivery.

---

### 4. What Happens Internally?

```text
StockTicker::updatePrice(24620.0)
  └── notifyAll()
        ├──► MobileAlertSubscriber::onPriceChanged("NIFTY50", 24620.0)
        └──► AnalyticsLoggerSubscriber::onPriceChanged("NIFTY50", 24620.0)
```

---

### 5. Observer vs. Pub-Sub Broker

| Aspect | Classic Observer | Topic / Event Broker (Pub-Sub) |
| :--- | :--- | :--- |
| **Knowledge of Counterpart** | Observers subscribe to a concrete/known Subject | Publishers and subscribers only know event types/topics |
| **Execution Timing** | Typically synchronous on state change | Often asynchronous or queued across threads/processes |
| **Best Fit** | Tightly coupled in-memory UI/domain state updates | Decoupled event fan-out, background workers, multi-service events |

---

### 6. Interview Answer

> *"The Observer pattern sets up a one-to-many subscription model where a subject notifies registered observers automatically whenever its state changes, keeping the publisher decoupled from concrete listener implementations. In C++, I pay close attention to observer lifetimes and unsubscription safety—using weak references or clean unsubscribe hooks—so destroyed listeners never cause dangling pointers."*

**The Key Idea:** Keep publishers decoupled from listeners via subscription/notification, and guard observer lifetimes carefully.
