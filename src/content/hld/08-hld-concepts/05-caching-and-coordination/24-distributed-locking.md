---
title: "Distributed Locking & Fencing Tokens"
order: 1124
subsection: "HLD Concepts - Caching, Coordination, and Consensus"
tags: [hld, system-design, topic-24]
---

# Distributed Locking & Fencing Tokens — Complete SDE2 Interview Guide

Distributed locks coordinate mutually exclusive access to shared resources across independent machines—such as preventing double seat reservations, ensuring only one cron worker runs a billing job, or serializing updates to an external non-transactional resource. At SDE2 level, you must know how to build safe distributed locks and why **TTL expiration without Fencing Tokens is broken**.

You should be able to explain:
- Why distributed locks need **Owner Tokens (UUIDs)** for safe unlock (`SET key owner_uuid NX PX 10000` + atomic Lua compare-and-delete)
- Why **TTL Lease Expiration** alone cannot guarantee mutual exclusion during GC pauses or network delays—and how **Monotonic Fencing Tokens** solve it
- **Redlock** (multi-node Redis consensus lock) vs. **Consensus-Backed Locks** (etcd / ZooKeeper ephemeral sequential znodes + leases)
- **Efficiency locks** (preventing duplicate work) vs. **Correctness locks** (preventing data corruption)
- Follow-up questions an interviewer might ask

---

## 1. Safe Single-Redis Lock Lifecycle

1. **Acquire Atomically:**
   `SET lock:order_42 <unique_owner_uuid> NX PX 10000`
   - `NX`: Set only if not exists.
   - `PX 10000`: Auto-expire after 10 seconds so a crashed holder doesn't deadlock the system forever.
2. **Release Atomically via Lua Script:** Never run a plain `DEL lock:order_42`! If Client A's lock expired and Client B acquired it, Client A running `DEL` would delete *Client B's* lock. Instead, verify ownership atomically:
   ```lua
   if redis.call("GET", KEYS[1]) == ARGV[1] then
       return redis.call("DEL", KEYS[1])
   else
       return 0
   end
   ```

---

## 2. Why TTL Alone Fails: The GC Pause & Fencing Token Problem

Martin Kleppmann's famous distributed lock failure scenario:

```text
Client 1           Lock Service (Redis)           Shared Storage
  |-- Acquire Lock ------>| (grants lease + token=33) |
  |-- [20s GC Pause!]     |                           |
  |   (Lease expires!)    |                           |
  |                Client 2 -- Acquire Lock --------->| (grants lease + token=34)
  |                Client 2 -- Write(token=34) ------>| (Accepted! maxToken = 34)
  |-- Wakes up! ----------|                           |
  |-- Write(token=33) ------------------------------->| REJECTED! (33 < 34)
```

- **The Fix (Fencing Tokens):** Every lock acquisition returns a strictly monotonically increasing **fencing token** (`33`, `34`, `35`, ...). The downstream storage resource tracks the highest token seen and rejects any request carrying a stale token (`token < highestSeenToken`).

---

## 3. Redis Lock vs. etcd / ZooKeeper Consensus Lock

| Dimension | Single Redis (`SET NX PX`) | Redlock (5 Independent Redis Nodes) | etcd / ZooKeeper (Raft / ZAB) |
| :--- | :--- | :--- | :--- |
| **Throughput & Latency** | Sub-millisecond, very high throughput | ~1–3 ms (majority quorum across 5 nodes) | ~2–10 ms (Raft consensus log) |
| **Failover Safety** | Async replication can lose a lock on primary crash! | Relies on bounded clock-drift assumptions | **True linearizable safety** + monotonic `revision` / `zxid` fencing tokens |
| **Best Fit** | **Efficiency locks** (avoiding duplicate cache rebuilds/emails) | Medium-grade distributed coordination | **Strict correctness locks** (leader election, financial/storage fencing) |

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why can asynchronous Redis primary-replica failover violate mutual exclusion for a Redis lock?**
1. Client A acquires `lock:X` on Redis Primary.
2. Before Primary replicates `lock:X` to its Standby, Primary crashes!
3. Standby promotes to Primary without `lock:X`.
4. Client B acquires `lock:X` on the new Primary—now *both* Client A and Client B hold the lock simultaneously!
For strict correctness invariants, use an **etcd / ZooKeeper** consensus lock with fencing tokens or database transactional row locking.

**Q2. What is a Watchdog / Lease Renewal thread in distributed locking?**
If a legitimate job takes 15 seconds while the lock lease TTL is 10 seconds, a background **watchdog** thread periodically extends the TTL (`PEXPIRE`) while the worker thread is still alive and making progress—preventing premature expiration while still expiring automatically if the entire process crashes.

**Q3. How do ZooKeeper / etcd prevent the "Herd Effect" when 1,000 clients wait on the same lock?**
Instead of all 1,000 clients watching the same lock key and waking up simultaneously when it unlocks, each client creates an **ephemeral sequential node** (`lock-0001`, `lock-0002`, `lock-0003`) and sets a watch *only* on its immediate predecessor (`lock-0002` watches `lock-0001`). When `lock-0001` finishes or crashes, only `lock-0002` wakes up.

**Q4. When should you avoid a distributed lock altogether and use Database Optimistic Concurrency Control (`version` column) instead?**
Whenever the shared resource is already a row in a transactional database! Updating `UPDATE inventory SET stock = stock - 1, version = version + 1 WHERE sku = 'X' AND stock > 0 AND version = 7` is simpler, faster, and strictly ACID without external lock infrastructure.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Owner UUID + Lua Unlock** | Prevents a slow holder from deleting another client's newly acquired lock |
| **Fencing Token** | Monotonic sequence number verified by storage to block stale lease holders |
| **Watchdog Renewal** | Background heartbeat extending lease TTL while holder process is healthy |
| **Efficiency vs. Correctness** | Redis locks for deduplicating work; etcd/ZooKeeper + fencing for invariants |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 40 — Distributed Locking (Leases, TTLs, Fencing Tokens & Mutual Exclusion)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Fencing Tokens, Lease Expiration & GC Pauses, Redis / etcd / Database Locks, Optimistic Concurrency

---

### [Topic 40] 1. Detailed Explanation

A **distributed lock** coordinates **mutually exclusive access** to a shared resource or critical section across multiple processes/machines (e.g., preventing two workers from concurrently settling the same payout or running the same singleton cron job).

#### Why Naive Distributed Locks Fail
1. **Process Pause / GC Stop-the-World:** Client A acquires a lock with a `10s` TTL, freezes for `12s` due to a GC pause or VM stall—the lock expires, Client B acquires the lock, and then Client A wakes up thinking it still holds the lock!
2. **Network Delay / Partition:** Client A's request is delayed in transit and arrives at the shared resource *after* its lock expired.

#### Essential Safeguards
* **Always Use a TTL / Lease:** Prevents a crashed lock holder from holding a lock forever.
* **Fencing Tokens (Monotonic Generation IDs):** When a lock is granted, return a strictly increasing `fencing_token` (`1, 2, 3, ...`). The downstream storage/resource service checks `token >= last_seen_token` and **rejects stale writes** from a paused/expired lock holder!
* **Prefer Optimistic / Conditional DB Writes When Possible:** If the underlying store already supports atomic compare-and-swap / conditional updates (`WHERE version = ?` or `WHERE status = 'PENDING'`), you often don't even need an external lock.

---

### [Topic 40] 2. Example with Walkthrough

#### Scenario: Fencing Token Stopping a Stale Lock Holder
1. Client A acquires lock (`token = 33`, `TTL = 10s`) and prepares to write `invoice_500`.
2. Client A pauses for `12s`; lock expires; Client B acquires lock (`token = 34`) and writes `invoice_500` (`token = 34`).
3. Storage records `last_token[invoice_500] = 34`.
4. Client A wakes up and sends its delayed write carrying `token = 33`. Because `33 < 34`, storage **rejects** Client A's write—preventing data corruption!

---

### [Topic 40] Interview Patterns & When to Apply
* **Lock Only When Contention Is Worth It:** Use distributed locks for **cross-service mutual exclusion** or **deduplicating expensive/non-atomic side effects** (e.g., distributed cron/leader jobs, external API calls), paired with **TTLs** and **fencing tokens** on stateful writes.
* **Choose Backing Store Intentionally:** Use a strongly consistent/consensus store (`etcd` / `ZooKeeper` / DB row lock) when lock correctness under edge cases is critical; use `Redis` (`SET key val NX PX ttl`) for fast advisory coordination/throttling when occasional contention edge cases are acceptable.

---

### [Topic 40] Tradeoffs
| Approach | Strength | Tradeoff / Cost |
| :--- | :--- | :--- |
| **Consensus / Lease Store + Fencing** | Strong correctness & stale-writer protection via monotonic tokens | Higher latency & operational complexity than a single cache call |
| **Simple Redis `SET NX PX`** | Very fast (`sub-ms`) & simple for advisory coordination | Without fencing/quorum semantics, pauses/failovers can allow overlapping holders |
| **Optimistic Concurrency (`version` / CAS)** | No lock contention or lock-expiry edge cases on reads | Retries needed if write conflicts are very high |

---

### [Topic 40] Interview Follow-Ups & Q&A
1. **Q: Why isn't a lock's TTL alone enough to prevent two clients from writing conflicting state?**
   * **A:** Because a client can cross the TTL boundary *between* checking/holding the lock and executing the downstream write (due to a GC pause, scheduling delay, or network stall), while another client has already acquired the next lock—only a **fencing token** checked at the destination resource enforces ordering after lock expiry.
2. **Q: When should you use a *fencing token* vs. an *idempotency key*?**
   * **A:** Use a **fencing token** to prevent a **stale/expired lock holder** from overwriting newer state with out-of-order writes; use an **idempotency key** to ensure **retried identical requests** don't execute a side effect (like a charge or order) twice.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Distributed Lock Manager with Owner Tokens, Lease TTL & Storage Fencing — SDE2 LLD Implementation

We'll implement a thread-safe **Distributed Lock Coordinator & Fenced Resource Store** in C++17 demonstrating:
1. **Atomic Acquire (`SET NX PX` semantics)** returning a `LockLease` with `ownerToken` and monotonic `fencingToken`
2. **Atomic Compare-and-Delete Release** (preventing a timed-out holder from unlocking another client's lock)
3. **Lease Renewal (Watchdog extension)**
4. **Fenced Resource Storage** rejecting writes from zombie lock holders with stale fencing tokens

---

## 1. Design

```text
DistributedLockManager (mutex)
 ├── locks: lockKey -> {ownerId, fencingToken, expiresAtMs}
 ├── nextFencingToken: strictly increasing counter
 ├── tryAcquire(key, ownerId, ttlMs, nowMs) -> optional<LockLease>
 ├── renew(key, ownerId, ttlMs, nowMs) -> bool
 └── release(key, ownerId) -> bool (atomic owner match)

FencedResourceStore
 └── writeWithFencing(resourceKey, fencingToken, val) -> rejects if fencingToken < lastAppliedToken
```

---

## 2. Complete C++17 Code (`distributed_lock_fencing.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>

using namespace std;

struct LockLease {
    string lockKey;
    string ownerId;
    uint64_t fencingToken;
    long long expiresAtMs;
};

class DistributedLockManager {
private:
    mutable mutex mtx;
    unordered_map<string, LockLease> activeLocks;
    uint64_t monotonicFencingCounter = 0;

public:
    optional<LockLease> tryAcquire(const string& lockKey, const string& ownerId,
                                   long long ttlMs, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = activeLocks.find(lockKey);
        if (it != activeLocks.end()) {
            // If current lease is still valid and held by someone else, reject
            if (nowMs < it->second.expiresAtMs && it->second.ownerId != ownerId) {
                return nullopt;
            }
        }

        uint64_t token = ++monotonicFencingCounter;
        LockLease lease{lockKey, ownerId, token, nowMs + ttlMs};
        activeLocks[lockKey] = lease;
        return lease;
    }

    bool renewLease(const string& lockKey, const string& ownerId,
                    long long ttlMs, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = activeLocks.find(lockKey);
        if (it == activeLocks.end() || it->second.ownerId != ownerId ||
            nowMs >= it->second.expiresAtMs) {
            return false;
        }
        it->second.expiresAtMs = nowMs + ttlMs;
        return true;
    }

    // Equivalent to Redis Lua compare-and-delete
    bool release(const string& lockKey, const string& ownerId) {
        lock_guard<mutex> lk(mtx);
        auto it = activeLocks.find(lockKey);
        if (it == activeLocks.end() || it->second.ownerId != ownerId) {
            return false; // Refuse to delete another owner's lock!
        }
        activeLocks.erase(it);
        return true;
    }
};

class FencedResourceStore {
private:
    struct Record {
        string value;
        uint64_t highestFencingToken;
    };
    mutable mutex mtx;
    unordered_map<string, Record> records;

public:
    bool write(const string& resourceKey, uint64_t fencingToken, const string& value) {
        lock_guard<mutex> lk(mtx);
        auto it = records.find(resourceKey);
        if (it != records.end() && fencingToken < it->second.highestFencingToken) {
            cout << "[Storage REJECT] Stale fencingToken=" << fencingToken
                 << " < current=" << it->second.highestFencingToken << "\n";
            return false;
        }
        records[resourceKey] = Record{value, fencingToken};
        cout << "[Storage COMMIT] key='" << resourceKey << "' val='" << value
             << "' at fencingToken=" << fencingToken << "\n";
        return true;
    }
};

int main() {
    DistributedLockManager dlm;
    FencedResourceStore storage;

    // 1. Worker-A acquires lock at t=1000ms with 5000ms lease -> fencingToken = 1
    auto leaseA = dlm.tryAcquire("seat:12A", "worker-A", 5000, 1000);
    cout << "Worker-A acquired lock with fencingToken=" << leaseA->fencingToken << "\n";

    // 2. Worker-B tries at t=2000ms -> blocked
    auto leaseB1 = dlm.tryAcquire("seat:12A", "worker-B", 5000, 2000);
    cout << "Worker-B attempt at t=2000ms: " << (leaseB1.has_value() ? "ACQUIRED" : "BLOCKED") << "\n";

    // 3. Worker-A stalls (GC pause past t=6000ms); Worker-B acquires at t=6500ms -> fencingToken = 2
    auto leaseB2 = dlm.tryAcquire("seat:12A", "worker-B", 5000, 6500);
    cout << "Worker-B acquired after lease expiry with fencingToken=" << leaseB2->fencingToken << "\n";
    storage.write("seat:12A", leaseB2->fencingToken, "RESERVED_BY_B");

    // 4. Zombie Worker-A wakes up at t=7000ms:
    //    (a) Its stale write is rejected by storage fencing check
    storage.write("seat:12A", leaseA->fencingToken, "RESERVED_BY_A");
    //    (b) Its unlock call cannot delete Worker-B's lock
    bool unlocked = dlm.release("seat:12A", "worker-A");
    cout << "Zombie Worker-A release result: " << (unlocked ? "DELETED" : "IGNORED_NOT_OWNER") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread distributed_lock_fencing.cpp -o distributed_lock_fencing
./distributed_lock_fencing
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Dual Protection Against Zombie Workers:** Even after `worker-A`'s 5-second lease expires during a stall, `FencedResourceStore` rejects its delayed write (`1 < 2`) *and* `dlm.release("seat:12A", "worker-A")` refuses to release `worker-B`'s active lock.
Topic 25: Consensus & Leader Election (Raft, Paxos, Quorum, Split-Brain)
