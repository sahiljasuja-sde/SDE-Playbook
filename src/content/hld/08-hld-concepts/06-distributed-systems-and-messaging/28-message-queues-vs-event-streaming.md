---
title: "Message Queues vs. Event Streaming"
order: 1128
subsection: "HLD Concepts - Distributed Systems and Messaging"
tags: [hld, system-design, topic-28]
---

# Message Queues vs. Event Streaming — Complete SDE2 Interview Guide

Asynchronous messaging decouples producers from consumers, absorbs traffic spikes, and enables background processing. At SDE2 level, you must clearly distinguish **Traditional Message Queues** (task/job brokers like RabbitMQ/SQS) from **Distributed Event Streaming Logs** (append-only partitioned logs like Apache Kafka/Redpanda).

You should be able to explain:
- **Competing Consumers / Work Queue** model vs. **Append-Only Partitioned Log** model
- Why Kafka consumers **pull** using stored **offsets** (enabling replay, multi-consumer-group fan-out, and time-based retention) whereas classic queues **push/ack-delete** messages
- Ordering guarantees (global ordering vs. per-partition/per-key ordering) and consumer concurrency limits
- Follow-up questions an interviewer might ask

---

## 1. Message Queue vs. Event Streaming Log

```text
Classic Message Queue (SQS / RabbitMQ):
  Producer ---> [ Queue ] ---> Consumer A (processes & ACKs -> message deleted/removed)

Partitioned Event Log (Kafka):
  Producer ---> [ Partition 0: [msg0][msg1][msg2][msg3] ... ] (retained by time/size!)
                     |-- Consumer Group "billing"  (at offset 2)
                     +-- Consumer Group "analytics" (at offset 3; can rewind to 0!)
```

| Dimension | Message Queue (SQS, RabbitMQ) | Event Streaming Platform (Kafka, Redpanda) |
| :--- | :--- | :--- |
| **Storage & Retention** | Message typically removed/acked once consumed | Append-only immutable log retained for days/weeks/forever (by time/size) |
| **Replayability** | Generally **no** (once acked & deleted, gone) | **Yes** — consumers can seek/rewind offsets anytime |
| **Multiple Consumers** | Competing consumers share queue (each message goes to 1 worker) | Multiple independent **Consumer Groups** each read the full stream at their own pace |
| **Ordering** | FIFO queues order per message group; standard queues best-effort | Strict ordering **within a single partition** (keyed by `partition_key`) |
| **Best Fit** | Task queues, background jobs, RPC-like work distribution, DLQs | Event sourcing, CDC pipelines, real-time analytics, multi-consumer event bus |

---

## 2. SDE2 Interview Follow-Up Questions & Answers

**Q1. In Kafka, how do you get parallel consumers while preserving ordering for a specific entity (e.g., all events for `order_id = 42`)?**
Partition the topic by `order_id` (`partition = hash(order_id) % numPartitions`). All events for `order_id = 42` land on the *same* partition in append order, and within a **Consumer Group**, Kafka assigns each partition to **at most one consumer instance** at a time—guaranteeing strict per-order processing order while scaling parallelism across `numPartitions` consumers.

**Q2. What limits maximum consumer parallelism in a Kafka Consumer Group?**
The number of active consumers reading a topic in one Consumer Group cannot usefully exceed the **number of partitions** in that topic—any extra consumer beyond `numPartitions` sits idle (`0` partitions assigned). Choose partition count thoughtfully upfront (increasing partitions later can change key-to-partition modulo routing).

**Q3. What is Consumer Lag, and why is monitoring it critical?**
**Consumer Lag** is `latest_log_offset - consumer_committed_offset` on a partition—measuring how many messages behind real-time producers a consumer group is. Rising lag signals slow downstream processing, poison pills, or under-provisioned consumers; if lag exceeds message retention before catching up, oldest messages expire unread!

**Q4. Why does Kafka use sequential disk I/O + OS page cache and zero-copy (`sendfile`) to achieve massive throughput?**
Appending sequentially to segment files on disk avoids random seeks, leverages the OS page cache so hot tail reads are served from RAM, and uses `sendfile()` to transfer bytes from socket/file descriptors without copying through user-space buffers repeatedly.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Message Queue** | Task/job broker; messages deleted after consumer ACK |
| **Event Streaming Log** | Append-only retained log; supports replay & multiple consumer groups |
| **Partition Key Ordering** | Strict ordering per partition; cross-partition order is not global |
| **Consumer Lag** | `log_end_offset - committed_offset`; indicates consumer backlog health |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 33 — Publish / Subscribe (Pub/Sub)

* **Category:** Asynchronous Communication
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Topics & Subscriptions, Fan-Out, Push vs Pull Delivery, Decoupling, Eventual Consistency

---

### [Topic 33] 1. Detailed Explanation

**Publish/Subscribe (Pub/Sub)** is an asynchronous messaging pattern where **publishers** emit events/messages to **topics (or channels)** without knowing who or how many **subscribers** receive them, and the Pub/Sub broker/system routes copies of matching events to **all active/interested subscribers**.

#### Key Characteristics
1. **Decoupling (Space, Time & Temporal):** Publishers and subscribers evolve independently; subscribers can be added or removed without changing publisher code.
2. **Fan-Out:** A single published event (`order.placed`) can fan out simultaneously to `Billing Service`, `Inventory Service`, `Email/Push Notification Service`, and `Analytics Pipeline`.
3. **Push vs. Pull Delivery:**
   * **Push:** Broker actively pushes events to subscriber endpoints/workers (fast delivery, but subscribers need backpressure/concurrency limits so fast producers don't overwhelm slow consumers).
   * **Pull:** Subscribers poll/fetch batches at their own pace (natural backpressure and batching, at slightly higher poll/batch latency).

---

### [Topic 33] 2. Example with Walkthrough

#### Scenario: Order Placed Event Fan-Out in an E-Commerce System
1. `Order Service` commits order `ord_701` and publishes `{ "event": "order.placed", "order_id": "ord_701", "user_id": "u_42" }` to topic `orders.events`.
2. Pub/Sub delivers independent copies/streams to:
   * `Inventory Subscription`: reserves stock for items in `ord_701`.
   * `Notification Subscription`: sends order confirmation email/push.
   * `Analytics Subscription`: streams event to data lake/warehouse.
3. Even if `Notification Service` is temporarily slow, `Inventory` and `Analytics` continue processing independently.

---

### [Topic 33] Interview Patterns & When to Apply
* **Multi-Consumer Domain Events:** Choose **Pub/Sub** when **multiple independent downstream systems** need to react to the same business event (`user.registered`, `payment.captured`, `ride.completed`).
* **Pair with Transactional Outbox:** To avoid losing events if the DB commits but the publish call fails, write the event to an `outbox` table inside the same DB transaction and relay it asynchronously to Pub/Sub.

---

### [Topic 33] Tradeoffs
| Pub/Sub Aspect | Benefit | Tradeoff / Challenge |
| :--- | :--- | :--- |
| **Fan-Out & Decoupling** | Easy to add new consumers without touching producers | Harder end-to-end debugging & distributed tracing across async hops |
| **Asynchronous Execution** | Faster producer response times & spike absorption | Eventual consistency; out-of-order or duplicate delivery possible |
| **High-Volume Fan-Out** | Scales horizontally via partitions/shards | Hot topics or slow subscribers can cause backlog growth & consumer lag |

---

### [Topic 33] Interview Follow-Ups & Q&A
1. **Q: How does *Pub/Sub* differ from a *Point-to-Point Message Queue*?**
   * **A:** In a classic point-to-point queue, each message is consumed and acknowledged by **one** worker among a pool (competing consumers for work distribution), whereas in **Pub/Sub**, each independent **subscription/consumer group** receives its own copy of matching events (fan-out).
2. **Q: How do you handle a subscriber that repeatedly fails to process a specific malformed message in Pub/Sub?**
   * **A:** Track delivery attempts per message; after `N` retries with backoff, route the message to a **Dead-Letter Queue (DLQ)** and alert engineers so one "poison-pill" message doesn't block or infinitely loop the subscription.

## Supplemental Guide 34 — Message Queues (Work Queues, Competing Consumers, Backpressure & DLQs)

* **Category:** Asynchronous Communication
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** FIFO vs At-Least-Once, Visibility Timeout, Competing Consumers, Dead-Letter Queue (DLQ), Load Leveling

---

### [Topic 34] 1. Detailed Explanation

A **message queue** is a durable (or in-memory) buffer that decouples **producers** (which enqueue tasks/messages) from **consumers** (which dequeue and process them), acting as a **shock absorber** when arrival rates spike above worker processing capacity.

#### Core Mechanics & Guarantees
1. **Competing Consumers:** Multiple worker instances pull tasks from the same queue concurrently to scale processing throughput horizontally.
2. **Visibility Timeout & Acknowledgement (`ACK`):** When a consumer pulls a message, the queue hides it from other consumers for a `visibility_timeout` (e.g., `30s`). If the consumer finishes and sends `ACK`, the message is removed; if the consumer crashes or times out before `ACK`, the message becomes visible again for another worker (**at-least-once delivery**).
3. **Dead-Letter Queue (DLQ):** Messages that fail processing beyond a max retry threshold (`maxReceiveCount`) are moved to a separate DLQ for inspection, replay, or alerting.
4. **Ordering vs. Throughput:** Strict global FIFO across a single queue limits parallelism to one active consumer at a time; **partitioned / message-group queues** preserve ordering per group key (`user_id` or `order_id`) while allowing parallel processing across different keys.

---

### [Topic 34] 2. Example with Walkthrough

#### Scenario: Background Video / Image Transcoding Queue
1. User uploads raw video `vid_88`; Upload Service stores raw file in object storage and enqueues `{ "job_id": "j_1", "video_id": "vid_88", "profiles": ["1080p", "720p", "480p"] }`.
2. `20` transcoding workers compete on the queue; Worker-4 claims `j_1` (`visibility_timeout = 120s`).
3. If Worker-4's container is OOM-killed at `t = 45s`, at `t = 120s` the visibility timeout expires and Worker-9 picks up `j_1` automatically—preventing lost work.
4. Once `j_1` succeeds idempotently, Worker-9 deletes/acks the message.

---

### [Topic 34] Interview Patterns & When to Apply
* **Burst Smoothing & Heavy Background Jobs:** Use a **message queue** whenever requests trigger slow, bursty, or non-blocking work (media encoding, PDF/report generation, email/SMS batches, search index updates, fraud checks).
* **Design for At-Least-Once + Idempotency:** Assume duplicates can happen on worker crash or retry—make consumer handlers **idempotent**.

---

### [Topic 34] Tradeoffs
| Queue Design Choice | Advantage | Tradeoff / Cost |
| :--- | :--- | :--- |
| **At-Least-Once + Idempotent Consumer** | High reliability; no lost tasks when a worker dies mid-job | Consumers must handle duplicate deliveries safely |
| **Strict Global FIFO** | Exact total order across all messages | Lower throughput; bottlenecks on a single head-of-line message |
| **Partitioned / Group-Ordered FIFO** | Ordering per `group_id` + parallel throughput across groups | Still can stall on a hot `group_id` if one key has huge volume |

---

### [Topic 34] Interview Follow-Ups & Q&A
1. **Q: What happens if a legitimate consumer takes `90s` to process a job, but the queue's `visibility_timeout` is `30s`?**
   * **A:** At `30s`, another worker receives the same message and both process it concurrently (wasting work and risking races); either set `visibility_timeout` comfortably above `p99` processing time or periodically **extend/heartbeat the visibility lease** while actively working.
2. **Q: How does a queue provide *backpressure* to upstream producers?**
   * **A:** If queue depth/lag exceeds safe thresholds, the system can shed load at the API edge (`429` / `503`), pause ingestion/polling, or scale consumer workers up based on queue depth metrics.

## Supplemental Guide 54 — Batch vs. Stream Processing

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Bounded vs Unbounded Data, Event Time vs Processing Time, Watermarks & Late Data, Reprocessing / Backfills

---

### [Topic 54] 1. Detailed Explanation

* **Batch Processing:** Processes **bounded chunks/datasets** collected over a period (e.g., hourly, daily, or historical partitions) using engines like Spark, MapReduce, or SQL warehouses. Optimized for **high throughput, large joins/aggregations, and deterministic full-dataset backfills**.
* **Stream Processing:** Processes **unbounded, continuous event streams** as records arrive (e.g., Flink, Kafka Streams, Spark Structured Streaming) using **event time** (timestamp when the event actually occurred), **windowing** (tumbling, sliding, session windows), and **watermarks** to handle out-of-order or late-arriving events. Optimized for **low end-to-end latency (`seconds` or less)**.

---

### [Topic 54] 2. Example with Walkthrough

#### Scenario: Fraud Detection & Daily Financial Reconciliation
* **Stream Processing (Real-Time):** Tracks card swipes in sliding `5-minute` windows per `user_id`; if `> 5` transactions occur across different countries within `5` minutes, triggers an immediate fraud alert in `< 2 seconds`.
* **Batch Processing (End-of-Day):** Joins all day's settled ledger entries, refunds, and merchant payouts across partitions to generate audited daily accounting reports and reprocess any historical adjustments cleanly.

---

### [Topic 54] Interview Patterns & When to Apply
* **Pair Them Intentionally:** Use **Stream Processing** for **real-time alerting, live counters/leaderboards, and low-latency enrichment**, and **Batch Processing** for **heavy historical analytics, ML training datasets, billing reconciliation, and backfills**.

---

### [Topic 54] Tradeoffs
| Dimension | Batch Processing | Stream Processing |
| :--- | :--- | :--- |
| **Latency** | Higher (minutes to hours depending on schedule/window) | Low (milliseconds to a few seconds) |
| **Throughput & Cost Efficiency** | Very high bulk throughput & cost-effective for massive scans | Continuous always-on compute; must manage stateful operators & late/out-of-order events |
| **Backfill / Reprocessing** | Straightforward over historical files/partitions | Possible via log replay, though stateful stream upgrades/windows need care |

---

### [Topic 54] Interview Follow-Ups & Q&A
1. **Q: Why is *event time* different from *processing time* in stream processing, and why does it matter?**
   * **A:** *Event time* is when the action happened on the client/device; *processing time* is when the stream processor received/evaluated it. Mobile network delays or queue backlogs can delay events by minutes—using **event time + watermarks** prevents events from being dropped or placed into the wrong time window due to network delay.

## Supplemental Guide 60 — Synchronous vs. Asynchronous Communication

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Blocking vs Non-Blocking Callers, Queues & Events, Timeouts & Cascading Failures, Eventual Consistency

---

### [Topic 60] 1. Detailed Explanation

* **Synchronous Communication:** The caller sends a request and **waits (blocks or awaits the response)** for the callee to complete before continuing that request's execution path (e.g., HTTP `GET`/`POST`, `gRPC` unary call).
* **Asynchronous Communication:** The caller **hands off a message/event** (to a queue, broker, or background worker) and moves on **without waiting** for downstream processing to finish—results are delivered later via callback/webhook, polling, stream/WebSocket, or side-effect state changes.

---

### [Topic 60] 2. Example with Walkthrough

#### Scenario: User Places an Order (`POST /v1/orders`)
* **Synchronous Steps (Critical Path):** Authenticate user, validate cart/idempotency key, and persist the initial `PENDING` order in the primary database (`~20–50 ms` total) so the user gets immediate confirmation/error feedback.
* **Asynchronous Steps (Off Critical Path):** Publish `OrderCreated` to a message broker so downstream consumers generate PDF invoices, send confirmation emails/SMS, update analytics warehouses, and trigger warehouse packing asynchronously—preventing a slow email/analytics service from slowing down or failing checkout.

---

### [Topic 60] Interview Patterns & When to Apply
* **Split Critical Path (Sync) from Side Effects (Async):** In almost every system design interview, drawing a clear line between **what must happen synchronously before replying** and **what should happen asynchronously via a queue/event bus** immediately elevates your architecture.

---

### [Topic 60] Tradeoffs
| Dimension | Synchronous Communication | Asynchronous Communication |
| :--- | :--- | :--- |
| **Immediate Feedback** | Direct success/failure/result returned in response | Caller only knows handoff/enqueue succeeded (`202` / ack), not final completion |
| **Coupling & Spike Absorption** | Tighter temporal coupling; downstream slowdowns can block/cascade | Decouples producers & consumers; queues smooth bursty traffic spikes |
| **Consistency & Debugging** | Simpler immediate read-after-write & stack trace | Eventual consistency; needs idempotency, DLQs, & trace/correlation IDs |

---

### [Topic 60] Interview Follow-Ups & Q&A
1. **Q: How do you give a client a "synchronous-like" experience when the underlying work is processed asynchronously?**
   * **A:** Return a `202 Accepted` with a `job_id` or resource ID and let the client **poll `GET /jobs/{id}`**, subscribe to a **WebSocket/SSE stream**, or register a **webhook**—or use a fast local/cached acknowledgment while downstream projections catch up.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Partitioned Event Log with Consumer Groups, Offset Tracking & Replay — SDE2 LLD Implementation

We'll implement an in-memory **Partitioned Event Log Broker** in C++17 demonstrating:
1. **Key-Routed Partitions** (`hash(partitionKey) % numPartitions`) preserving per-key event ordering
2. **Independent Consumer Groups** (`poll(groupId, consumerId, maxBatch)`) with explicit `commitOffset(groupId, partitionId, offset)` and **offset rewind/replay** (`seekOffset`)
3. **Consumer Lag Calculation** (`endOffset - committedOffset`)

---

## 1. Design

```text
PartitionedEventLog (mutex)
 ├── Partitions[0..P-1]: vector<LogMessage key, payload} {offset,>
 ├── GroupOffsets: (groupId, partitionId) -> committedOffset
 ├── publish(key, payload) -> appends to partition = hash(key) % P, returns offset
 ├── poll(groupId, partitionId, maxBatch) -> reads from committedOffset
 └── seek(groupId, partitionId, newOffset) -> rewinds/fast-forwards group offset for replay
```

---

## 2. Complete C++17 Code (`partitioned_event_log.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct LogMessage {
    uint64_t offset;
    string partitionKey;
    string payload;
};

class PartitionedEventLog {
private:
    mutable mutex mtx;
    vector<vector<LogMessage>> partitions;
    // Key format: groupId + "#" + to_string(partitionId) -> next offset to consume
    unordered_map<string, uint64_t> groupOffsets;

    static uint64_t hashKey(const string& key) {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : key) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return h;
    }

    static string groupPartKey(const string& groupId, size_t partId) {
        return groupId + "#" + to_string(partId);
    }

public:
    explicit PartitionedEventLog(size_t numPartitions) : partitions(numPartitions) {
        if (numPartitions == 0) throw invalid_argument("numPartitions must be >= 1");
    }

    pair<size_t, uint64_t> publish(const string& partitionKey, const string& payload) {
        lock_guard<mutex> lk(mtx);
        size_t pId = static_cast<size_t>(hashKey(partitionKey) % partitions.size());
        uint64_t off = static_cast<uint64_t>(partitions[pId].size());
        partitions[pId].push_back(LogMessage{off, partitionKey, payload});
        return {pId, off};
    }

    vector<LogMessage> pollAndCommit(const string& groupId, size_t partId, size_t maxBatch = 10) {
        lock_guard<mutex> lk(mtx);
        if (partId >= partitions.size()) return {};

        string gKey = groupPartKey(groupId, partId);
        uint64_t cursor = groupOffsets[gKey];
        const auto& part = partitions[partId];

        vector<LogMessage> batch;
        while (cursor < part.size() && batch.size() < maxBatch) {
            batch.push_back(part[static_cast<size_t>(cursor)]);
            ++cursor;
        }
        groupOffsets[gKey] = cursor;
        return batch;
    }

    void seekOffset(const string& groupId, size_t partId, uint64_t newOffset) {
        lock_guard<mutex> lk(mtx);
        if (partId < partitions.size()) {
            groupOffsets[groupPartKey(groupId, partId)] = newOffset;
        }
    }

    uint64_t getLag(const string& groupId, size_t partId) const {
        lock_guard<mutex> lk(mtx);
        if (partId >= partitions.size()) return 0;
        uint64_t endOff = static_cast<uint64_t>(partitions[partId].size());
        auto it = groupOffsets.find(groupPartKey(groupId, partId));
        uint64_t committed = (it != groupOffsets.end()) ? it->second : 0;
        return (endOff > committed) ? (endOff - committed) : 0;
    }
};

int main() {
    PartitionedEventLog log(/*numPartitions=*/2);

    auto [p1, o1] = log.publish("order:42", "CREATED");
    auto [p2, o2] = log.publish("order:42", "PAID");
    auto [p3, o3] = log.publish("order:42", "SHIPPED");
    cout << "All events for order:42 landed on partition " << p1
         << " at offsets " << o1 << ", " << o2 << ", " << o3 << "\n";

    cout << "Consumer group 'billing' lag on P" << p1 << ": " << log.getLag("billing", p1) << "\n";
    auto b1 = log.pollAndCommit("billing", p1, 2);
    cout << "Billing consumed " << b1.size() << " msgs; remaining lag: " << log.getLag("billing", p1) << "\n";

    // Rewind offset to 0 to replay from beginning (e.g., bug fix in consumer logic)
    log.seekOffset("billing", p1, 0);
    auto replayed = log.pollAndCommit("billing", p1, 3);
    cout << "Replayed " << replayed.size() << " msgs from offset 0: ";
    for (const auto& m : replayed) cout << "[" << m.offset << ":" << m.payload << "] ";
    cout << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread partitioned_event_log.cpp -o partitioned_event_log
./partitioned_event_log
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Deterministic Partition Routing (`hashKey(partitionKey) % partitions.size()`):** Ensures all lifecycle events for `"order:42"` append to the exact same partition in chronological offset order.
- **Independent Group Offsets & Replay (`seekOffset`):** Unlike a destructive work queue, rewinding `"billing"` to offset `0` replays historical events without affecting any other consumer group.
Topic 29: Kafka Architecture & Delivery Semantics (At-Most-Once, At-Least-Once, Exactly-Once)
