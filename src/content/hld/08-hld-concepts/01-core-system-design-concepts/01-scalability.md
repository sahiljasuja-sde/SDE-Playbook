---
title: "Scalability (Vertical vs. Horizontal Scaling)"
order: 1101
subsection: "HLD Concepts - Core System Design Concepts"
tags: [hld, system-design, topic-01]
---

# Scalability (Vertical vs. Horizontal Scaling) — Complete SDE2 Interview Guide

Scalability is the foundational capability of any production distributed system. At SDE2 level, you must go far beyond defining "scale up vs. scale out" and articulate stateful vs. stateless bottlenecks, auto-scaling mechanics, cold starts, connection draining, and why scaling one tier frequently shifts the bottleneck downstream.

You should be able to explain:
- What scalability actually measures (maintaining latency and throughput SLAs under rising load)
- Vertical scaling vs. horizontal scaling tradeoffs
- Stateless vs. stateful services and why shared state blocks horizontal scaling
- Auto-scaling triggers, cooldowns, warm-up / slow start, and connection draining
- Why scaling the compute tier exposes database and downstream bottlenecks
- Capacity estimation math for SDE2 interviews
- Follow-up questions an interviewer might ask

---

## 1. What is Scalability?

Scalability is the capability of a system to handle an increasing amount of workload—such as higher request volume (RPS), larger datasets, or more concurrent users—without degrading performance (latency and error rates).

Suppose you launch a web application on a single server handling 1,000 RPS at 30 ms p99 latency:

```text
Users (1,000 RPS)
      |
      v
  App Server (4 vCPU, 8 GB RAM) -> p99: 30 ms
      |
      v
   Database
```

Now traffic grows 10x to 10,000 RPS:
- Request queues build up on the server.
- CPU hits 100%, context switching spikes, and garbage collection / allocator stalls worsen.
- p99 latency jumps from 30 ms to 4,000 ms, and requests begin timing out.

**Key interview point:** A system is only *scalable* if adding resources increases capacity proportionally (linearly or sub-linearly) without architectural rewrites or collapsing tail latency.

---

## 2. Real-World Example: Scaling an E-Commerce Backend from 1K to 100K RPS

Consider an e-commerce platform preparing for a flash sale:

```text
                    Users (100,000 RPS)
                            |
                            v
                       CDN / Edge
                            |
                            v
                     L7 Load Balancer
                 /      |       |      \
                v       v       v       v
             App-1    App-2   App-3 ... App-50   (Stateless Compute Tier)
                \       |       |       /
                 v      v       v      v
              Distributed Cache (Redis Cluster)
                            |
                            v
              Sharded Primary + Read Replicas
```

1. **Static assets** (product images, JS bundles) are offloaded to a CDN so origin servers never serve them.
2. **Application servers** are stateless—any instance can serve any request by reading session/cart state from Redis.
3. **Auto-scaling** adds App instances horizontally when CPU or request queue depth exceeds thresholds.
4. **Data tier** scales separately using read replicas for product browsing and horizontal sharding for orders/carts.

---

## 3. Vertical Scaling vs. Horizontal Scaling

| Dimension | Vertical Scaling (Scale Up) | Horizontal Scaling (Scale Out) |
| :--- | :--- | :--- |
| **Mechanism** | Upgrade CPU, RAM, NVMe IOPS, or NIC on one machine | Add more commodity machines behind a load balancer |
| **Architecture Complexity** | Low; single-process memory, local locks, no network hops | High; requires load balancing, service discovery, distributed state |
| **Upper Limit** | Hard hardware ceiling (e.g., max cores/RAM on largest cloud VM) | Practically unbounded |
| **Availability** | Single Point of Failure (SPOF); upgrades often require downtime | High availability; rolling upgrades and node failures survive |
| **Cost Curve** | Super-linear cost for top-tier high-core/high-RAM hardware | Linear cost using standard commodity instances |
| **Best Fit** | Single-node relational DBs (early stage), in-memory monoliths | Stateless API servers, distributed caches, partitioned storage |

---

## 4. Stateless vs. Stateful Services

Horizontal scaling requires decoupling compute from local machine state:

```text
Anti-Pattern (Stateful App):
User A -> LB -> App-1 (stores User A's session in local RAM)
User A -> LB -> App-2 (session missing -> user logged out!)

Production Pattern (Stateless App):
User A -> LB -> App-1 or App-2
                     |
                     v
            Redis / Distributed Store (externalized state)
```

- **Stateless tier:** Stores zero client session state locally between requests. Any node can fail or be added immediately.
- **Stateful tier:** Databases, caches, and message brokers hold persistent or in-memory state. Scaling stateful tiers requires **partitioning (sharding)** and **replication**.

---

## 5. Auto-Scaling Mechanics: Warm-Up, Slow Start, and Connection Draining

Adding or removing servers dynamically introduces subtle production failure modes:

### Scale-Out Lifecycle
```text
Metric Spike (CPU > 70% for 2 mins)
       |
       v
Provision New Instance
       |
       v
Startup & Cache Warm-Up (establish DB pools, load config)
       |
       v
Readiness Probe Passes (GET /ready -> 200 OK)
       |
       v
Slow Start (gradually ramp traffic weight 10% -> 100%)
```

### Scale-In Lifecycle (Connection Draining)
1. Mark instance as `DRAINING` in the load balancer.
2. Stop routing new requests to the draining node.
3. Allow in-flight requests to complete up to a drain timeout (e.g., 30 seconds).
4. Terminate the instance cleanly without dropping active user requests.

---

## 6. Capacity Estimation Math for Interviews

Suppose an API must sustain **50,000 RPS** peak traffic, and load testing shows one instance handles **1,500 RPS** at target p99 latency:

$$\text{Raw Instances} = \frac{50,000}{1,500} \approx 34$$

Applying a **70% target utilization headroom** (to absorb traffic spikes, GC pauses, and availability-zone failure):

$$\text{Provisioned Instances} = \left\lceil \frac{50,000}{1,500 \times 0.70} \right\rceil = \lceil 47.6 \rceil = 48 \text{ instances}$$

---

## 7. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why does scaling the application tier from 10 to 100 servers sometimes fail to increase total system throughput?**
Because the bottleneck shifts to a shared downstream dependency—most commonly a single primary database, a hot Redis shard, or an external third-party API rate limit. In fact, 100 app servers opening 100 connections each (10,000 DB connections) can overwhelm the database's connection pool and worsen throughput via lock contention.

**Q2. What is the difference between horizontal scaling and elasticity?**
Scalability is the architectural ability to handle higher load by adding resources; elasticity is the automated ability to dynamically provision *and* deprovision resources in real time as traffic fluctuates (e.g., diurnal peaks vs. 3 AM troughs).

**Q3. Why are reactive auto-scaling policies (e.g., CPU > 75%) sometimes too slow for flash sales?**
Provisioning a VM or container, pulling images, warming JVM/caches, and passing readiness checks can take 1–5 minutes. For predictable spikes (flash sales, scheduled broadcasts), combine **scheduled/predictive pre-scaling** with reactive auto-scaling and **load shedding**.

**Q4. What is the "thundering herd" / cold-cache problem when scaling out?**
If a newly added cache node or warmed app instance receives full traffic immediately before its local cache or connection pool is populated, cache misses surge against the backing database. **Slow start** (gradually ramping weight) and **pre-warming** prevent this.

**Q5. When should you scale vertically before scaling horizontally?**
Early in a system's lifecycle—especially for a relational database—vertical scaling avoids distributed transactions, cross-shard joins, and operational complexity until you approach hardware limits or need multi-AZ/multi-region fault tolerance.

**Q6. What metrics make better auto-scaling triggers than raw CPU utilization?**
Request queue depth, active concurrent requests per instance, p95/p99 latency, and custom business backlog metrics (e.g., Kafka consumer lag) often detect saturation earlier than CPU alone, especially for I/O-bound services.

**Q7. How do you prevent auto-scaling oscillation ("flapping")?**
Use **cooldown periods** (e.g., wait 3–5 minutes after scaling out before scaling in), asymmetric thresholds (scale out at 70% CPU over 2 mins; scale in below 30% CPU over 10 mins), and moving-window averages.

**Q8. How does database connection pooling interact with horizontal scaling?**
If each app server opens 50 DB connections and auto-scaling jumps from 10 to 200 app servers, the DB receives 10,000 connections and exhausts RAM/CPU on context switching. Place a connection pooler (e.g., PgBouncer / RDS Proxy) between the app tier and the DB.

---

## 8. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Vertical Scaling** | Add CPU/RAM/disk to one node; simple, hits hardware ceiling & SPOF |
| **Horizontal Scaling** | Add nodes behind a load balancer; requires stateless compute |
| **Readiness Probe** | Gates traffic until startup and pool initialization finish |
| **Slow Start** | Ramps traffic gradually to avoid cold-cache overload |
| **Connection Draining** | Finishes in-flight requests before terminating a scaled-in node |
| **Downstream Bottleneck** | Scaling compute without scaling DB/caches moves the failure point |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 51 — Vertical vs. Horizontal Scaling

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Scale Up vs Scale Out, Statelessness, Load Balancing, Sharding

---

### [Topic 51] 1. Detailed Explanation

* **Vertical Scaling (Scaling Up):** Increases capacity of a **single machine** by adding more CPU cores, RAM, faster NVMe SSDs, or higher network bandwidth.
* **Horizontal Scaling (Scaling Out):** Increases total system capacity by adding **more independent machines/nodes** and distributing workload across them via load balancing (for stateless compute) or partitioning/sharding (for stateful data).

---

### [Topic 51] 2. Example with Walkthrough

#### Scenario: Scaling a Search/Recommendation API from `500` RPS to `25,000` RPS
* At `500` RPS, a single `8-vCPU, 32 GB RAM` instance handles load easily with `15 ms` `p99` latency.
* At `25,000` RPS, a single node saturates CPU/network queues; scaling horizontally to `12` stateless instances behind a load balancer distributes traffic (`~2,083` RPS per node), adds redundancy if one instance dies, and lets you autoscale up during peak hours and down at night.

---

### [Topic 51] Interview Patterns & When to Apply
* **Don't Over-Engineer Early, Don't Hit a Wall Late:** Start simple on a single node/primary with room to grow, and explicitly call out **horizontal scale-out** for stateless tiers, read replicas/sharding for data tiers, and **high availability across AZs** so a single machine isn't an SPOF.

---

### [Topic 51] Tradeoffs
| Dimension | Vertical Scaling | Horizontal Scaling |
| :--- | :--- | :--- |
| **Code & Architecture Changes** | Minimal/none | Requires statelessness, load balancing, & (for data) shard routing/rebalancing |
| **Upper Limit** | Capped by largest available instance/hardware & cost curve | Scales across many nodes (subject to coordination/shard hotspots) |
| **Fault Tolerance** | Still a single machine unless paired with standby failover | Naturally survives individual node loss across replicas/AZs |
| **Operational Complexity** | Low (one node to manage, but restarts cause downtime without failover) | Higher (service discovery, health checks, rolling deploys, distributed state) |

---

### [Topic 51] Interview Follow-Ups & Q&A
1. **Q: Why can't you scale a database *writes* horizontally just by adding more stateless application servers?**
   * **A:** Adding stateless app servers only increases compute/connection capacity at the app tier—if all writes still hit **one primary database node**, that single primary's disk IOPS, WAL throughput, and CPU remain the bottleneck until you shard writes or use a distributed/partitioned database.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Auto-Scaler & Capacity Cluster Simulator — SDE2 LLD Implementation

We'll implement a thread-safe **Auto-Scaling Compute Cluster Controller** in C++17 that models horizontal scaling lifecycle states:
1. Provisioning nodes (`WARMING_UP` -> `READY` -> `DRAINING` -> `TERMINATED`)
2. Enforcing `minInstances`, `maxInstances`, and `targetUtilization`
3. Cooldown window enforcement to prevent scale-in/scale-out flapping
4. Request routing only to `READY` nodes and graceful connection draining on scale-in
5. RAII request leases tracking per-node active load

---

## 1. Design

```text
AutoScalingCluster
 ├── Nodes: [Node-1 (READY), Node-2 (WARMING_UP), Node-3 (DRAINING)]
 ├── evaluateAndScale(currentRps, nowSec):
 │     ├── Compute desired instances from target utilization
 │     ├── Respect cooldownSec & [minInstances, maxInstances]
 │     ├── Scale-out -> add WARMING_UP node
 │     └── Scale-in  -> transition READY node to DRAINING
 └── acquireNode() -> RAII RequestLease (increments/decrements activeRequests)
```

---

## 2. Complete C++17 Code (`autoscaler_cluster.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <functional>
#include <iostream>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class NodeState {
    WARMING_UP,
    READY,
    DRAINING
};

struct ComputeNode {
    uint64_t id;
    string name;
    int maxRpsCapacity;
    int activeRequests = 0;
    NodeState state = NodeState::WARMING_UP;
    long long createdAtSec = 0;
};

class RequestLease {
private:
    function<void()> onRelease;

public:
    RequestLease() = default;
    explicit RequestLease(function<void()> fn) : onRelease(move(fn)) {}

    RequestLease(const RequestLease&) = delete;
    RequestLease& operator=(const RequestLease&) = delete;

    RequestLease(RequestLease&& other) noexcept : onRelease(move(other.onRelease)) {
        other.onRelease = nullptr;
    }

    RequestLease& operator=(RequestLease&& other) noexcept {
        if (this != &other) {
            release();
            onRelease = move(other.onRelease);
            other.onRelease = nullptr;
        }
        return *this;
    }

    ~RequestLease() { release(); }

    void release() {
        if (onRelease) {
            auto fn = move(onRelease);
            onRelease = nullptr;
            fn();
        }
    }

    explicit operator bool() const { return static_cast<bool>(onRelease); }
};

struct ClusterState {
    mutable mutex mtx;
    unordered_map<uint64_t, shared_ptr<ComputeNode>> nodes;
    uint64_t nextNodeId = 1;
    size_t rrCursor = 0;
};

class AutoScalingCluster {
private:
    shared_ptr<ClusterState> state;
    size_t minInstances;
    size_t maxInstances;
    int perNodeCapacityRps;
    double targetUtilization;
    long long warmUpSec;
    long long cooldownSec;
    long long lastScaleActionSec = -1000000;

    void addNodeLocked(long long nowSec, bool startReady = false) {
        uint64_t id = state->nextNodeId++;
        auto node = make_shared<ComputeNode>();
        node->id = id;
        node->name = "App-" + to_string(id);
        node->maxRpsCapacity = perNodeCapacityRps;
        node->state = startReady ? NodeState::READY : NodeState::WARMING_UP;
        node->createdAtSec = nowSec;
        state->nodes[id] = node;
    }

public:
    AutoScalingCluster(size_t minInst, size_t maxInst, int nodeCapRps,
                       double targetUtil = 0.70, long long warmUp = 5, long long cooldown = 10)
        : state(make_shared<ClusterState>()),
          minInstances(minInst),
          maxInstances(maxInst),
          perNodeCapacityRps(nodeCapRps),
          targetUtilization(targetUtil),
          warmUpSec(warmUp),
          cooldownSec(cooldown) {
        if (minInstances == 0 || minInstances > maxInstances || perNodeCapacityRps <= 0) {
            throw invalid_argument("Invalid cluster scaling bounds.");
        }
        lock_guard<mutex> lk(state->mtx);
        for (size_t i = 0; i < minInstances; ++i) {
            addNodeLocked(0, true);
        }
    }

    void tickLifecycle(long long nowSec) {
        lock_guard<mutex> lk(state->mtx);
        for (auto it = state->nodes.begin(); it != state->nodes.end();) {
            auto& node = it->second;
            if (node->state == NodeState::WARMING_UP && (nowSec - node->createdAtSec) >= warmUpSec) {
                node->state = NodeState::READY;
                cout << "[t=" << nowSec << "s] " << node->name << " passed readiness -> READY\n";
            }
            if (node->state == NodeState::DRAINING && node->activeRequests == 0) {
                cout << "[t=" << nowSec << "s] " << node->name << " drained -> TERMINATED\n";
                it = state->nodes.erase(it);
            } else {
                ++it;
            }
        }
    }

    void evaluateAndScale(int observedRps, long long nowSec) {
        tickLifecycle(nowSec);
        lock_guard<mutex> lk(state->mtx);

        if ((nowSec - lastScaleActionSec) < cooldownSec) {
            return;
        }

        size_t activePoolSize = 0;
        for (const auto& [_, node] : state->nodes) {
            if (node->state == NodeState::READY || node->state == NodeState::WARMING_UP) {
                ++activePoolSize;
            }
        }

        double effectivePerNode = perNodeCapacityRps * targetUtilization;
        size_t desired = static_cast<size_t>(ceil(observedRps / effectivePerNode));
        desired = clamp(desired, minInstances, maxInstances);

        if (desired > activePoolSize) {
            size_t toAdd = desired - activePoolSize;
            for (size_t i = 0; i < toAdd; ++i) {
                addNodeLocked(nowSec, false);
            }
            lastScaleActionSec = nowSec;
            cout << "[t=" << nowSec << "s] Scale-OUT: added " << toAdd
                 << " warming node(s) (desired=" << desired << ")\n";
        } else if (desired < activePoolSize) {
            size_t toDrain = activePoolSize - desired;
            size_t drained = 0;
            for (auto& [_, node] : state->nodes) {
                if (drained >= toDrain) break;
                if (node->state == NodeState::READY) {
                    node->state = NodeState::DRAINING;
                    ++drained;
                    cout << "[t=" << nowSec << "s] Scale-IN: marking " << node->name << " DRAINING\n";
                }
            }
            if (drained > 0) {
                lastScaleActionSec = nowSec;
            }
        }
    }

    pair<shared_ptr<ComputeNode>, RequestLease> routeRequest() {
        shared_ptr<ComputeNode> chosen;
        {
            lock_guard<mutex> lk(state->mtx);
            vector<shared_ptr<ComputeNode>> readyNodes;
            for (const auto& [_, node] : state->nodes) {
                if (node->state == NodeState::READY) {
                    readyNodes.push_back(node);
                }
            }
            if (readyNodes.empty()) {
                return {nullptr, RequestLease{}};
            }
            chosen = readyNodes[state->rrCursor % readyNodes.size()];
            state->rrCursor++;
            chosen->activeRequests++;
        }

        weak_ptr<ClusterState> weakState = state;
        uint64_t nodeId = chosen->id;
        RequestLease lease([weakState, nodeId]() {
            auto st = weakState.lock();
            if (!st) return;
            lock_guard<mutex> lk(st->mtx);
            auto it = st->nodes.find(nodeId);
            if (it != st->nodes.end() && it->second->activeRequests > 0) {
                it->second->activeRequests--;
            }
        });

        return {chosen, move(lease)};
    }
};

int main() {
    AutoScalingCluster cluster(/*min=*/2, /*max=*/6, /*capRps=*/1000, /*targetUtil=*/0.70,
                               /*warmUp=*/5, /*cooldown=*/10);

    // Traffic spikes to 2,800 RPS -> ceil(2800 / 700) = 4 nodes needed
    cluster.evaluateAndScale(2800, 10);

    // Before warm-up finishes (t=12s), only initial 2 READY nodes take traffic
    auto [n1, lease1] = cluster.routeRequest();
    cout << "[t=12s] Routed active request to: " << n1->name << "\n";

    // After warm-up (t=16s), new nodes become READY
    cluster.tickLifecycle(16);

    // Traffic drops to 500 RPS at t=25s -> scale-in triggers DRAINING
    cluster.evaluateAndScale(500, 25);

    // Release active request and complete lifecycle drain
    lease1.release();
    cluster.tickLifecycle(26);
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread autoscaler_cluster.cpp -o autoscaler_cluster
./autoscaler_cluster
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Lifecycle Isolation (`WARMING_UP` vs. `READY` vs. `DRAINING`):** `routeRequest()` strictly selects `READY` nodes—never sending traffic to cold nodes still initializing or nodes draining prior to shutdown.
- **RAII `RequestLease` with `weak_ptr`:** Guarantees `activeRequests` decrements on every exit path without extending `ClusterState`'s lifetime if the cluster shuts down.
- **Interview Improvements to Discuss:** Add slow-start weight ramping after `WARMING_UP`, per-node max concurrency limits (load shedding), and EWMA smoothing over observed RPS to ignore transient 1-second spikes.
Topic 2: Availability, Reliability & Single Point of Failure (SPOF)
