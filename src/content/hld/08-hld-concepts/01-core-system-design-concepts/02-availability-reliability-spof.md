---
title: "Availability, Reliability & Single Point of Failure (SPOF)"
order: 1102
subsection: "HLD Concepts - Core System Design Concepts"
tags: [hld, system-design, topic-02]
---

# Availability, Reliability & Single Point of Failure (SPOF) — Complete SDE2 Interview Guide

In SDE2 system design interviews, availability and reliability are the primary lenses used to critique your architecture diagram. Every single box without redundancy is a potential Single Point of Failure (SPOF) that an interviewer will ask you to break.

You should be able to explain:
- Availability vs. reliability (reachable vs. returning uncorrupted, accurate results)
- The "nines" of availability (`99.9%` vs. `99.99%` vs. `99.999%`) and composite availability math
- Identifying and eliminating SPOFs across DNS, Load Balancers, App tier, Cache, Database, and Queues
- Active-Passive vs. Active-Active redundancy and split-brain prevention
- Graceful degradation, bulkheads, and fault isolation
- Follow-up questions an interviewer might ask

---

## 1. Availability vs. Reliability

| Metric | Question It Answers | Formula / Measure | Failure Example |
| :--- | :--- | :--- | :--- |
| **Availability** | Is the system reachable and responding to requests? | $\frac{\text{Uptime}}{\text{Uptime} + \text{Downtime}}$ | Server crashes or returns `HTTP 503` |
| **Reliability** | Does the system return *accurate, uncorrupted* results consistently? | Probability of error-free operation over time $T$ | Server responds `200 OK` fast, but lost a committed payment or returned stale/corrupted data |

**Key interview point:** A system can be highly available yet unreliable (e.g., an AP store returning stale/conflicting inventory counts during a partition), or reliable yet unavailable (e.g., a CP database rejecting all writes during a partition to preserve consistency).

---

## 2. The "Nines" of Availability & Composite Math

| Availability SLA | Allowed Downtime / Year | Allowed Downtime / Month | Typical Architecture |
| :--- | :--- | :--- | :--- |
| **99% (Two nines)** | 3.65 days | 7.31 hours | Single server with periodic backups |
| **99.9% (Three nines)** | 8.77 hours | 43.8 minutes | Multi-instance app + managed DB with automated failover |
| **99.95%** | 4.38 hours | 21.9 minutes | Multi-AZ load balancers, app cluster, synchronous standby DB |
| **99.99% (Four nines)** | 52.6 minutes | 4.38 minutes | Multi-AZ active-active compute, automated quorum failover, zero-downtime deploys |
| **99.999% (Five nines)** | 5.26 minutes | 26.3 seconds | Multi-region active-active, automated traffic shifting, chaos-tested self-healing |

### Series vs. Parallel Availability Math
- **Series dependencies (every hop required):** $A_{\text{total}} = A_1 \times A_2 \times \dots \times A_n$.
  If LB (`99.99%`), App (`99.9%`), and DB (`99.9%`) are in series:
  $$A_{\text{total}} = 0.9999 \times 0.999 \times 0.999 \approx 99.79\%$$
- **Parallel redundant nodes (any 1 of $k$ nodes needed):** $A_{\text{parallel}} = 1 - (1 - A_{\text{node}})^k$.
  Two independent `99%` nodes in parallel yield:
  $$1 - (0.01)^2 = 99.99\%$$

---

## 3. Eliminating Single Points of Failure (SPOFs)

```text
BEFORE (Full of SPOFs):
Users -> Single LB -> Single App -> Single DB

AFTER (SPOF-Eliminated Multi-AZ Architecture):
                      Users
                        |
                Anycast / Geo-DNS
                        |
            +-----------+-----------+
            |                       |
            v                       v
         LB-1 (AZ-1)             LB-2 (AZ-2)      <-- Active-Active LBs
            |                       |
            +-----------+-----------+
                        |
            +-----------+-----------+
            |                       |
            v                       v
      App Pool (AZ-1)         App Pool (AZ-2)     <-- Stateless Auto-Scaled
            |                       |
            +-----------+-----------+
                        |
            +-----------+-----------+
            |                       |
            v                       v
      Primary DB (AZ-1) ====> Sync Standby (AZ-2) <-- Automated Failover
```

### Every Tier's SPOF Fix
1. **DNS / Edge:** Multi-provider Anycast DNS with health-checked routing.
2. **Load Balancer:** Active-Active LB pair behind Virtual IP (VRRP/BGP Anycast) or cloud-managed multi-AZ NLB/ALB.
3. **Compute Tier:** Stateless instances spread across $\ge 2$ Availability Zones (AZs).
4. **Cache Tier:** Redis Cluster / Sentinel with primary + replica across AZs; fallback to DB with rate limiting/singleflight if cache fails.
5. **Database Tier:** Primary + synchronous/semi-synchronous standby in another AZ with automated leader election + fencing tokens.
6. **Message Broker:** Multi-broker cluster (e.g., Kafka with `replication.factor=3`, `min.insync.replicas=2`).

---

## 4. Active-Passive vs. Active-Active Redundancy

| Dimension | Active-Passive (Primary-Standby) | Active-Active |
| :--- | :--- | :--- |
| **Traffic Handling** | Active handles 100% traffic; standby is idle/warm | All nodes serve traffic concurrently |
| **Resource Utilization** | Lower (standby sits idle until failover) | High (all provisioned capacity is used) |
| **Failover Time** | Seconds to minutes (heartbeat timeout + promotion) | Near-zero (healthy nodes immediately absorb traffic) |
| **Complexity** | Simpler; no concurrent write conflicts | Higher; requires stateless design or conflict resolution |

---

## 5. Fault Isolation: Bulkheads & Graceful Degradation

Even with redundancy, a bug or traffic surge in one feature can take down the entire service unless isolated:

- **Bulkhead Pattern:** Partition thread pools, connection pools, and worker queues per downstream dependency or tenant. If the Recommendations service hangs and exhausts its 20 threads, the Checkout service's 50 threads remain unaffected.
- **Graceful Degradation:** When non-critical subsystems fail, shed optional features instead of failing the core user journey (e.g., if personalized recommendations fail on an e-commerce homepage, serve cached bestseller items instead of returning `HTTP 500`).

---

## 6. SDE2 Interview Follow-Up Questions & Answers

**Q1. What is "split-brain" during active-passive failover, and how do you prevent it?**
If network communication between Primary and Standby breaks while both are still alive, the Standby promotes itself to Primary—resulting in *two* nodes accepting writes and diverging data. Prevent it using **majority quorum consensus** (Raft/Paxos where a partitioned minority cannot elect a leader), **fencing tokens** (monotonically increasing epoch numbers rejected by storage), and **STONITH** (Shoot The Other Node In The Head).

**Q2. Why doesn't 2x server capacity guarantee zero downtime during an Availability Zone failure?**
If you run 2 instances across 2 AZs at 80% utilization each and 1 AZ dies, the surviving instance suddenly receives 160% load and collapses in a cascading overload. Always provision for **$N + 1$ or $N + 2$ redundancy** so surviving zones stay below ~70% utilization after losing an AZ.

**Q3. How do correlated failures break theoretical parallel availability math?**
The formula $1 - (1 - A)^k$ assumes failures are statistically independent. In reality, a bad config push, a shared certificate expiration, a poison-pill request, or a single power grid feeding two racks causes correlated simultaneous failures. Mitigate via staged canary rollouts, multi-AZ/multi-region isolation, and input validation.

**Q4. What is the difference between MTBF and MTTR, and which matters more in modern cloud systems?**
- **MTBF (Mean Time Between Failures):** Average uptime between outages.
- **MTTR (Mean Time To Recovery):** Average time to detect, mitigate, and restore service.
$$\text{Availability} = \frac{\text{MTBF}}{\text{MTBF} + \text{MTTR}}$$
In distributed systems where hardware crashes are inevitable, minimizing **MTTR** via automated health checks, instant failover, and fast rollbacks has the highest impact on achieving 99.99%+ availability.

**Q5. How do you protect a system from a "poison pill" request?**
A poison pill is a malformed request or message that crashes whichever worker processes it—causing retries to sequentially crash every replica in the cluster. Prevent it via strict schema validation at the edge, catching panics/exceptions per request, and routing repeatedly failing queue messages to a **Dead-Letter Queue (DLQ)** after $K$ attempts.

**Q6. What is a circuit breaker vs. a bulkhead?**
A **circuit breaker** stops calling a failing remote dependency across time (`Closed -> Open -> Half-Open`), whereas a **bulkhead** isolates local resources (threads, memory, connections) across space so one slow dependency cannot starve other components.

**Q7. How does graceful degradation differ from failover?**
Failover switches traffic to an equivalent redundant replica; graceful degradation intentionally reduces functionality (e.g., disabling live search autocomplete or returning cached data) to preserve core availability under extreme stress.

**Q8. Why can adding retries reduce system availability during a partial outage?**
If a service is operating at 100% capacity and failing 20% of requests, 3x retries multiply incoming load to $1.6\times$–$3\times$, pushing the service into total collapse (retry storm). Always bound retries, use exponential backoff + jitter, and enforce a per-request retry budget.

---

## 7. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Availability vs. Reliability** | Reachable uptime vs. accurate, uncorrupted execution |
| **99.99% Availability** | ~52.6 minutes downtime/year (~4.38 mins/month) |
| **Series Availability** | Multiplies probabilities ($A_1 \times A_2$); chains of dependencies degrade SLA |
| **Split-Brain** | Dual leaders after network partition; solved via quorum + fencing tokens |
| **Bulkhead Pattern** | Isolates thread/connection pools per dependency to stop cascading failure |
| **Graceful Degradation** | Drops non-critical features under overload to keep core path alive |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 01 — Single Point of Failure (SPOF)

* **Category:** Core Concepts
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** High Availability, Redundancy, Failover, Load Balancing, Consensus

---

### [Topic 01] 1. Detailed Explanation

A **Single Point of Failure (SPOF)** is any single hardware, software, network, or operational component whose failure causes the **entire system** (or a critical user-facing workflow) to stop functioning.

#### Where SPOFs Hide in Real Architectures
1. **Compute Layer:** A single web/API server handling all traffic without horizontal replicas.
2. **Load Balancing / Edge Layer:** A single reverse proxy or load balancer instance without active-passive VIP failover (Keepalived/VRRP) or multi-AZ managed LBs.
3. **Database Layer:** A single primary database node with no standby replica, or synchronous replication to only one replica that blocks writes on replica failure.
4. **Coordination & State Layer:** A single un-replicated Redis instance storing session tokens, or a single Zookeeper/etcd node instead of a 3- or 5-node quorum cluster.
5. **Network & Infrastructure:** Single Availability Zone (AZ), single ISP/DNS provider, or an expired TLS certificate / unrotated secret with no automated renewal.

#### How to Eliminate SPOFs
* **Stateless Tier:** Run $N \ge 2$ identical instances across multiple AZs behind a health-checked load balancer.
* **Stateful Tier:** Use primary-replica failover (automated promotion via Raft/Paxos/Sentinel) or leaderless quorum replication (`N = 3, W = 2, R = 2`).
* **Queues & Brokers:** Replicate partitions across multiple brokers (`replication.factor = 3`, `min.insync.replicas = 2` in Kafka).

---

### [Topic 01] 2. Example with Walkthrough

#### Scenario: E-Commerce Checkout Pipeline
* **Initial Design (4 Hidden SPOFs):**
  `Client -> Single Nginx VM -> Single Checkout Service -> Single PostgreSQL Primary + Single Redis Cart Cache`
* **Failure Impact:**
  * If the Nginx VM crashes $\to$ 100% outage.
  * If Redis crashes $\to$ all active shopping carts disappear (or checkout throws `500` errors).
  * If PostgreSQL disk fails $\to$ orders halt and unbacked-up data is lost.
* **Refactored SPOF-Free Design:**
  1. **Edge:** Multi-AZ Cloud Load Balancer + Multi-AZ API Gateway.
  2. **Stateless Compute:** Auto-scaling group of `>= 3` Checkout Service pods spread across `3` AZs.
  3. **Cache:** Redis Cluster with primary + replica shards across AZs (and DB fallback for cart reads).
  4. **Database:** PostgreSQL Primary in AZ-1 with synchronous standby in AZ-2 + asynchronous read replica in AZ-3 + continuous WAL archiving to S3.

---

### [Topic 01] Interview Patterns & When to Apply
* **Architecture Audit Pattern:** At the end of *every* system design interview, trace a request from DNS $\to$ CDN $\to$ LB $\to$ App $\to$ Cache $\to$ Queue $\to$ DB and explicitly ask: *"If node $X$ dies right now, what breaks and how does traffic recover?"*
* **Quorum Sizing Rule:** Always deploy coordination clusters (etcd, ZooKeeper, Raft) in odd sizes ($2f + 1$, typically `3` or `5`) so losing $f$ nodes leaves a strict majority ($f + 1$).

---

### [Topic 01] Tradeoffs
| Dimension | Eliminating SPOFs (Full Redundancy) | Single-Instance / Minimal Redundancy |
| :--- | :--- | :--- |
| **Availability** | High (`99.95%`–`99.999%`); survives node/AZ crashes | Low; any crash or maintenance window causes downtime |
| **Infrastructure Cost** | `2x`–`3x+` compute, storage, and cross-AZ bandwidth | Minimal hardware and network footprint |
| **Operational Complexity** | Split-brain risks, replication lag, leader election, distributed debugging | Simple deployment, single source of truth, trivial debugging |
| **Write Latency** | Higher when synchronous cross-AZ replication is enabled | Lowest local disk/memory write latency |

---

### [Topic 01] Interview Follow-Ups & Q&A
1. **Q: Can adding redundancy ever *decrease* availability?**
   * **A:** Yes—if failover orchestration has bugs (causing **split-brain** where two primaries accept conflicting writes) or if synchronous replication to a slow replica stalls all primary writes.
2. **Q: Why is a 2-node Raft/ZooKeeper cluster no more fault-tolerant than a 1-node cluster?**
   * **A:** Majority quorum of `2` is $\lfloor 2/2 \rfloor + 1 = 2$ nodes. Losing even `1` node leaves `1 < 2`, halting consensus—so `3` nodes (tolerating `1` failure) is the minimum useful quorum size.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Active-Passive Failover Coordinator & Bulkhead Executor — SDE2 LLD Implementation

We'll implement a thread-safe **High-Availability Failover & Bulkhead Manager** in C++17 demonstrating:
1. Heartbeat-driven **Active-Passive Primary Election** with monotonic **Fencing Tokens (Epoch)** to prevent split-brain writes
2. **Bulkhead Resource Isolation** (separate concurrency semaphores/quotas per subsystem so a stalled downstream service cannot exhaust worker capacity for critical paths)
3. **Graceful Degradation Fallback** when a non-critical bulkhead is saturated

---

## 1. Design

```text
HighAvailabilityCluster
 ├── Nodes: [Primary (epoch=1), Standby (warm)]
 ├── recordHeartbeat(nodeId, nowMs) & checkFailover(nowMs):
 │     └── If Primary misses heartbeat > timeoutMs -> promote Standby with epoch++
 └── executeWithFencing(epoch, writeOp):
       └── Reject stale writes where epoch < currentEpoch (split-brain protection)

BulkheadExecutor
 ├── Partition "checkout" -> maxConcurrent = 4
 └── Partition "recommendations" -> maxConcurrent = 1 (with cached fallback)
```

---

## 2. Complete C++17 Code (`ha_failover_bulkhead.cpp`)

```cpp
#include <atomic>
#include <cstdint>
#include <functional>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Active-Passive Failover with Fencing Tokens
// ============================================================

struct ClusterMember {
    string nodeId;
    bool isPrimary = false;
    bool alive = true;
    long long lastHeartbeatMs = 0;
};

class FailoverCoordinator {
private:
    mutable mutex mtx;
    vector<ClusterMember> members;
    uint64_t currentEpoch = 0;
    long long heartbeatTimeoutMs;

public:
    explicit FailoverCoordinator(long long timeoutMs = 3000)
        : heartbeatTimeoutMs(timeoutMs) {}

    uint64_t registerNode(const string& nodeId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        bool makePrimary = members.empty();
        if (makePrimary) {
            ++currentEpoch;
        }
        members.push_back(ClusterMember{nodeId, makePrimary, true, nowMs});
        return currentEpoch;
    }

    void heartbeat(const string& nodeId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        for (auto& m : members) {
            if (m.nodeId == nodeId) {
                m.lastHeartbeatMs = nowMs;
                m.alive = true;
                return;
            }
        }
    }

    // Returns newly elected primary ID if failover occurred
    optional<pair<string, uint64_t>> evaluateHealth(long long nowMs) {
        lock_guard<mutex> lk(mtx);
        bool primaryHealthy = false;

        for (auto& m : members) {
            if ((nowMs - m.lastHeartbeatMs) > heartbeatTimeoutMs) {
                m.alive = false;
                if (m.isPrimary) {
                    m.isPrimary = false;
                }
            } else if (m.isPrimary && m.alive) {
                primaryHealthy = true;
            }
        }

        if (primaryHealthy) {
            return nullopt;
        }

        // Promote first healthy standby with incremented fencing epoch
        for (auto& m : members) {
            if (m.alive) {
                m.isPrimary = true;
                ++currentEpoch;
                return make_pair(m.nodeId, currentEpoch);
            }
        }
        return nullopt;
    }

    // Storage layer validates fencing token to block zombie primary writes
    bool commitFencedWrite(const string& writerNodeId, uint64_t writerEpoch, const string& payload) {
        lock_guard<mutex> lk(mtx);
        if (writerEpoch != currentEpoch) {
            cout << "[Fencing REJECT] Stale write from " << writerNodeId
                 << " (epoch=" << writerEpoch << " < current=" << currentEpoch << ")\n";
            return false;
        }
        cout << "[Fencing ACCEPT] Write by " << writerNodeId
             << " (epoch=" << writerEpoch << "): " << payload << "\n";
        return true;
    }
};

// ============================================================
// 2. Bulkhead Executor with Graceful Degradation
// ============================================================

class BulkheadPool {
private:
    struct Partition {
        int maxConcurrent;
        int inFlight = 0;
    };

    mutable mutex mtx;
    unordered_map<string, Partition> partitions;

public:
    void createPartition(const string& name, int maxConcurrent) {
        if (maxConcurrent <= 0) throw invalid_argument("Concurrency limit must be positive.");
        lock_guard<mutex> lk(mtx);
        partitions[name] = Partition{maxConcurrent, 0};
    }

    template <typename PrimaryFn, typename FallbackFn>
    auto execute(const string& partitionName, PrimaryFn&& primaryWork, FallbackFn&& fallbackWork)
        -> decltype(primaryWork()) {
        {
            lock_guard<mutex> lk(mtx);
            auto it = partitions.find(partitionName);
            if (it == partitions.end()) {
                throw runtime_error("Unknown bulkhead partition: " + partitionName);
            }
            if (it->second.inFlight >= it->second.maxConcurrent) {
                cout << "[Bulkhead FULL:" << partitionName << "] Triggering graceful fallback\n";
                return fallbackWork();
            }
            it->second.inFlight++;
        }

        struct Guard {
            BulkheadPool* pool;
            string name;
            ~Guard() {
                lock_guard<mutex> lk(pool->mtx);
                pool->partitions[name].inFlight--;
            }
        } guard{this, partitionName};

        return primaryWork();
    }
};

int main() {
    FailoverCoordinator ha(3000);
    uint64_t epoch1 = ha.registerNode("DB-Primary-AZ1", 1000);
    ha.registerNode("DB-Standby-AZ2", 1000);

    // At t=2000ms, Primary writes normally
    ha.commitFencedWrite("DB-Primary-AZ1", epoch1, "order_101=PAID");

    // At t=4500ms, only Standby sent a heartbeat; Primary timed out (> 3000ms)
    ha.heartbeat("DB-Standby-AZ2", 4200);
    auto promoted = ha.evaluateHealth(4500);
    if (promoted) {
        cout << "[Failover] Promoted " << promoted->first
             << " at new epoch=" << promoted->second << "\n";
    }

    // Old zombie Primary wakes up and attempts a stale write -> blocked by fencing token
    ha.commitFencedWrite("DB-Primary-AZ1", epoch1, "order_101=CANCELLED");
    if (promoted) {
        ha.commitFencedWrite(promoted->first, promoted->second, "order_102=PAID");
    }

    // Bulkhead isolation demo
    BulkheadPool bulkheads;
    bulkheads.createPartition("checkout", 2);
    bulkheads.createPartition("recommendations", 1);

    string rec = bulkheads.execute(
        "recommendations",
        []() -> string { return "Personalized ML Picks"; },
        []() -> string { return "Cached Top Sellers (Fallback)"; }
    );
    cout << "Recommendation result: " << rec << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread ha_failover_bulkhead.cpp -o ha_failover_bulkhead
./ha_failover_bulkhead
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Monotonic Fencing Tokens (`currentEpoch`):** Even if `DB-Primary-AZ1` suffers a long GC pause or asymmetric network partition and attempts a delayed write with `epoch=1`, the storage/coordinator rejects it because `currentEpoch` has advanced to `2`.
- **Exception-Safe Bulkhead Guard:** The local RAII `Guard` struct ensures `inFlight` is always decremented even if `primaryWork()` throws an exception.
Topic 3: Latency vs. Throughput vs. Bandwidth
