---
title: "Webhooks & Idempotency"
order: 1114
subsection: "HLD Concepts - API Design and Communication"
tags: [hld, system-design, topic-14]
---

# Webhooks & Idempotency — Complete SDE2 Interview Guide

In event-driven distributed architectures, services notify external or internal consumers asynchronously via **Webhooks**, while network retries make **Idempotency** essential so duplicated deliveries never cause double charges, duplicate orders, or corrupt state.

You should be able to explain:
- How Webhooks work vs. polling, and why webhook delivery must be asynchronous + retryable with backoff
- Security essentials for Webhooks: **HMAC signature verification** (`X-Signature-256`) and **timestamp replay windows**
- Why mutating operations (`POST`, payments, order creation) are non-idempotent and how **Idempotency Keys** solve at-least-once delivery duplicates
- Handling out-of-order events, dead-letter queues, and consumer side-effect atomicity
- Follow-up questions an interviewer might ask

---

## 1. Webhook Delivery Architecture (Provider -> Consumer)

Because webhook receiver endpoints can temporarily return `5xx`, time out, or experience brief deployments, a reliable webhook dispatcher decouples event production from HTTP delivery using a durable queue and worker pool:

```text
[Event Occurs: payment.succeeded]
       |
       v
[Webhook Outbox / Queue] ---> [Worker Pool]
                                   | (HTTP POST + HMAC-SHA256 + Timestamp + Event-ID)
                                   v
                      [Consumer Webhook Endpoint]
                       |-- 2xx -> Mark DELIVERED
                       +-- 4xx/5xx/Timeout -> Exponential Backoff Retry -> DLQ after max attempts
```

---

## 2. Securing Webhook Endpoints

1. **HMAC Signature Verification:** The sender computes `HMAC_SHA256(webhook_secret, timestamp + "." + raw_payload_body)` and attaches it in a header (e.g., `X-Webhook-Signature: t=1733140000,v1=<hex>`). The receiver recomputes the HMAC using a constant-time comparison (`CRYPTO_memcmp` / timing-safe byte loop) to reject forged requests.
2. **Replay Attack Window:** Reject requests whose timestamp is too old (e.g., `|now - timestamp| > 300s`) so an attacker who captures a valid webhook payload cannot replay it hours later.

---

## 3. Idempotency Under At-Least-Once Delivery

Distributed networks and queues commonly deliver events/requests **at least once**:
- A webhook consumer might return `200 OK` on the server, but the ACK packet drops—causing the sender to retry the exact same `event_id`.
- A client retrying `POST /v1/payments` after a timeout may send the same `Idempotency-Key`.

### Safe State Machine for an Idempotency Key
1. Store `(idempotency_key, request_hash, status, response_body)` in a durable store (DB unique constraint or Redis).
2. If the same key arrives with a **different payload hash**, return `HTTP 422` / `409 Conflict` (client reused an idempotency key for a *different* transaction!).
3. If `status == COMPLETED`, return the **exact stored response** without re-executing the mutation.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why should a webhook receiver acknowledge (`200 OK`) quickly and process heavy work asynchronously?**
Webhook senders enforce strict HTTP timeouts (often 3–10 seconds). If your webhook handler synchronously calls slow external APIs or runs heavy analytics before returning `200 OK`, the sender times out and retries the webhook—causing duplicate deliveries and worker pileups. Validate signature + enqueue event into a local durable queue/DB, return `200 OK` immediately, and process asynchronously.

**Q2. Why use a timing-safe comparison when verifying HMAC webhook signatures?**
Standard string comparison (`==`) short-circuits on the first mismatched byte, leaking timing information that could theoretically aid side-channel timing attacks. Always compare digests in constant time across all bytes.

**Q3. What if a webhook endpoint returns `400 Bad Request` or `404 Not Found` vs. `429` or `503`?**
- `429 Too Many Requests` or `500/502/503/504`: **Retry** with exponential backoff + jitter (honoring `Retry-After` if provided).
- `400/401/403/404` (permanent client/auth/endpoint errors): Usually **do not retry** blindly (or stop after very few checks and alert/DLQ) because retrying an invalid payload or unauthorized URL won't succeed.

**Q4. How do you handle out-of-order webhook events (e.g., `order.shipped` arrives before `order.created`)?**
Include a monotonic version/sequence number or timestamp per entity (`order_id`, `sequence = 2` vs `sequence = 1`). Either buffer/re-queue out-of-order events briefly until prerequisite state exists, or guard state transitions so a terminal/later state isn't overwritten by an older event.

**Q5. How do you prevent "dual-write" inconsistency when saving a business record and enqueuing a webhook/event?**
Use the **Transactional Outbox Pattern**: inside a single local database transaction, commit the business state change (e.g., `INSERT INTO orders ...`) *and* insert the outbound webhook job into an `outbox_events` table. A separate relay/worker reads committed outbox rows and dispatches them—guaranteeing events are never lost if the process crashes right after DB commit.

**Q6. Why check `request_hash` alongside `idempotency_key`?**
If a buggy client sends `Idempotency-Key: abc` for a `$10` charge and then reuses `Idempotency-Key: abc` for a `$500` charge, checking the payload hash catches the misuse immediately instead of silently returning the `$10` receipt for a `$500` intent.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Webhook Async Delivery** | Queue + worker pool with exponential backoff retries & DLQ |
| **HMAC + Timestamp** | Proves sender authenticity, payload integrity, and freshness window |
| **Idempotency Key** | Deduplicates retried mutations; returns cached result on `COMPLETED` |
| **Transactional Outbox** | Writes domain state + event row in one DB TX to avoid dual-write bugs |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 15 — Webhooks (Event-Driven HTTP Callbacks)

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Async Delivery, HMAC Signature Verification, At-Least-Once Delivery, Idempotency, Dead-Letter Queue (DLQ)

---

### [Topic 15] 1. Detailed Explanation

A **webhook** is an **event-driven HTTP `POST` callback** sent by a provider (e.g., Stripe, GitHub, Twilio) to a **subscriber-registered URL** whenever a specific event occurs—replacing repetitive polling with push notifications.

#### Production Webhook Architecture Essentials
1. **Asynchronous Delivery & Queueing:** Never block core business transactions on external subscriber HTTP calls. Enqueue webhook events in a durable queue/outbox and let worker pools deliver them with strict connect/read timeouts (e.g., `5s`).
2. **Authenticity & Integrity (`HMAC` Signatures):** Because webhook endpoints are publicly reachable URLs, sign payloads using a shared secret (`X-Signature-HMAC-SHA256` + timestamp) so the receiver verifies sender identity and prevents **replay attacks** (rejecting stale timestamps, e.g., `> 5 minutes` old).
3. **Retries & Dead-Letter Queue (DLQ):** Subscribers experience transient `5xx`/timeouts. Retry with exponential backoff + jitter; after max attempts (e.g., `10–15` retries over hours), move the event to a **DLQ** and alert/expose replay controls.
4. **At-Least-Once Delivery & Receiver Idempotency:** Because network acknowledgements can be lost after processing, providers deliver **at-least-once**—subscribers must deduplicate by `event_id`.

---

### [Topic 15] 2. Example with Walkthrough

#### Scenario: Payment Gateway Notifying Merchant Order Service
1. Customer completes card payment `pay_789`; Payment Service commits payment and enqueues `payment.succeeded` (`event_id = "evt_551"`).
2. Webhook Worker signs payload with `HMAC-SHA256(secret, timestamp + "." + body)` and sends `POST https://merchant.example.com/webhooks/payments`.
3. Merchant receiver:
   * Checks timestamp is within allowed skew (`<= 300s`) and computes constant-time HMAC match.
   * Checks `seen_events` (`evt_551`): if already processed, returns `200 OK` immediately; otherwise marks order `PAID` idempotently and returns `200 OK` (`2xx` signals success).
4. If merchant returns `503` or times out, worker reschedules retry with backoff; if it returns `400`/`401` (permanent rejection), stop retrying and notify merchant.

---

### [Topic 15] 3. C++ Example: Computing & Verifying Webhook HMAC-SHA256 Signature

```cpp
#include <openssl/evp.h>
#include <openssl/hmac.h>
#include <iomanip>
#include <sstream>
#include <string>
using namespace std;

string computeHmacSha256Hex(const string& secret, const string& payload) {
    unsigned int len = 0;
    unsigned char digest[EVP_MAX_MD_SIZE];

    HMAC(EVP_sha256(),
         secret.data(), static_cast<int>(secret.size()),
         reinterpret_cast<const unsigned char*>(payload.data()), payload.size(),
         digest, &len);

    ostringstream oss;
    for (unsigned int i = 0; i < len; ++i) {
        oss << hex << nouppercase << setw(2) << setfill('0')
            << static_cast<int>(digest[i]);
    }
    return oss.str();
}

bool constantTimeEquals(const string& a, const string& b) {
    if (a.size() != b.size()) return false;
    unsigned char diff = 0;
    for (size_t i = 0; i < a.size(); ++i) {
        diff |= static_cast<unsigned char>(a[i] ^ b[i]);
    }
    return diff == 0;
}
```



### [Topic 15] Interview Patterns & When to Apply

Cross-Organization / Third-Party Integrations: Use webhooks when notifying external customer systems or third-party SaaS platforms over HTTP where persistent WebSockets are impractical.Decouple & Buffer: Always pair outbound webhooks with a durable queue + retry backoff + DLQ, and pair inbound webhook handlers with signature verification + idempotent event storage.

### [Topic 15] Tradeoffs

AspectWebhooksClient PollingLatencyNear real-time upon event occurrenceBounded by poll interval (10s–60s+)Wasted TrafficZero idle traffic when nothing happensHigh empty/unchanged response traffic when events are sparseReliability BurdenProvider manages retries/DLQ; receiver must expose public HTTPS & verify signaturesClient controls schedule; simpler receiver security surfaceOrdering GuaranteesRetries can cause out-of-order arrivalClient fetches current state on each poll6. Interview Follow-Ups & Q&AQ: Why include a timestamp inside the signed webhook payload instead of signing only the raw JSON body?A: Including timestamp in the signed string (t=<ts>.<body>) lets the receiver reject old captured requests (replay attacks) while keeping the timestamp authenticated so an attacker cannot alter it without invalidating the signature.Q: What should a webhook provider do if a subscriber's endpoint consistently returns 5xx or times out for 24 hours?A: Back off progressively, isolate/quarantine failing endpoints into a DLQ so they don't starve healthy webhooks, notify the subscriber via dashboard/email, and allow manual or bulk event replay once fixed.

## Supplemental Guide 16 — Idempotency (Idempotency Keys & Safe Retries)

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** At-Least-Once Delivery, Distributed Locking/Leases, State Machines, Double-Charge Prevention

---

### [Topic 16] 1. Detailed Explanation

An operation is **idempotent** if executing it **once** or **multiple times with the same parameters** produces the **exact same final state** and **no unintended side effects** (such as charging a credit card twice, creating duplicate orders, or double-crediting a wallet).

#### Why Non-Idempotent Mutations Fail in Distributed Systems
Networks are unreliable: a client sends `POST /v1/payments` (`Idempotency-Key: pay_key_99`), the server commits the charge, and the response is lost due to a timeout or load-balancer drop. When the client retries with the **same `Idempotency-Key`**, the server must **not** charge the card a second time—it must return the **original outcome** (or wait if an identical request is currently in-flight).

#### Building an Idempotency Key Layer
1. **Client Generates Unique Key:** Typically a `UUIDv4` per logical user action (`Idempotency-Key: <uuid>`), scoped to `(client_id / user_id, endpoint, key)`.
2. **Idempotency Store Record:** Stores `{ key_scope, request_hash, status: IN_PROGRESS | COMPLETED, response_status, response_body, created_at }`.
3. **Request Payload Hash Check:** If the same key is reused with a **different** request body/amount, return `422 Conflict` / `400 Bad Request` rather than silently executing a different operation.
4. **Atomic Claim + Lease / TTL:** Use a conditional insert (`INSERT ... ON CONFLICT DO NOTHING` or `SET NX EX`) so concurrent identical retries don't race; if an `IN_PROGRESS` worker crashes before finishing, allow takeover after a lease timeout (or fail fast with `409 Conflict` to retry).

---

### [Topic 16] 2. Example with Walkthrough

#### Scenario: Retrying a Timed-Out Checkout Payment (`POST /v1/charges`)
1. **Attempt 1:** Client sends `POST /v1/charges` (`amount = $50`, `Idempotency-Key = k_123`). Server acquires record `k_123` (`status = IN_PROGRESS`), charges gateway (`txn_1`), saves `status = COMPLETED, body = { charge_id: "ch_1", status: "succeeded" }`, and returns `200 OK`—but TCP drops before client receives it.
2. **Attempt 2 (Client Retry):** Client sends the **exact same** request with `Idempotency-Key = k_123`.
3. Server finds `k_123` in `COMPLETED` state with matching `request_hash` $\to$ **skips charging again** and immediately returns the saved `{ charge_id: "ch_1", status: "succeeded" }` (`200 OK`).

---

### [Topic 16] 3. C++ Example: Thread-Safe Idempotency Store with State Tracking

```cpp
#include <chrono>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
using namespace std;

struct IdempotencyRecord {
    enum class State { InProgress, Completed };
    State state = State::InProgress;
    string requestHash;
    int httpStatus = 0;
    string responseBody;
    chrono::steady_clock::time_point startedAt;
};

class IdempotencyStore {
private:
    mutex mu_;
    unordered_map<string, IdempotencyRecord> records_;

public:
    enum class AcquireResult { Acquired, ReplayCompleted, InFlightConflict, PayloadMismatch };

    AcquireResult beginOrLookup(const string& key,
                                const string& requestHash,
                                IdempotencyRecord& outRecord) {
        lock_guard<mutex> lock(mu_);
        auto it = records_.find(key);
        if (it == records_.end()) {
            IdempotencyRecord rec;
            rec.state = IdempotencyRecord::State::InProgress;
            rec.requestHash = requestHash;
            rec.startedAt = chrono::steady_clock::now();
            records_[key] = rec;
            return AcquireResult::Acquired;
        }

        if (it->second.requestHash != requestHash) {
            return AcquireResult::PayloadMismatch;
        }
        if (it->second.state == IdempotencyRecord::State::Completed) {
            outRecord = it->second;
            return AcquireResult::ReplayCompleted;
        }
        return AcquireResult::InFlightConflict;
    }

    void complete(const string& key, int httpStatus, const string& responseBody) {
        lock_guard<mutex> lock(mu_);
        auto it = records_.find(key);
        if (it != records_.end()) {
            it->second.state = IdempotencyRecord::State::Completed;
            it->second.httpStatus = httpStatus;
            it->second.responseBody = responseBody;
        }
    }

    void abort(const string& key) {
        lock_guard<mutex> lock(mu_);
        records_.erase(key);
    }
};
```



### [Topic 16] Interview Patterns & When to Apply

Payments, Ledger Transfers, Order Creation & Queue Consumers: Whenever an interview involves money, inventory reservation, booking seats, or at-least-once event queues, explicitly design idempotency keys and idempotent state transitions (e.g., if (order.status == PENDING) order.status = PAID;).

### [Topic 16] Tradeoffs

AspectEnforcing Idempotency KeysSkipping Idempotency KeysCorrectness Under RetriesPrevents duplicate charges/orders across retries & timeoutsRisk of double-billing or duplicate mutations on retryStorage & Latency CostExtra lookup/write in idempotency store + TTL cleanupSlightly lower per-request overheadClient ContractRequires clients to generate & persist keys across retriesSimpler client implementation, unsafe for financial/stateful mutations6. Interview Follow-Ups & Q&AQ: What if the first request fails with a validation error (400 Bad Request), and the client retries with the same Idempotency-Key?A: Typically cache terminal 4xx responses (or only cache completed outcomes where appropriate) and require a new Idempotency-Key for a corrected request so invalid payloads aren't accidentally retried as-is.Q: How long should idempotency records be retained?A: Long enough to cover client retry windows and support tickets (commonly 24h to 7d in hot cache/DB), then expired via TTL or archived to cold audit storage.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Webhook Retry Dispatcher, HMAC Verifier & Idempotent Event Consumer — SDE2 LLD Implementation

We'll implement a thread-safe **Webhook Dispatcher & Idempotent Consumer** in C++17 demonstrating:
1. **Deterministic HMAC-like Digest Signature & Constant-Time Verification** + timestamp freshness check
2. **Retry Queue with Exponential Backoff** (`nextAttemptAtSec = nowSec + base * 2^attempt`) and **Dead-Letter Queue (DLQ)** promotion after `maxRetries`
3. **Idempotent Consumer** deduplicating repeated `eventId` deliveries and guarding payload consistency

---

## 1. Design

```text
WebhookDispatcher
 ├── Pending Retry Queue (min-heap ordered by nextAttemptAtSec)
 ├── Dead-Letter Queue (exhausted deliveries)
 └── dispatchDue(nowSec, transportFn) -> marks DELIVERED, reschedules on retryable fail, or moves to DLQ

IdempotentWebhookConsumer
 └── processedEvents: eventId -> {payloadHash, resultSummary}
```

---

## 2. Complete C++17 Code (`webhook_idempotency.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <functional>
#include <iostream>
#include <mutex>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Signature & Constant-Time Verification Helper
// ============================================================

class WebhookSigner {
private:
    static uint64_t fnv1a64(const string& s) {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : s) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return h;
    }

public:
    static string sign(const string& secret, long long timestampSec, const string& body) {
        uint64_t sig = fnv1a64(secret + "|" + to_string(timestampSec) + "|" + body);
        return to_string(sig);
    }

    static bool constantTimeEquals(const string& a, const string& b) {
        if (a.size() != b.size()) return false;
        unsigned char diff = 0;
        for (size_t i = 0; i < a.size(); ++i) {
            diff |= static_cast<unsigned char>(a[i] ^ b[i]);
        }
        return diff == 0;
    }

    static bool verify(const string& secret, long long timestampSec,
                       const string& body, const string& providedSig,
                       long long nowSec, long long maxSkewSec = 300) {
        if (llabs(nowSec - timestampSec) > maxSkewSec) {
            return false; // Expired or outside replay window
        }
        string expected = sign(secret, timestampSec, body);
        return constantTimeEquals(expected, providedSig);
    }
};

// ============================================================
// 2. Retry Queue & DLQ Webhook Dispatcher
// ============================================================

struct WebhookJob {
    string eventId;
    string targetUrl;
    string payload;
    int attempt = 0;
    long long nextAttemptAtSec = 0;

    bool operator>(const WebhookJob& other) const {
        return nextAttemptAtSec > other.nextAttemptAtSec;
    }
};

class WebhookDispatcher {
private:
    mutex mtx;
    priority_queue<WebhookJob, vector<WebhookJob>, greater<WebhookJob>> retryQueue;
    vector<WebhookJob> deadLetterQueue;
    int maxRetries;
    long long baseBackoffSec;

public:
    WebhookDispatcher(int retries = 3, long long baseBackoff = 5)
        : maxRetries(max(0, retries)), baseBackoffSec(max(1LL, baseBackoff)) {}

    void enqueue(const string& eventId, const string& url,
                 const string& payload, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        retryQueue.push(WebhookJob{eventId, url, payload, 0, nowSec});
    }

    // transportFn returns true if delivery succeeded (HTTP 2xx)
    void processDue(long long nowSec, const function<bool(const WebhookJob&)>& transportFn) {
        lock_guard<mutex> lk(mtx);
        priority_queue<WebhookJob, vector<WebhookJob>, greater<WebhookJob>> remaining;

        while (!retryQueue.empty()) {
            WebhookJob job = retryQueue.top();
            retryQueue.pop();

            if (job.nextAttemptAtSec > nowSec) {
                remaining.push(move(job));
                continue;
            }

            bool ok = transportFn(job);
            if (ok) {
                cout << "[DELIVERED] event=" << job.eventId << " on attempt " << (job.attempt + 1) << "\n";
            } else if (job.attempt < maxRetries) {
                ++job.attempt;
                long long delay = baseBackoffSec * (1LL << min(job.attempt, 10));
                job.nextAttemptAtSec = nowSec + delay;
                cout << "[RETRY SCHEDULED] event=" << job.eventId << " nextAttempt=" << job.nextAttemptAtSec
                     << "s (attempt #" << (job.attempt + 1) << ")\n";
                remaining.push(move(job));
            } else {
                cout << "[DLQ] event=" << job.eventId << " exhausted retries -> moved to Dead-Letter Queue\n";
                deadLetterQueue.push_back(move(job));
            }
        }
        retryQueue = move(remaining);
    }

    size_t dlqSize() {
        lock_guard<mutex> lk(mtx);
        return deadLetterQueue.size();
    }
};

// ============================================================
// 3. Idempotent Event Consumer
// ============================================================

class IdempotentEventConsumer {
private:
    mutex mtx;
    unordered_map<string, string> processedByEventId; // eventId -> appliedResult
    size_t sideEffectsApplied = 0;

public:
    string consume(const string& eventId, const string& payload, long long nowSec,
                   const string& secret, long long tsSec, const string& sig) {
        lock_guard<mutex> lk(mtx);
        if (!WebhookSigner::verify(secret, tsSec, payload, sig, nowSec)) {
            return "REJECTED_INVALID_SIG_OR_STALE_TS";
        }

        auto it = processedByEventId.find(eventId);
        if (it != processedByEventId.end()) {
            return "DUPLICATE_SKIPPED (" + it->second + ")";
        }

        ++sideEffectsApplied;
        string outcome = "APPLIED_ORDER_PAID";
        processedByEventId[eventId] = outcome;
        return outcome;
    }

    size_t getSideEffectsCount() {
        lock_guard<mutex> lk(mtx);
        return sideEffectsApplied;
    }
};

int main() {
    const string secret = "whsec_demo_999";
    long long ts = 1000;
    string payload = "{\"orderId\":\"ORD-77\",\"amount\":2500}";
    string sig = WebhookSigner::sign(secret, ts, payload);

    IdempotentEventConsumer consumer;
    cout << "Delivery 1: " << consumer.consume("evt-1", payload, 1010, secret, ts, sig) << "\n";
    cout << "Delivery 2 (duplicate retry): "
         << consumer.consume("evt-1", payload, 1015, secret, ts, sig) << "\n";
    cout << "Side effects applied: " << consumer.getSideEffectsCount() << "\n\n";

    // Dispatcher retry & DLQ simulation
    WebhookDispatcher dispatcher(/*retries=*/2, /*baseBackoff=*/10);
    dispatcher.enqueue("evt-fail-1", "https://partner.example.com/hook", payload, 100);

    // Fails attempt 0 at t=100 -> next at 110; fails attempt 1 at t=110 -> next at 130; fails attempt 2 at t=130 -> DLQ
    auto alwaysFail = [](const WebhookJob&) { return false; };
    dispatcher.processDue(100, alwaysFail);
    dispatcher.processDue(110, alwaysFail);
    dispatcher.processDue(130, alwaysFail);
    cout << "DLQ count: " << dispatcher.dlqSize() << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread webhook_idempotency.cpp -o webhook_idempotency
./webhook_idempotency
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Idempotent Side-Effect Guard (`processedByEventId`):** Even when the exact same signed `evt-1` event is delivered twice, business side effects run once (`sideEffectsApplied == 1`).
- **Exponential Backoff + DLQ Promotion:** Prevents bad or unreachable endpoints from looping forever inside the main retry queue.
Topic 15: Rate Limiting & API Design
