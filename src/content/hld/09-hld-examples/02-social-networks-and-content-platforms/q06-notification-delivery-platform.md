---
title: "Q6: Design a Notification Delivery Platform"
order: 1306
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q06]
---

# Q6: Design a Notification Delivery Platform — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed notification delivery platform accepts notification requests from internal microservices (order confirmations, OTPs, payment alerts, social mentions, marketing campaigns) and dispatches them reliably across multiple channels (**Push [APNs / FCM], SMS, Email, In-App / WebSocket**) with priority handling, rate limiting, retries, and observability.

In Tier-1 interviews, Q6 tests **asynchronous decoupled pipelines (message queues/streams), priority queues & rate limiting (per-user fatigue caps & provider limits), idempotency/deduplication, provider failover & dead-letter queues (DLQs), and user preference/template management**.

---

## 2. Clarifying Questions to Ask First
1. **Channels & Priorities:** Which channels are in scope (`Push`, `SMS`, `Email`, `In-App`), and do we distinguish **high-priority transactional** messages (e.g., OTPs, 2FA, payment alerts) from **low-priority bulk/marketing** messages?
2. **Delivery Guarantees & Latency:** What is the target latency for urgent/OTP notifications (e.g., `< 2–5 seconds`), and is at-least-once delivery with idempotency acceptable?
3. **User Preferences & Quiet Hours:** Can users opt out by channel/category or set quiet hours/frequency caps?
4. **Scale & Burstiness:** What is daily notification volume and peak burst rate (e.g., flash sale or system alert storm)?
5. **Tracking & Compliance:** Do we need delivery/open/click receipts, PII/secret redaction, and unsubscribe/regulatory compliance?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a platform sends `100M` notifications/day (`~1,157/sec` average, `~10,000/sec` peak during campaign bursts):
- **Channel Split (Example Assumption):** `60%` Push (`60M/day`), `25%` Email (`25M/day`), `15%` SMS (`15M/day`).
- **Queue & Worker Sizing:** At `10,000` peak events/sec, if an average worker takes `~50 ms` (including external provider call/timeout), `10,000 * 0.05 s` $\approx 500$ concurrent worker slots needed across channel pools (plus retry buffer).
- **Notification Log / Audit Storage:** `100M` records/day at `~400 bytes` metadata/status $\approx 40\text{ GB/day}$ (`~14.6 TB/year` or partitioned/tiered to cold storage after retention).

---

## 4. API Design & Data Model

### REST / gRPC APIs
- **Send Notification:** `POST /api/v1/notifications/send`
  - Headers: `Idempotency-Key: <uuid>`
  - Request: `{"user_id": "u_42", "template_id": "order_shipped", "params": {"order_id": "O-901"}, "channels": ["push", "email"], "priority": "HIGH"}`
  - Response (`202 Accepted`): `{"notification_id": "ntf_8812", "status": "QUEUED"}`
- **Update User Preferences:** `PUT /api/v1/users/{user_id}/notification-preferences`
- **Provider Webhook / Delivery Receipt:** `POST /api/v1/webhooks/providers/{provider_name}`

### Core Data Models
- **Notification Request / Audit State (`notifications`):** `notification_id` (`PK`), `idempotency_key` (unique), `user_id`, `template_id`, `priority`, `status` (`QUEUED`, `SENT`, `DELIVERED`, `FAILED`, `SUPPRESSED`), `created_at`, `updated_at`.
- **User Preferences & Device Tokens (`user_preferences`, `device_tokens`):** `user_id`, `channel`, `category`, `opted_out`, `quiet_hours`, `fcm_or_apns_token`, `platform` (`ios`/`android`).
- **Templates (`notification_templates`):** `template_id`, `locale`, `channel`, `subject_tmpl`, `body_tmpl`, `version`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Upstream Services] --(POST /send + Idempotency-Key)--> [Notification API / Auth / Rate Limit]
                                                                |
                                            +-------------------+-------------------+
                                            v                                       v
                               [High-Priority Queue/Topic]             [Bulk/Low-Priority Queue/Topic]
                                   (OTPs, Alerts)                        (Promos, Digests)
                                            |                                       |
                                            +-------------------+-------------------+
                                                                v
                                                [Orchestrator / Prefs / Renderer]
                                                 ├── Dedupe & User Prefs Check
                                                 ├── Per-User Fatigue / Provider Cap
                                                 └── Channel Workers -> [APNs / FCM / SMS / SES]
                                                                           |
                                                               (On persistent failure)
                                                                           v
                                                                      [DLQ + Alerting]
```

### Real-World Examples & Industry Patterns
- **Multi-Provider Failover & Routing:** High-scale notification systems wrap third-party SMS/Email/Push gateways (APNs, FCM, Twilio/Vonage, SES/SendGrid) behind provider adapters so if Provider A has elevated errors or rate limits, traffic can shift or fall back to Provider B with exponential backoff + jitter.
- **Priority Isolation (Noisy-Neighbor Protection):** Marketing/promotional batch jobs can enqueue millions of messages in seconds; isolating `HIGH` priority (OTPs/security alerts) onto dedicated queues/worker pools prevents bulk campaigns from delaying time-sensitive OTPs.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Decouple & Prioritize:** *"I'll accept requests via an idempotent API, persist/enqueue onto priority-separated queues or topics so OTPs never wait behind bulk promos, and use dedicated channel workers."*
2. **Enforce Policy & Idempotency:** *"Before calling external providers, workers check idempotency keys, user opt-outs/quiet hours, and per-user frequency caps, then render localized templates."*
3. **Handle External Flakiness Safely:** *"Because third-party APNs/FCM/SMS gateways have rate limits and transient errors, I'll use bounded retries with exponential backoff + jitter, multi-provider fallback where supported, and a Dead-Letter Queue (DLQ) for poison or persistently failing payloads."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent duplicate notifications when upstream services retry on timeouts?
Require an **`Idempotency-Key`** on `POST /notifications/send` (or derive a deterministic deduplication key like `event_type + entity_id + channel` where appropriate). Store the key with a TTL/state in a fast store or unique constraint before enqueuing: if a duplicate arrives while `IN_PROGRESS` or already `SENT`, return the existing `notification_id` without re-enqueuing or calling the external push/SMS gateway twice.

### Follow-Up 2: How do you prevent a marketing campaign from starving OTPs, and how do you respect rate limits?
- **Separate Priority Queues / Topics & Worker Pools:** Route `HIGH` (OTP, fraud alert) vs. `LOW` (promo, digest) to distinct queues with reserved worker capacity so a 10M-message promo blast cannot block urgent auth codes.
- **Two-Tier Rate Limiting:** Enforce **per-user fatigue limits** (e.g., max `5` non-critical push messages/hour) and **per-provider throughput limits** (token bucket matching APNs/FCM/SMS carrier quotas) so you don't trigger `429` bans or throttle legitimate traffic.

### Follow-Up 3: How do you handle retries, provider outages, and Dead-Letter Queues (DLQs)?
- Transient network/5xx errors use **exponential backoff with jitter** (e.g., `1s, 2s, 4s, 8s` + random jitter to avoid retry thundering herds) up to `max_attempts`.
- Permanent errors (invalid device token, unsubscribed address, malformed template) skip retries or move immediately after max retries to a **DLQ** where engineers can inspect, fix, and replay safely without blocking healthy queue traffic.

<!-- HLD_CODE_TAB -->

# Q6: C++17 LLD Implementation & Interview Follow-Ups — Notification Delivery Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Notification Delivery Engine** with:
- **Idempotency & Deduplication** keyed by `idempotencyKey`.
- **Priority Scheduling (`HIGH` before `LOW`)** using a max-heap priority queue.
- **User Opt-Out / Channel Preference Enforcement** & **Per-User Rate Limiting**.
- **Retry with Exponential Backoff + Dead-Letter Queue (DLQ)** when simulated external providers fail transiently or permanently.

---

## 2. Complete C++17 Code (`notification_platform_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <queue>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class Priority { LOW = 0, HIGH = 1 };
enum class Channel { PUSH, SMS, EMAIL };
enum class DeliveryStatus { QUEUED, SENT, SUPPRESSED, DLQ };

struct NotificationTask {
    string notificationId;
    string idempotencyKey;
    string userId;
    Channel channel;
    Priority priority;
    string message;
    long long createdAtSec;
    long long nextAttemptAtSec;
    int attempts = 0;
    int maxAttempts = 3;
};

struct PriorityComparator {
    bool operator()(const NotificationTask& a, const NotificationTask& b) const {
        if (static_cast<int>(a.priority) != static_cast<int>(b.priority)) {
            return static_cast<int>(a.priority) < static_cast<int>(b.priority); // HIGH first
        }
        return a.nextAttemptAtSec > b.nextAttemptAtSec; // Earlier due time first
    }
};

class NotificationEngine {
private:
    mutable mutex mtx;
    uint64_t seq = 0;

    unordered_map<string, string> idemToNotifId;
    unordered_map<string, DeliveryStatus> statusById;
    // suppressed: userId -> set of opted-out channels
    unordered_map<string, unordered_set<int>> optedOut;
    // simple per-user send timestamps for rate cap
    unordered_map<string, vector<long long>> userSendTimes;
    size_t maxPerUserPerWindow;
    long long windowSec;

    priority_queue<NotificationTask, vector<NotificationTask>, PriorityComparator> queue;
    vector<NotificationTask> dlq;

    bool isRateLimited(const string& userId, long long nowSec) {
        auto& times = userSendTimes[userId];
        vector<long long> kept;
        for (long long t : times) {
            if ((nowSec - t) < windowSec) kept.push_back(t);
        }
        if (kept.size() >= maxPerUserPerWindow) {
            times = move(kept);
            return true;
        }
        kept.push_back(nowSec);
        times = move(kept);
        return false;
    }

public:
    NotificationEngine(size_t maxPerUser = 3, long long winSec = 60)
        : maxPerUserPerWindow(maxPerUser), windowSec(winSec) {}

    void optOutChannel(const string& userId, Channel ch) {
        lock_guard<mutex> lk(mtx);
        optedOut[userId].insert(static_cast<int>(ch));
    }

    string enqueue(const string& idempotencyKey, const string& userId, Channel ch,
                   Priority prio, const string& message, long long nowSec,
                   int maxAttempts = 3) {
        lock_guard<mutex> lk(mtx);
        auto it = idemToNotifId.find(idempotencyKey);
        if (it != idemToNotifId.end()) {
            return it->second; // Idempotent return of existing notification ID
        }

        string id = "ntf_" + to_string(++seq);
        idemToNotifId[idempotencyKey] = id;
        statusById[id] = DeliveryStatus::QUEUED;

        queue.push(NotificationTask{
            id, idempotencyKey, userId, ch, prio, message, nowSec, nowSec, 0, maxAttempts
        });
        return id;
    }

    // Processes due tasks; providerSim(task) returns true on send success, false on failure
    template <typename ProviderFn>
    void dispatchDue(long long nowSec, ProviderFn&& providerSim) {
        lock_guard<mutex> lk(mtx);
        vector<NotificationTask> deferred;

        while (!queue.empty()) {
            NotificationTask task = queue.top();
            if (task.nextAttemptAtSec > nowSec) {
                deferred.push_back(task);
                queue.pop();
                continue;
            }
            queue.pop();

            // 1. Check user channel preference
            if (optedOut[task.userId].count(static_cast<int>(task.channel))) {
                statusById[task.notificationId] = DeliveryStatus::SUPPRESSED;
                cout << "[SUPPRESSED] " << task.notificationId << " user opted out\n";
                continue;
            }

            // 2. Check per-user rate limit (allow HIGH priority OTPs through)
            if (task.priority != Priority::HIGH && isRateLimited(task.userId, nowSec)) {
                statusById[task.notificationId] = DeliveryStatus::SUPPRESSED;
                cout << "[THROTTLED] " << task.notificationId << " user rate cap reached\n";
                continue;
            }

            // 3. Attempt external provider send
            task.attempts++;
            bool delivered = providerSim(task);
            if (delivered) {
                statusById[task.notificationId] = DeliveryStatus::SENT;
                cout << "[SENT] " << task.notificationId << " prio="
                     << (task.priority == Priority::HIGH ? "HIGH" : "LOW")
                     << " msg='" << task.message << "'\n";
            } else if (task.attempts < task.maxAttempts) {
                long long backoffSec = 1LL << (task.attempts - 1); // 1s, 2s, 4s...
                task.nextAttemptAtSec = nowSec + backoffSec;
                deferred.push_back(task);
                cout << "[RETRY] " << task.notificationId << " attempt=" << task.attempts
                     << " nextAt=" << task.nextAttemptAtSec << "\n";
            } else {
                statusById[task.notificationId] = DeliveryStatus::DLQ;
                dlq.push_back(task);
                cout << "[DLQ] " << task.notificationId << " exhausted retries\n";
            }
        }

        for (auto& d : deferred) {
            queue.push(move(d));
        }
    }

    size_t dlqSize() const {
        lock_guard<mutex> lk(mtx);
        return dlq.size();
    }
};

int main() {
    NotificationEngine engine(/*maxPerUser=*/2, /*winSec=*/60);
    engine.optOutChannel("u_1", Channel::EMAIL);

    // Enqueue LOW promo first, then HIGH OTP second -> HIGH runs first!
    engine.enqueue("idem-1", "u_1", Channel::PUSH, Priority::LOW, "Flash sale 20% off", 100);
    engine.enqueue("idem-2", "u_1", Channel::SMS, Priority::HIGH, "Your OTP is 492810", 100);
    // Duplicate idempotency key is ignored
    engine.enqueue("idem-2", "u_1", Channel::SMS, Priority::HIGH, "Your OTP is 492810", 100);
    // Suppressed email
    engine.enqueue("idem-3", "u_1", Channel::EMAIL, Priority::LOW, "Weekly newsletter", 100);
    // Task that fails all attempts -> moves to DLQ
    engine.enqueue("idem-4", "u_2", Channel::PUSH, Priority::LOW, "Failing webhook alert", 100, 2);

    int failCount = 0;
    auto simProvider = [&](const NotificationTask& t) {
        if (t.message == "Failing webhook alert") {
            ++failCount;
            return false;
        }
        return true;
    };

    engine.dispatchDue(100, simProvider);
    engine.dispatchDue(102, simProvider); // Retries task at backoff +1s -> moves to DLQ
    cout << "DLQ count: " << engine.dlqSize() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread notification_platform_lld.cpp -o notification_platform_lld
./notification_platform_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`PriorityComparator`:** Orders `Priority::HIGH` ahead of `Priority::LOW`, and breaks ties by earliest `nextAttemptAtSec` so due retries run promptly.
- **Exponential Backoff & DLQ:** Retries failed non-suppressed tasks up to `maxAttempts` (`1s, 2s, ...`), then moves exhausted tasks into `dlq` without dropping or looping infinitely.

### Implementation-Focused Follow-Ups
1. **In `dispatchDue`, why are `nextAttemptAtSec > nowSec` items put into `deferred` and pushed back after the loop?**
   - Because `std::priority_queue` only exposes `top()`; popping non-due items into a temporary `deferred` vector lets us inspect deeper elements or retries without mutating `nowSec` mid-scan.
2. **What happens if the process crashes right after `providerSim(task)` succeeds on the external network, before `statusById` is persisted?**
   - On restart, if the task was still marked `QUEUED`, a retry could send again—which is why downstream/provider idempotency and tracking `SENT` atomically alongside queue ack/state matter.
3. **Why did we exempt `Priority::HIGH` from `isRateLimited` in the example?**
   - Security OTPs and critical alerts generally shouldn't be blocked by marketing/non-critical fatigue caps (though abuse protection still applies at auth/rate-limit layers).
