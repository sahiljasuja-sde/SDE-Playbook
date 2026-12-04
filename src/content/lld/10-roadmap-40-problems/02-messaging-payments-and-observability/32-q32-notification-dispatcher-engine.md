---
title: "Q32: Notification Dispatcher Engine"
order: 2132
difficulty: Medium
tags: [lld, cpp, strategy-pattern, factory-pattern, retry-policy, notifications]
subsection: "LLD - Messaging, Payments, and Observability"
---

# Q32: Notification Dispatcher Engine

A **Notification Dispatcher Engine** routes notifications across channels (**Email**, **SMS**, **Push**) via **Strategy / Factory**, enforces user preferences & quiet hours/rate limits, and retries transient channel failures with backoff.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a notification dispatcher sending messages via Email, SMS, and Push with channel selection, user preferences, retries, and delivery tracking.

### 2. Basic Requirements
1. Represent `NotificationRequest` (`notificationId`, `userId`, `channel`, `recipient`, `subject`, `body`, `createdAtSec`).
2. Support `EmailChannelSender`, `SmsChannelSender`, and `PushChannelSender` behind a `ChannelSender` interface.
3. Respect `UserNotificationPreference` (opted-out channels, quiet hours `[quietStartHour, quietEndHour)` for non-urgent messages, and per-user rate limits).
4. Retry transient send failures up to `maxRetries` with backoff and record final delivery status (`SENT`, `FAILED`, `SUPPRESSED`).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `ChannelType` | Enum (`EMAIL`, `SMS`, `PUSH`) |
| `NotificationRequest` | Holds ID, user ID, channel, recipient, title/subject, body, and urgent flag |
| `ChannelSender` | Interface delivering a `NotificationRequest` and returning `SendResult{bool ok, bool retryable}` |
| `EmailSender`, `SmsSender`, `PushSender` | Concrete channel senders |
| `UserPreference` | Stores disabled channels, quiet hours window, and max notifications per window |
| `NotificationDispatcher` | Applies preferences/suppression, dispatches via channel sender, retries transient failures, and logs delivery state |

### 4. Concepts from Your Roadmap
- **Strategy / Channel Abstraction:** Decouples delivery mechanics per channel (`EMAIL`, `SMS`, `PUSH`) from orchestration.
- **Policy Guards (Preferences, Quiet Hours, Retries):** Centralizes suppression rules and bounded retry logic cleanly.

### 5. Your First Task (Before Coding)
1. Why check user channel opt-outs and quiet hours *before* calling an external SMS/Email provider?
2. What is the difference between a transient failure (network timeout / 429) and a permanent failure (invalid address / unsubscribed user)?
3. When should an urgent alert bypass quiet hours vs. a normal promotional message?
4. How should `NotificationDispatcher` record delivery outcome for observability/audit?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Notification Routing & Retry Flow

```text
NotificationRequest
  ├── UserPreference check (channel enabled? quiet hours? quota?)
  │     └── Suppressed ──► status = SUPPRESSED
  └── ChannelSender (Email / SMS / Push)
        ├── Success ──► status = SENT
        └── Transient fail + retries left ──► retry up to maxRetries
              └── Exhausted / permanent fail ──► status = FAILED
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class ChannelType {
    EMAIL,
    SMS,
    PUSH
};

enum class DeliveryStatus {
    SENT,
    FAILED,
    SUPPRESSED
};

struct NotificationRequest {
    string id;
    string userId;
    ChannelType channel;
    string recipient;
    string body;
    bool urgent = false;
    int hourOfDay = 12; // 0..23
};

struct SendResult {
    bool success;
    bool retryable;
    string detail;
};

struct UserPreference {
    unordered_set<ChannelType> mutedChannels;
    int quietStartHour = 22; // 10 PM
    int quietEndHour = 7;    // 7 AM
    int maxPerHour = 10;
    int sentInCurrentHour = 0;

    bool isQuietHour(int hour) const {
        if (quietStartHour == quietEndHour) return false;
        if (quietStartHour < quietEndHour) {
            return hour >= quietStartHour && hour < quietEndHour;
        }
        // Wraps midnight, e.g., 22..7
        return hour >= quietStartHour || hour < quietEndHour;
    }
};

// ---------- Channel Senders ----------

class ChannelSender {
public:
    virtual ChannelType channel() const = 0;
    virtual SendResult send(const NotificationRequest& req, int attempt) = 0;
    virtual ~ChannelSender() = default;
};

class EmailSender : public ChannelSender {
public:
    ChannelType channel() const override { return ChannelType::EMAIL; }
    SendResult send(const NotificationRequest& req, int) override {
        if (req.recipient.find('@') == string::npos) {
            return SendResult{false, false, "Invalid email address"};
        }
        return SendResult{true, false, "Email delivered to " + req.recipient};
    }
};

class SmsSender : public ChannelSender {
private:
    bool failFirstAttempt;

public:
    explicit SmsSender(bool simulateTransientFailure = true)
        : failFirstAttempt(simulateTransientFailure) {}

    ChannelType channel() const override { return ChannelType::SMS; }
    SendResult send(const NotificationRequest& req, int attempt) override {
        if (failFirstAttempt && attempt == 0) {
            return SendResult{false, true, "SMS gateway 503 transient timeout"};
        }
        return SendResult{true, false, "SMS delivered to " + req.recipient};
    }
};

class PushSender : public ChannelSender {
public:
    ChannelType channel() const override { return ChannelType::PUSH; }
    SendResult send(const NotificationRequest& req, int) override {
        return SendResult{true, false, "Push sent to device " + req.recipient};
    }
};

// ---------- Dispatcher ----------

class NotificationDispatcher {
private:
    unordered_map<ChannelType, unique_ptr<ChannelSender>> senders;
    unordered_map<string, UserPreference> preferences;
    unordered_map<string, DeliveryStatus> deliveryLog;
    int maxRetries;

public:
    explicit NotificationDispatcher(int retries = 2) : maxRetries(max(0, retries)) {}

    void registerSender(unique_ptr<ChannelSender> s) {
        if (!s) return;
        ChannelType ch = s->channel();
        senders[ch] = move(s);
    }

    void setUserPreference(const string& userId, const UserPreference& pref) {
        preferences[userId] = pref;
    }

    DeliveryStatus dispatch(const NotificationRequest& req) {
        UserPreference& pref = preferences[req.userId];

        if (pref.mutedChannels.find(req.channel) != pref.mutedChannels.end()) {
            deliveryLog[req.id] = DeliveryStatus::SUPPRESSED;
            cout << "[Suppressed] " << req.id << " -> channel muted by user\n";
            return DeliveryStatus::SUPPRESSED;
        }

        if (!req.urgent && pref.isQuietHour(req.hourOfDay)) {
            deliveryLog[req.id] = DeliveryStatus::SUPPRESSED;
            cout << "[Suppressed] " << req.id << " -> quiet hours\n";
            return DeliveryStatus::SUPPRESSED;
        }

        if (pref.sentInCurrentHour >= pref.maxPerHour) {
            deliveryLog[req.id] = DeliveryStatus::SUPPRESSED;
            cout << "[Suppressed] " << req.id << " -> per-user rate limit reached\n";
            return DeliveryStatus::SUPPRESSED;
        }

        auto sIt = senders.find(req.channel);
        if (sIt == senders.end() || !sIt->second) {
            deliveryLog[req.id] = DeliveryStatus::FAILED;
            return DeliveryStatus::FAILED;
        }

        for (int attempt = 0; attempt <= maxRetries; ++attempt) {
            SendResult res = sIt->second->send(req, attempt);
            if (res.success) {
                pref.sentInCurrentHour += 1;
                deliveryLog[req.id] = DeliveryStatus::SENT;
                cout << "[Sent] " << req.id << " (attempt " << (attempt + 1) << "): " << res.detail << "\n";
                return DeliveryStatus::SENT;
            }
            if (!res.retryable) {
                break;
            }
            cout << "[Retry] " << req.id << " attempt " << (attempt + 1)
                 << " failed (" << res.detail << "), retrying...\n";
        }

        deliveryLog[req.id] = DeliveryStatus::FAILED;
        cout << "[Failed] " << req.id << " -> exhausted retries or non-retryable error\n";
        return DeliveryStatus::FAILED;
    }
};

// ---------- Demo ----------

int main() {
    NotificationDispatcher dispatcher(2);
    dispatcher.registerSender(make_unique<EmailSender>());
    dispatcher.registerSender(make_unique<SmsSender>(true));
    dispatcher.registerSender(make_unique<PushSender>());

    UserPreference pref;
    pref.mutedChannels.insert(ChannelType::PUSH);
    pref.quietStartHour = 22;
    pref.quietEndHour = 7;
    dispatcher.setUserPreference("U1", pref);

    dispatcher.dispatch(NotificationRequest{"N-1", "U1", ChannelType::PUSH, "dev-9", "Promo", false, 14});
    dispatcher.dispatch(NotificationRequest{"N-2", "U1", ChannelType::SMS, "+919900000000", "OTP 4821", true, 23});
    dispatcher.dispatch(NotificationRequest{"N-3", "U1", ChannelType::EMAIL, "sahil@example.com", "Summary", false, 23});
    return 0;
}
```

**Output:**
```text
[Suppressed] N-1 -> channel muted by user
[Retry] N-2 attempt 1 failed (SMS gateway 503 transient timeout), retrying...
[Sent] N-2 (attempt 2): SMS delivered to +919900000000
[Suppressed] N-3 -> quiet hours
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Preference Filtering + Retryable vs. Non-Retryable Failures
`dispatch()` evaluates channel opt-out, quiet hours (including midnight wrap-around `22..7` unless `req.urgent` is true), and rate limits first. When calling `ChannelSender::send()`, non-retryable failures (`res.retryable == false`) abort immediately, while retryable failures retry up to `maxRetries`.

### 2. Complexity Table
Let $R$ be retry attempts (`maxRetries + 1`):
- `dispatch()`: **$O(R)$** channel send calls plus $O(1)$ map lookups.

---

## Part 4: Revision Strategy & Interview Tips
- **Distinguish `SUPPRESSED` from `FAILED`:** User opt-outs/quiet hours are deliberate policy suppressions (`SUPPRESSED`), whereas provider/delivery errors are `FAILED`.
- **Handle Midnight-Wrapping Quiet Hours:** Show `quietStartHour > quietEndHour` (`22` to `7`) explicitly.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle notification retries without blocking the caller thread?
**Answer:** Enqueue failed retryable `NotificationRequest`s into a delayed/retry queue drained by a background worker thread with backoff instead of sleeping inside the caller's request thread.

### Follow-Up 2: How do you enforce user preferences (e.g., quiet hours, opted-out channels)?
**Answer:** Store a `UserPreference` per `userId` (`mutedChannels`, `quietStartHour`, `quietEndHour`, `maxPerHour`) and evaluate it at the start of `dispatch()`, returning `DeliveryStatus::SUPPRESSED` when triggered.

### Follow-Up 3: How do you support multi-channel fallback (e.g., Push fails -> send SMS)?
**Answer:** Pass an ordered fallback list of channels (e.g., `[PUSH, SMS]`) and try the next channel in sequence if the primary channel returns `DeliveryStatus::FAILED`.

### Follow-Up 4: Why check `if (!res.retryable) break;`?
**Answer:** Retrying invalid recipients or permanent rejections wastes quota and adds latency without helping.

### Follow-Up 5: How do you support urgent alerts during quiet hours?
**Answer:** Set `req.urgent = true` and skip the quiet-hours check when `req.urgent` is true.

### Follow-Up 6: How do you inspect delivery status for a given `notificationId`?
**Answer:** Look up `deliveryLog[notificationId]` in the recorded `unordered_map<string, DeliveryStatus>`.

### Follow-Up 7: How do you make `NotificationDispatcher` thread-safe?
**Answer:** Guard `preferences`, `deliveryLog`, and `senders` with a `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 8: How do you add a new channel (like WhatsApp or Slack) later?
**Answer:** Implement `ChannelSender` for `WhatsAppSender` and register it with `registerSender()` without modifying `NotificationDispatcher`'s orchestration loop.
