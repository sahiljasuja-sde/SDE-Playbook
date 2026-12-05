---
title: "Kafka Architecture & Delivery Semantics"
order: 1129
subsection: "HLD Concepts - Distributed Systems and Messaging"
tags: [hld, system-design, topic-29]
---

# Kafka Architecture & Delivery Semantics — Complete SDE2 Interview Guide

In distributed data systems, knowing Kafka's internal replication mechanics (`ISR`, `acks=all`, `min.insync.replicas`) and **Delivery Semantics** (**At-Most-Once**, **At-Least-Once**, **Idempotent Producer / EOS**) separates surface-level familiarity from SDE2 mastery.

You should be able to explain:
- **Leaders, Followers, In-Sync Replicas (`ISR`)**, and **High Watermark** vs. **Log End Offset**
- Why `acks=all` + `min.insync.replicas=2` (with `replication.factor=3`) prevents committed-message loss on broker failure
- **At-Most-Once**, **At-Least-Once**, and **Exactly-Once Semantics (EOS)** (Idempotent Producer + Transactional API + read-process-write atomicity)
- Follow-up questions an interviewer might ask

---

## 1. Replication, ISR & Durability Guarantees

```text
Partition Replication Factor = 3 (Broker 1 = Leader, Broker 2 & 3 = Followers)
  Producer (acks=all) ---> [Broker 1: Leader]
                             |-- replicates ---> [Broker 2: In-Sync (ISR)]
                             +-- replicates ---> [Broker 3: Lagging / Out of ISR]

With min.insync.replicas = 2:
  - Write succeeds once Leader + at least 1 ISR follower append to log.
  - If ISR shrinks below min.insync.replicas (e.g. only Leader alive), broker rejects
    writes (NotEnoughReplicasException) rather than risking data loss!
```

---

## 2. Delivery Semantics Compared

| Delivery Semantic | Mechanism | Failure Mode | Best For |
| :--- | :--- | :--- | :--- |
| **At-Most-Once** | Commit offset or fire-and-forget (`acks=0`) *before* processing | **Message loss** if consumer crashes before handling or producer retries aren't enabled | High-volume metrics/telemetry where occasional drop is acceptable |
| **At-Least-Once** | Process message first, then commit offset (`enable.auto.commit=false` -> manual commit after success) | **Duplicate delivery** if consumer crashes after side effect but before offset commit | Standard reliable pipelines paired with **idempotent consumers** |
| **Exactly-Once (EOS)** | **Idempotent Producer** (`enable.idempotence=true` with per-partition sequence numbers) + **Transactional API** (`beginTransaction -> write -> sendOffsetsToTransaction -> commitTransaction`) | Higher coordination/transaction overhead; still requires external sinks to be idempotent | Financial transfers, billing/ledger streams, stateful stream joins |

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why do we disable `enable.auto.commit=true` in production Kafka consumers?**
Auto-commit periodically commits offsets in the background on a timer (e.g., every 5 seconds) *regardless* of whether your application has finished processing the polled batch! If a consumer thread crashes 1 second after auto-commit fires on an uncompleted batch, those messages are skipped and **lost**. Commit offsets manually *after* durable processing succeeds.

**Q2. What is an Idempotent Producer in Kafka, and how does it prevent duplicate writes on retry?**
When a producer sends a batch with `acks=all` and the broker commits it, but the network ACK drops before reaching the producer, the producer retries. With `enable.idempotence=true`, Kafka assigns each producer a `Producer ID (PID)` and each batch a monotonic `sequence number` per partition; if the broker sees a duplicate `sequence number` for that `PID`, it ACKs without appending a second copy to the log.

**Q3. What does `isolation.level=read_committed` do on a Kafka consumer?**
In transactional Kafka producers, messages written inside an uncommitted or aborted transaction remain in the log, but consumers configured with `isolation.level=read_committed` only advance past **committed** transactional messages and ignore aborted ones—preventing downstream consumers from acting on rolled-back transactions.

**Q4. Why is "Exactly-Once" in distributed systems often summarized as *"At-Least-Once delivery + Idempotent processing"*?**
When writing from Kafka into an *external* database or third-party payment API, Kafka's internal transaction cannot atomically commit both the Kafka offset and an external database write unless coordinated via an **Outbox / two-phase sink** or **idempotent upsert/dedup key** in the external store.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **ISR + `min.insync.replicas`** | Ensures quorum replica durability before acknowledging `acks=all` writes |
| **At-Least-Once** | Process first, commit offset after; requires **idempotent** consumers |
| **Idempotent Producer** | Uses `(ProducerID, Partition, SeqNo)` to deduplicate retried batches |
| **`read_committed`** | Hides uncommitted/aborted transactional messages from consumers |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 35 — Message Brokers (Distributed Commit Logs vs. Traditional Brokers)

* **Category:** Asynchronous Communication
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Partitioned Log, Consumer Groups & Offsets, Retention & Replay, Kafka vs RabbitMQ/SQS

---

### [Topic 35] 1. Detailed Explanation

A **message broker** is middleware that routes, stores, and delivers messages between producers and consumers—spanning two broad architectural styles in system design interviews:

1. **Distributed Append-Only Commit Log (e.g., Apache Kafka, Redpanda):**
   * Topics are split into **ordered, immutable partitions** replicated across brokers.
   * Each message gets a monotonically increasing **offset** within its partition; messages are **not deleted upon consumption**—instead, they are retained for a configured time/size window (e.g., `7 days`).
   * **Consumer Groups:** Each consumer group tracks its own committed **offsets** independently, enabling **multiple independent pipelines** and **historical log replay** (re-reading from an earlier offset after a bug fix or new analytics job).
2. **Traditional Queue / Routing Brokers (e.g., RabbitMQ, SQS):**
   * Focus on message routing (exchanges/bindings, priority/delay queues, per-message `ACK`/deletion) and task distribution rather than long-lived partitioned log replay.

---

### [Topic 35] 2. Example with Walkthrough

#### Scenario: Partitioned Log Ordering & Replay (`Kafka`-Style Broker)
1. Topic `user.clickstream` has `4` partitions (`P0..P3`), partitioned by `hash(user_id) % 4`.
2. All events for `user_42` land in `P2` in strict chronological append order—preserving **per-user ordering**.
3. `Group-Analytics` reads up to `offset = 95,000` on `P2`; `Group-Fraud` independently reads up to `offset = 94,800` on `P2`.
4. If a bug in `Group-Fraud` is fixed at `11:00 AM`, operators can **reset `Group-Fraud`'s offset back to `offset = 80,000`** (`10:00 AM`) and replay an hour of events without bothering `Group-Analytics` or re-querying the OLTP database.

---

### [Topic 35] Interview Patterns & When to Apply
* **High-Throughput Event Streaming, Audit Logs, CDC & Replay:** Choose a **partitioned commit log** when you need high sustained throughput, per-key ordering, multiple independent consumer groups, or **event replay**.
* **Task Queues, Complex Routing & Per-Message Acknowledgements:** Choose a **queue broker** when messages represent discrete jobs/commands with per-message ack/delete semantics and variable processing durations.

---

### [Topic 35] Tradeoffs
| Dimension | Partitioned Commit Log (Kafka-style) | Queue Broker (SQS / RabbitMQ-style) |
| :--- | :--- | :--- |
| **Message Lifecycle** | Retained until time/size retention expires; consumers track offsets | Typically removed once acknowledged/consumed |
| **Replayability** | Native—rewind consumer offset to reprocess historical data | Limited/none once acked unless archived separately |
| **Ordering & Parallelism** | Ordered **within a partition**; parallelism bounded by partition count | Often best-effort or per-group; flexible task worker pools |
| **Operational Complexity** | Partition count planning, rebalancing, broker/disk/ISR tuning | Simpler job/queue semantics (especially with managed queues) |

---

### [Topic 35] Interview Follow-Ups & Q&A
1. **Q: Why does a commit log tie maximum consumer parallelism within a consumer group to the number of partitions?**
   * **A:** Each partition is assigned to **at most one** consumer instance within a given consumer group at a time to preserve in-partition ordering—so if a topic has `6` partitions and a consumer group has `10` consumers, `4` consumers sit idle; if it has `3` consumers, each handles `2` partitions.
2. **Q: Why do distributed commit logs achieve high throughput even when persisting to disk?**
   * **A:** They rely on **sequential disk appends**, **OS pagecache** buffering, **batching**, and **zero-copy** network transfer (`sendfile`), avoiding random disk seeks during normal writes and reads.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Idempotent Producer, ISR Quorum Writer & Transactional Consumer — SDE2 LLD Implementation

We'll implement a clean **Kafka-Style Partition Replica & Delivery Semantics Simulator** in C++17 demonstrating:
1. **Idempotent Producer Deduplication** via `(producerId, sequenceNumber)` tracking per partition so retried batches after lost ACKs are never duplicated in the log
2. **ISR Quorum Write Check (`acks=all` with `minInSyncReplicas`)** rejecting writes when in-sync replicas fall below threshold
3. **Manual Offset Commit (`At-Least-Once`) vs. Transactional Commit (`read_committed`)**

---

## 1. Design

```text
ReplicatedLogPartition
 ├── Committed log entries + pending uncommitted transactional batches
 ├── ProducerSequenceTracker: producerId -> lastAcceptedSeqNo (rejects duplicate/stale seqNo)
 ├── appendIdempotent(producerId, seqNo, payload, isrCount, minInSync) -> bool
 └── Transactional markers (COMMIT / ABORT) -> visible under READ_COMMITTED only when committed
```

---

## 2. Complete C++17 Code (`kafka_semantics_sim.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct LogRecord {
    uint64_t offset;
    string payload;
    bool committed;
    string txId;
};

class ReplicatedPartitionLog {
private:
    vector<LogRecord> log;
    // producerId -> last committed sequence number
    unordered_map<string, uint64_t> lastSeqByProducer;
    size_t minInSyncReplicas;

public:
    explicit ReplicatedPartitionLog(size_t minIsr = 2)
        : minInSyncReplicas(max<size_t>(1, minIsr)) {}

    // Idempotent single-message/batch append with ISR durability check
    pair<bool, string> appendIdempotent(const string& producerId, uint64_t seqNo,
                                        const string& payload, size_t currentIsrCount,
                                        const string& txId = "") {
        if (currentIsrCount < minInSyncReplicas) {
            return {false, "NOT_ENOUGH_ISR (isr=" + to_string(currentIsrCount) +
                           " < min.insync.replicas=" + to_string(minInSyncReplicas) + ")"};
        }

        auto it = lastSeqByProducer.find(producerId);
        if (it != lastSeqByProducer.end()) {
            if (seqNo == it->second) {
                // Duplicate retry of already-accepted sequence number -> ACK without duplicating!
                return {true, "DUPLICATE_DEDUPLICATED_ACK"};
            }
            if (seqNo < it->second) {
                return {false, "OUT_OF_ORDER_SEQ"};
            }
            if (seqNo != it->second + 1) {
                return {false, "MISSING_SEQ_GAP"};
            }
        } else if (seqNo != 1) {
            return {false, "INITIAL_SEQ_MUST_BE_1"};
        }

        uint64_t off = static_cast<uint64_t>(log.size());
        bool isCommittedNow = txId.empty(); // Non-transactional writes commit immediately
        log.push_back(LogRecord{off, payload, isCommittedNow, txId});
        lastSeqByProducer[producerId] = seqNo;
        return {true, "APPENDED_AT_OFFSET_" + to_string(off)};
    }

    void resolveTransaction(const string& txId, bool commit) {
        for (auto& rec : log) {
            if (rec.txId == txId) {
                rec.committed = commit;
            }
        }
    }

    vector<LogRecord> readRecords(bool readCommittedOnly) const {
        vector<LogRecord> out;
        for (const auto& rec : log) {
            if (!readCommittedOnly || rec.committed) {
                out.push_back(rec);
            }
        }
        return out;
    }
};

int main() {
    ReplicatedPartitionLog partLog(/*minInSyncReplicas=*/2);

    // 1. Idempotent producer sends seqNo=1, then retries seqNo=1 due to simulated ACK timeout
    auto [ok1, st1] = partLog.appendIdempotent("prod-A", 1, "evt-1", /*isr=*/3);
    auto [ok2, st2] = partLog.appendIdempotent("prod-A", 1, "evt-1", /*isr=*/3); // Retry!
    cout << "Send seq=1: " << st1 << "\n";
    cout << "Retry seq=1: " << st2 << "\n";

    // 2. ISR drops below min.insync.replicas=2 -> write rejected
    auto [ok3, st3] = partLog.appendIdempotent("prod-A", 2, "evt-2", /*isr=*/1);
    cout << "Send with low ISR: " << st3 << "\n";

    // 3. Transactional batch: written under tx-9, aborted -> hidden under read_committed
    partLog.appendIdempotent("prod-A", 2, "evt-2-uncommitted", /*isr=*/3, "tx-9");
    partLog.resolveTransaction("tx-9", false); // Abort tx-9

    auto visible = partLog.readRecords(/*readCommittedOnly=*/true);
    cout << "Visible committed records count: " << visible.size() << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 kafka_semantics_sim.cpp -o kafka_semantics_sim
./kafka_semantics_sim
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Sequence Deduplication (`seqNo == it->second`):** Returns success without appending a second record when a producer retries after a dropped network ACK.
- **Transactional Visibility (`readCommittedOnly`):** Aborted transaction records stay in the raw log for audit/compaction but are never exposed to `read_committed` consumers.
Topic 30: Stream Processing & Change Data Capture (CDC)
