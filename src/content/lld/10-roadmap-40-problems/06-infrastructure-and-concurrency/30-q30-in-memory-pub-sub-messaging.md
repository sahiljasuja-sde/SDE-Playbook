---
title: "Q30: In-Memory Pub/Sub Messaging"
order: 2130
difficulty: Medium
tags: [lld, cpp, pub-sub, observer-pattern, topic-routing, concurrency, messaging]
subsection: "LLD - Infrastructure and Concurrency"
---

# Q30: In-Memory Pub/Sub Messaging

An **In-Memory Pub/Sub Messaging System** decouples publishers from subscribers via named topics (and optional wildcard/prefix topic matching), supporting `subscribe`, `unsubscribe`, and `publish`, with safe subscriber delivery and bounded/asynchronous dispatch options.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an in-memory publish-subscribe broker allowing publishers to send messages to topics and subscribers to subscribe/unsubscribe cleanly.

### 2. Basic Requirements
1. Represent `PubSubMessage` (`topic`, `payload`, `timestampMs`, `messageId`).
2. Define a `Subscriber` interface (`onMessage(const PubSubMessage& msg)`) with unique subscriber IDs.
3. Support `subscribe(topic, subscriber)`, `unsubscribe(topic, subscriberId)`, and `publish(topic, payload)`.
4. Support wildcard/prefix topic patterns (e.g., `"orders.*"` or `"orders/"` prefix) alongside exact topic matches.
5. Ensure thread safety during concurrent `publish`, `subscribe`, and `unsubscribe` operations without holding locks across slow subscriber callbacks.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `PubSubMessage` | Holds message ID, topic, payload, and timestamp |
| `Subscriber` | Interface receiving messages via `onMessage(const PubSubMessage&)` and exposing `subscriberId()` |
| `TopicMatcher` | Matches exact topic names or prefix/wildcard patterns (e.g., `"alerts.*"`) |
| `PubSubBroker` | Manages topic subscriptions, message fan-out, and thread-safe publish/subscribe/unsubscribe |

### 4. Concepts from Your Roadmap
- **Pub/Sub & Observer Decoupling:** Publishers send to topics without knowing subscriber identities or count.
- **Snapshot Delivery & Concurrency:** Copying matching subscribers under a lock before invoking `onMessage()` avoids deadlocks if a subscriber unsubscribes or publishes inside its callback.

### 5. Your First Task (Before Coding)
1. Why is copying the list of matching subscribers under a lock before calling `onMessage()` safer than holding the broker lock during callbacks?
2. How should wildcard/prefix matching work for a subscription like `"metrics.*"` vs. an exact topic `"metrics.cpu"`?
3. What happens if a publisher publishes to a topic that currently has zero subscribers?
4. How do we prevent duplicate subscriptions from the same `subscriberId` on the same topic?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Topic Broker & Fan-Out Design

```text
Publisher ──(publish(topic, payload))──► PubSubBroker
                                          ├── exactSubscribers[topic]  ──► [Sub1, Sub2]
                                          └── patternSubscribers[prefix] ──► [Sub3 ("alerts.*")]
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct PubSubMessage {
    string messageId;
    string topic;
    string payload;
    long long timestampMs;
};

class Subscriber {
public:
    virtual string subscriberId() const = 0;
    virtual void onMessage(const PubSubMessage& msg) = 0;
    virtual ~Subscriber() = default;
};

class ConsoleSubscriber : public Subscriber {
private:
    string id;
    string label;

public:
    ConsoleSubscriber(string subId, string subLabel) : id(move(subId)), label(move(subLabel)) {}

    string subscriberId() const override { return id; }

    void onMessage(const PubSubMessage& msg) override {
        cout << "[" << label << " (" << id << ")] topic='" << msg.topic
             << "' payload='" << msg.payload << "'\n";
    }
};

class PubSubBroker {
private:
    // Exact topic -> list of subscribers
    unordered_map<string, vector<shared_ptr<Subscriber>>> exactSubs;
    // Wildcard prefix (e.g. "alerts." for pattern "alerts.*") -> list of subscribers
    unordered_map<string, vector<shared_ptr<Subscriber>>> prefixSubs;
    mutable mutex brokerMutex;
    int msgSeq = 0;

    static bool isWildcardPattern(const string& topicOrPattern, string& outPrefix) {
        if (!topicOrPattern.empty() && topicOrPattern.back() == '*') {
            outPrefix = topicOrPattern.substr(0, topicOrPattern.size() - 1);
            return true;
        }
        return false;
    }

    static bool startsWith(const string& str, const string& prefix) {
        return str.size() >= prefix.size() &&
               str.compare(0, prefix.size(), prefix) == 0;
    }

    static void addUniqueSub(vector<shared_ptr<Subscriber>>& list, const shared_ptr<Subscriber>& sub) {
        if (!sub) return;
        for (const auto& existing : list) {
            if (existing && existing->subscriberId() == sub->subscriberId()) {
                return;
            }
        }
        list.push_back(sub);
    }

    static void removeSubById(vector<shared_ptr<Subscriber>>& list, const string& subId) {
        list.erase(
            remove_if(list.begin(), list.end(),
                      [&](const shared_ptr<Subscriber>& s) { return !s || s->subscriberId() == subId; }),
            list.end()
        );
    }

public:
    void subscribe(const string& topicOrPattern, const shared_ptr<Subscriber>& sub) {
        if (topicOrPattern.empty() || !sub) return;
        lock_guard<mutex> lk(brokerMutex);
        string prefix;
        if (isWildcardPattern(topicOrPattern, prefix)) {
            addUniqueSub(prefixSubs[prefix], sub);
        } else {
            addUniqueSub(exactSubs[topicOrPattern], sub);
        }
    }

    void unsubscribe(const string& topicOrPattern, const string& subscriberId) {
        lock_guard<mutex> lk(brokerMutex);
        string prefix;
        if (isWildcardPattern(topicOrPattern, prefix)) {
            auto it = prefixSubs.find(prefix);
            if (it != prefixSubs.end()) removeSubById(it->second, subscriberId);
        } else {
            auto it = exactSubs.find(topicOrPattern);
            if (it != exactSubs.end()) removeSubById(it->second, subscriberId);
        }
    }

    size_t publish(const string& topic, const string& payload, long long nowMs = 0) {
        PubSubMessage msg;
        vector<shared_ptr<Subscriber>> targets;

        {
            lock_guard<mutex> lk(brokerMutex);
            msg = PubSubMessage{"MSG-" + to_string(++msgSeq), topic, payload, nowMs};

            auto exIt = exactSubs.find(topic);
            if (exIt != exactSubs.end()) {
                for (const auto& s : exIt->second) {
                    if (s) targets.push_back(s);
                }
            }

            for (const auto& [prefix, list] : prefixSubs) {
                if (startsWith(topic, prefix)) {
                    for (const auto& s : list) {
                        bool alreadyAdded = false;
                        for (const auto& t : targets) {
                            if (t->subscriberId() == s->subscriberId()) {
                                alreadyAdded = true;
                                break;
                            }
                        }
                        if (!alreadyAdded && s) {
                            targets.push_back(s);
                        }
                    }
                }
            }
        }

        // Deliver outside brokerMutex to prevent lock re-entrancy deadlocks
        for (const auto& s : targets) {
            s->onMessage(msg);
        }
        return targets.size();
    }
};

// ---------- Demo ----------

int main() {
    PubSubBroker broker;
    auto s1 = make_shared<ConsoleSubscriber>("SUB-1", "AuditLogger");
    auto s2 = make_shared<ConsoleSubscriber>("SUB-2", "AlertMonitor");

    broker.subscribe("orders.created", s1);
    broker.subscribe("orders.*", s2);

    broker.publish("orders.created", "{\"orderId\":\"ORD-101\"}", 1000);
    broker.unsubscribe("orders.*", "SUB-2");
    broker.publish("orders.created", "{\"orderId\":\"ORD-102\"}", 2000);
    return 0;
}
```

**Output:**
```text
[AuditLogger (SUB-1)] topic='orders.created' payload='{"orderId":"ORD-101"}'
[AlertMonitor (SUB-2)] topic='orders.created' payload='{"orderId":"ORD-101"}'
[AuditLogger (SUB-1)] topic='orders.created' payload='{"orderId":"ORD-102"}'
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Snapshot Fan-Out Outside the Lock
`publish()` gathers matching `shared_ptr<Subscriber>` targets under `brokerMutex` and invokes `s->onMessage(msg)` *after* releasing the lock. If a subscriber calls `unsubscribe()` or `publish()` inside `onMessage()`, it will never deadlock on `brokerMutex`.

### 2. Complexity Table
Let $E$ be exact subscribers on `topic` and $P$ be wildcard prefix buckets:
- `subscribe()` / `unsubscribe()`: **$O(E)$** on a single topic list.
- `publish()`: **$O(E + P \cdot \bar{S})$** where $\bar{S}$ is average subscribers per prefix bucket.

---

## Part 4: Revision Strategy & Interview Tips
- **Call Out Callback Re-Entrancy:** Explain why invoking callbacks while holding a mutex risks deadlocks when subscribers mutate subscriptions or publish follow-up events.
- **Deduplicate Exact + Wildcard Matches:** Note that a subscriber matching both an exact topic and a wildcard pattern shouldn't receive duplicate delivery for the same message if deduplicated.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle wildcard/prefix topic subscriptions cleanly?
**Answer:** Detect trailing wildcard patterns (such as `"orders.*"` -> prefix `"orders."`), store them in a prefix map, and match incoming topics using `startsWith(topic, prefix)`.

### Follow-Up 2: What if a subscriber is slow and blocks other subscribers from receiving messages?
**Answer:** Hand off `PubSubMessage` into a per-subscriber bounded queue (`BoundedBlockingQueue<PubSubMessage>`) drained by a dedicated worker thread so one slow consumer doesn't stall others.

### Follow-Up 3: How do you support message replay or retention for late subscribers?
**Answer:** Keep a bounded ring buffer (`deque<PubSubMessage>`) of the last $K$ messages per topic and replay matching history when a new subscriber subscribes with replay enabled.

### Follow-Up 4: Why use `std::shared_ptr<Subscriber>`?
**Answer:** Storing `shared_ptr<Subscriber>` keeps subscriber lifetimes safe while `targets` is copied and delivered outside `brokerMutex`.

### Follow-Up 5: How do you prevent duplicate subscriptions for the same `subscriberId`?
**Answer:** Check `existing->subscriberId() == sub->subscriberId()` inside `addUniqueSub()` before appending.

### Follow-Up 6: What if `publish()` is called on a topic with no subscribers?
**Answer:** It safely does nothing and returns `0` delivered subscribers.

### Follow-Up 7: How do you support unsubscribing across all topics for a `subscriberId`?
**Answer:** Iterate over `exactSubs` and `prefixSubs` under `brokerMutex` and call `removeSubById(list, subscriberId)` on each bucket.

### Follow-Up 8: How do you attach message metadata like `timestampMs` and `messageId`?
**Answer:** Populate `PubSubMessage` with a unique `messageId`, `topic`, `payload`, and `timestampMs` on every `publish()`.

## Additional Design Note: Asynchronous Delivery

For slow subscribers, enqueue delivery work so publishers do not run callbacks inline. Bound the delivery queue and choose an explicit policy for a full queue (block, reject, or drop according to the product contract). Snapshot subscriber handles while holding the registry lock, then invoke callbacks outside it.

Define worker shutdown and task-failure behavior: wake and join workers, decide whether pending messages drain, and prevent one throwing callback from silently terminating a worker. Ordering and at-least-once delivery require additional queue, acknowledgement, retry, and idempotency rules; a worker pool alone does not provide those guarantees.
