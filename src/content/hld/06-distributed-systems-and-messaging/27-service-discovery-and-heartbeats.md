---
title: "Service Discovery & Heartbeats"
order: 1127
subsection: "HLD Concepts - Distributed Systems and Messaging"
tags: [hld, system-design, topic-27]
---

# Service Discovery & Heartbeats — Complete SDE2 Interview Guide

In dynamic cloud environments where containers scale up/down continuously and IPs change every few minutes, services cannot rely on hardcoded IP addresses or static DNS files. **Service Discovery** dynamically maps logical service names to healthy network endpoints, while **Heartbeats & Health Checks** detect dead or unhealthy instances.

You should be able to explain:
- **Client-Side Service Discovery** vs. **Server-Side Service Discovery**
- **Push (Heartbeat / TTL Lease)** vs. **Pull (Active Health Probes)** health detection and failure-detector tuning
- Service Registry architecture (Consul, etcd, Eureka, Kubernetes Endpoints/CoreDNS) and **stale cache / cascading failure** risks
- Follow-up questions an interviewer might ask

---

## 1. Client-Side vs. Server-Side Service Discovery

```text
Client-Side Discovery:
  [Client] --(1) Query Registry--> [Service Registry]
     |     <--(2) Healthy IPs -----+
     +-----(3) Load-balance directly to [Instance A / B]

Server-Side Discovery:
  [Client] ---> [Discovery / LB Layer] --(Queries Registry)--> [Service Registry]
                       |
                       +---> Routes to healthy [Instance A / B]
```

| Dimension | Client-Side Discovery | Server-Side Discovery |
| :--- | :--- | :--- |
| **Who Resolves & Balances** | Client library (e.g., gRPC resolver / Linkerd / Finagle) | Load balancer / L7 proxy / cloud service mesh |
| **Extra Network Hop** | 0 extra hops on data path (cached locally) | May add LB hop, though often already on request path |
| **Client Complexity** | Higher (requires discovery/LB SDK in every language) | Lower (clients simply call a virtual endpoint or DNS name) |

---

## 2. Heartbeats (TTL Leases) vs. Active Health Checks

1. **Heartbeat / Ephemeral Lease (Push):** Each service instance sends periodic heartbeats (e.g., every 3s) to the registry or renews a TTL lease (e.g., 10s). If heartbeats stop past the TTL, the registry expires the instance automatically.
2. **Active Health Probing (Pull):** The registry or load balancer periodically polls `GET /healthz` (liveness) and `GET /readyz` (readiness). Requires `K` consecutive successes to mark healthy and `M` consecutive failures to mark unhealthy—preventing flapping on single dropped packets.

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. What is the difference between a Liveness check and a Readiness check?**
- **Liveness (`/healthz`):** Is the process alive and not deadlocked? If liveness fails repeatedly, the orchestrator (e.g., Kubernetes) **restarts** the container.
- **Readiness (`/readyz`):** Is the instance *currently ready to accept traffic* (warmed up, DB pool connected, not draining)? If readiness fails, the load balancer **stops sending traffic** to it *without* killing the container (so it doesn't restart-loop during a temporary DB outage).

**Q2. What happens if a service instance is CPU-starved or experiencing a long GC pause while its health-check thread still responds `200 OK`?**
If `/healthz` runs on a separate lightweight thread while request-handling worker threads are 100% blocked or starved, a naive health check reports `200 OK` even though real traffic is timing out! Health/readiness checks should reflect actual request-pipeline health or queue depth.

**Q3. How do you prevent "flapping" (rapidly toggling a node between healthy and unhealthy) under packet loss?**
Use hysteresis thresholds—for example, require **3 consecutive failures** to mark `UNHEALTHY` and **2 consecutive successes** to mark `HEALTHY`, plus minimum dwell/cooldown windows.

**Q4. What happens if the Service Registry itself becomes temporarily unreachable?**
Clients/proxies should cache the last-known healthy endpoint list locally with a fallback grace period so existing healthy instances keep serving traffic rather than failing all requests when the registry hiccups.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Service Discovery** | Maps service name -> live healthy IP:port dynamically |
| **Heartbeat Lease vs. Probe** | Push TTL renewal vs. pull HTTP/TCP health checks with `M/K` thresholds |
| **Liveness vs. Readiness** | Restart deadlocked process vs. detach unready/draining instance from LB |
| **Local Registry Cache** | Keeps routing working if central registry experiences brief network blips |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 37 — Heartbeats & Failure Detection

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Leases & TTLs, Phi Accrual Failure Detector, Network Partitions / Flapping, Failover & Rebalancing

---

### [Topic 37] 1. Detailed Explanation

In distributed systems, you often cannot distinguish a **crashed node** from a **slow node** or a **dropped network packet** over an asynchronous network (**FLP impossibility**). A **heartbeat** is a periodic liveness signal (ping/lease renewal/status frame) sent by a node/worker to a coordinator, peer set, or registry to indicate health and activity.

#### Key Mechanics & Edge Cases
1. **Heartbeat Interval vs. Failure Timeout (`TTL`):**
   * Example: worker sends a heartbeat every `2s`; if no heartbeat arrives for `10s` (`5` missed intervals), the coordinator marks it `SUSPECT` / `DEAD`.
   * Too aggressive a timeout causes **false-positive failovers** during brief GC pauses or network blips; too loose a timeout inflates **failover/rebalancing downtime**.
2. **Leases (Time-Bounded Authority):** Instead of assuming a node is alive until proven dead, grant a **lease** valid for `T` seconds (`expires_at = now + T`). The holder must renew before `T` expires; if it pauses or loses network connectivity, the lease expires automatically without waiting for remote confirmation.
3. **Flapping / Hysteresis:** A borderline node oscillating between healthy and unhealthy every second can trigger thrashing/rebalances—use **damping / hysteresis** (e.g., require `k` consecutive successful heartbeats to mark healthy again).

---

### [Topic 37] 2. Example with Walkthrough

#### Scenario: Distributed Job Workers Holding Exclusive Partition/Task Leases
1. `Worker-2` acquires lease `task:shard_3` with `TTL = 15s` (`lease_version = 4`) and starts processing.
2. Every `5s`, `Worker-2` sends a heartbeat renewing `task:shard_3` for another `15s`.
3. At `t = 8s`, `Worker-2` hits a `20s` stop-the-world pause; its heartbeat stops.
4. At `t = 23s`, the lease expires; `Worker-7` acquires `task:shard_3` with `lease_version = 5`.
5. When `Worker-2` wakes up at `t = 28s` and tries to commit with stale `lease_version = 4`, the storage/state layer **rejects the stale write** (`4 < 5` fencing token).

---

### [Topic 37] Interview Patterns & When to Apply
* **Cluster Membership, Worker Liveness & Task Leases:** Whenever you have stateful workers, shard ownership, job queues, or leader election, state **heartbeat cadence**, **timeout/lease TTL**, **reassignment behavior**, and **fencing tokens** to handle slow/paused nodes safely.

---

### [Topic 37] Tradeoffs
| Tuning Choice | Benefit | Risk / Cost |
| :--- | :--- | :--- |
| **Short Timeout / Lease TTL** | Fast failure detection & quicker recovery | Higher false-positive failovers under transient jitter/GC pauses; more heartbeat traffic |
| **Long Timeout / Lease TTL** | Fewer false failovers; lower heartbeat overhead | Slower detection & longer window before work is reassigned |
| **Push Heartbeats (Agent -> Registry)** | Scales well with many nodes | Agent bugs or network drops can look like node death |
| **Active Health Probes (Registry -> Node)** | Verifies actual service responsiveness/port | Extra probe load on target nodes; probe can be blocked even if node is healthy |

---

### [Topic 37] Interview Follow-Ups & Q&A
1. **Q: Why is a *lease* often safer than a simple "ping until timeout" for exclusive resource ownership?**
   * **A:** Because if the coordinator becomes unreachable due to a network partition, a lease **automatically expires** after its TTL rather than letting a disconnected node assume it still holds exclusive authority.
2. **Q: What is the difference between a *liveness* check and a *readiness* check?**
   * **A:** **Liveness** asks *"Is the process alive and not deadlocked?"* (restarting a deadlocked container fixes it); **readiness** asks *"Can this instance serve traffic right now?"* (if warm-up/DB pool isn't ready, mark `NOT_READY` so traffic isn't routed to it without needlessly killing the container).

## Supplemental Guide 38 — Service Discovery (Client-Side vs. Server-Side, Registries & Health Checks)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Service Registry, DNS vs Load Balancer Routing, Heartbeats & Health Checks, Service Mesh

---

### [Topic 38] 1. Detailed Explanation

In dynamic cloud/container environments where service instances scale up/down, crash, and get assigned ephemeral IP addresses/ports, **service discovery** lets callers locate healthy network endpoints for a target service dynamically without hardcoding IPs.

#### Core Components & Modes
1. **Service Registry (e.g., `etcd`, `Consul`, `ZooKeeper`, or cloud control plane):** Tracks live `(service_name, instance_id, ip, port, metadata, health_status)` entries via periodic heartbeats/TTLs.
2. **Client-Side Discovery:**
   * Client queries the registry (or watches a local cache/push stream of endpoints) and applies a client load-balancing policy (`round-robin`, `least-connections`, `consistent-hash`) directly.
   * **Pros:** Avoids an extra central proxy hop; supports rich client load balancing. **Cons:** Puts discovery/LB library logic into every client language/runtime.
3. **Server-Side Discovery:**
   * Client sends requests to a **Load Balancer / Discovery Proxy / DNS name** (`orders.internal`), which queries the registry/endpoint pool and forwards the request to a healthy backend instance.
   * **Pros:** Hides discovery & LB details from clients. **Cons:** Adds a network hop and requires scaling/HA for the LB/proxy tier.

---

### [Topic 38] 2. Example with Walkthrough

#### Scenario: `Checkout Service` Calling `Inventory Service` Behind Autoscaling Pods
1. Three `Inventory` pods (`10.20.4.11:8080`, `10.20.4.12:8080`, `10.20.4.13:8080`) register themselves and send heartbeats every `5s`.
2. Traffic spikes; autoscaler spins up `Inventory` pod `10.20.4.14:8080`. Once its readiness probe passes, it registers as `HEALTHY`.
3. `Checkout Service` refreshes its endpoint list (or hits the internal LB) and immediately begins routing requests to `10.20.4.14:8080`.
4. If `10.20.4.12:8080` crashes, missed heartbeats/health checks mark it `UNHEALTHY` and evict it from active routing so requests aren't blackholed.

---

### [Topic 38] Interview Patterns & When to Apply
* **Microservice-to-Microservice Calls:** Whenever a system has multiple dynamically scaled services communicating over internal RPC/HTTP, mention **service discovery + health checks** (either via a cloud/K8s service/LB layer or client/sidecar registry).
* **Stale Endpoint Cache Resilience:** Ensure callers keep their **last-known-good** endpoint cache if the registry briefly hiccups, filtering out instances that fail active connection/health probes.

---

### [Topic 38] Tradeoffs
| Pattern | Advantage | Tradeoff / Cost |
| :--- | :--- | :--- |
| **Client-Side Discovery** | No extra LB hop; custom client routing (e.g., locality/consistent hash) | Requires consistent client SDK/config across languages |
| **Server-Side / LB Discovery** | Thin clients; uniform routing & TLS/observability at proxy/LB | Extra network hop; LB capacity & configuration must be managed |
| **DNS-Based Discovery** | Ubiquitous protocol support | DNS TTL caching on clients/OS/JVMs can delay updates or skew load |

---

### [Topic 38] Interview Follow-Ups & Q&A
1. **Q: Why can pure DNS-based service discovery cause uneven load distribution across backend instances?**
   * **A:** Clients, OS resolvers, and runtime DNS caches (like JVM DNS caching) can cache A/AAAA records for longer than short TTLs or reuse sticky connections to the first resolved IP—pairing DNS with an L4/L7 load balancer or registry push/watch stream solves this.
2. **Q: Why is the *Service Registry* itself deployed as a quorum cluster (e.g., `3` or `5` nodes)?**
   * **A:** If the registry were a single node, a registry outage would prevent new instances from registering and disrupt discovery updates across the cluster.

## Supplemental Guide 41 — Gossip Protocol (Epidemic Membership & State Dissemination)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Cluster Membership, Failure Detection, Anti-Entropy, Decentralized Peer-to-Peer Spread

---

### [Topic 41] 1. Detailed Explanation

A **gossip (epidemic) protocol** disseminates **cluster membership, liveness/health state, or routing metadata** across a large set of nodes in a **decentralized, peer-to-peer** manner: periodically (e.g., every `1s`), each node picks `k` (typically `1–3`) random peer nodes and exchanges state/heartbeats.

#### Why Gossip Scales Where Central Coordinators Struggle
* In a centralized coordinator (`master -> N` nodes), broadcasting updates or checking `10,000` nodes creates a **central bottleneck/SPOF** as cluster size grows.
* In gossip, each node does **$O(1)$ outbound work per tick**, and information spreads **logarithmically ($O(\log N)$ rounds)** across the cluster—similar to how a rumor spreads through a crowd.

#### Core Variants
* **Push Gossip:** Node pushes newly learned state updates to random peers.
* **Pull Gossip:** Node asks random peers for state newer than what it currently holds.
* **Push-Pull Gossip:** Exchanges state bidirectionally in each round for faster convergence and anti-entropy reconciliation.

---

### [Topic 41] 2. Example with Walkthrough

#### Scenario: Detecting a Dead Node & Propagating Membership Across `16` Nodes
1. `Node-1` stops responding (`crash`).
2. `Node-4` gossips with `Node-1`, sees missed heartbeats/suspicion counter cross threshold, and marks `Node-1` as `SUSPECT`/`DEAD` with an updated version/incarnation number.
3. In Round 1, `Node-4` shares `Node-1 = DEAD` with `2` random peers (`Node-9`, `Node-12`).
4. In Round 2, those informed nodes share it with `2` more peers each (`~4–6` nodes total), reaching all `15` remaining live nodes within $\approx \log_2(16) \approx 4$ rounds without any central master.

---

### [Topic 41] Interview Patterns & When to Apply
* **Large Ring / Peer-to-Peer / Distributed Storage Clusters (Cassandra, Dynamo-style systems, Consul/Serf):** Mention **gossip** for **decentralized cluster membership and failure detection** across dozens or hundreds of storage/compute nodes where avoiding a single central membership bottleneck is desirable.

---

### [Topic 41] Tradeoffs
| Gossip Benefit | Gossip Tradeoff / Limitation |
| :--- | :--- |
| Decentralized—no single coordinator bottleneck | **Eventually consistent**—temporary disagreement on node liveness during propagation |
| Scales cleanly to large clusters ($O(\log N)$ convergence) | Background control-plane network & CPU overhead grows with cluster/state size |
| Resilient to individual peer drops | Can take several gossip intervals to detect or clear transient states |

---

### [Topic 41] Interview Follow-Ups & Q&A
1. **Q: Why do gossip membership protocols often use an *incarnation number* alongside `ALIVE` / `SUSPECT` / `DEAD` states?**
   * **A:** If `Node-A` is falsely suspected as `DEAD` during a brief network blip, `Node-A` can refute the rumor by broadcasting an `ALIVE` message with a **higher incarnation number**, overriding stale `SUSPECT` gossip so healthy nodes don't get evicted unnecessarily.
2. **Q: When is gossip a *poor* fit compared to a consensus store (`etcd`/`Raft`)?**
   * **A:** When you need **strict linearizable configuration/lock/leader state** with immediate majority agreement rather than eventual epidemic propagation of membership/health hints.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Service Registry with TTL Heartbeats, Hysteresis Health Checks & Load Balancer — SDE2 LLD Implementation

We'll implement a thread-safe **Service Registry & Health-Aware Endpoint Selector** in C++17 demonstrating:
1. **Service Instance Registration & TTL Heartbeat Expiration** (`registerInstance`, `heartbeat`, `evictExpired(nowMs)`)
2. **Hysteresis Health Probing** (`unhealthyThreshold` consecutive failures to mark `UNHEALTHY`, `healthyThreshold` consecutive successes to restore `HEALTHY`)
3. **Round-Robin Routing** strictly across `HEALTHY` instances with valid non-expired leases

---

## 1. Design

```text
ServiceRegistry (mutex)
 ├── services: serviceName -> map<instanceId, ServiceInstance>
 │     └── {host, port, ttlMs, lastHeartbeatMs, healthStatus, consecFail, consecOk}
 ├── recordHeartbeat(serviceName, instanceId, nowMs)
 ├── recordProbeResult(serviceName, instanceId, passed)
 └── selectEndpoint(serviceName, nowMs) -> picks next healthy live instance
```

---

## 2. Complete C++17 Code (`service_registry.cpp`)

```cpp
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class HealthStatus { HEALTHY, UNHEALTHY };

struct ServiceInstance {
    string instanceId;
    string host;
    int port;
    long long ttlMs;
    long long lastHeartbeatMs;
    HealthStatus status = HealthStatus::HEALTHY;
    int consecutiveFailures = 0;
    int consecutiveSuccesses = 0;
};

class ServiceRegistry {
private:
    mutable mutex mtx;
    unordered_map<string, unordered_map<string, ServiceInstance>> registry;
    unordered_map<string, size_t> rrIndexByService;
    int unhealthyAfterFailures;
    int healthyAfterSuccesses;

public:
    ServiceRegistry(int failThresh = 3, int okThresh = 2)
        : unhealthyAfterFailures(failThresh), healthyAfterSuccesses(okThresh) {}

    void registerOrHeartbeat(const string& serviceName, const string& instanceId,
                             const string& host, int port, long long ttlMs, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto& svcMap = registry[serviceName];
        auto it = svcMap.find(instanceId);
        if (it == svcMap.end()) {
            svcMap[instanceId] = ServiceInstance{
                instanceId, host, port, ttlMs, nowMs, HealthStatus::HEALTHY, 0, 0
            };
        } else {
            it->second.host = host;
            it->second.port = port;
            it->second.ttlMs = ttlMs;
            it->second.lastHeartbeatMs = nowMs;
        }
    }

    void recordProbe(const string& serviceName, const string& instanceId, bool probePassed) {
        lock_guard<mutex> lk(mtx);
        auto sIt = registry.find(serviceName);
        if (sIt == registry.end()) return;
        auto iIt = sIt->second.find(instanceId);
        if (iIt == sIt->second.end()) return;

        ServiceInstance& inst = iIt->second;
        if (probePassed) {
            inst.consecutiveFailures = 0;
            inst.consecutiveSuccesses++;
            if (inst.status == HealthStatus::UNHEALTHY &&
                inst.consecutiveSuccesses >= healthyAfterSuccesses) {
                inst.status = HealthStatus::HEALTHY;
                cout << "[HEALTH RESTORED] " << serviceName << "/" << instanceId << "\n";
            }
        } else {
            inst.consecutiveSuccesses = 0;
            inst.consecutiveFailures++;
            if (inst.status == HealthStatus::HEALTHY &&
                inst.consecutiveFailures >= unhealthyAfterFailures) {
                inst.status = HealthStatus::UNHEALTHY;
                cout << "[HEALTH TRIPPED -> UNHEALTHY] " << serviceName << "/" << instanceId << "\n";
            }
        }
    }

    size_t evictExpiredLeases(long long nowMs) {
        lock_guard<mutex> lk(mtx);
        size_t evicted = 0;
        for (auto& [svcName, instMap] : registry) {
            for (auto it = instMap.begin(); it != instMap.end();) {
                if ((nowMs - it->second.lastHeartbeatMs) > it->second.ttlMs) {
                    cout << "[LEASE EXPIRED] Evicting " << svcName << "/" << it->first << "\n";
                    it = instMap.erase(it);
                    ++evicted;
                } else {
                    ++it;
                }
            }
        }
        return evicted;
    }

    optional<pair<string, int>> resolveEndpoint(const string& serviceName, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto sIt = registry.find(serviceName);
        if (sIt == registry.end()) return nullopt;

        vector<pair<string, int>> healthyLive;
        for (const auto& [_, inst] : sIt->second) {
            bool live = (nowMs - inst.lastHeartbeatMs) <= inst.ttlMs;
            if (live && inst.status == HealthStatus::HEALTHY) {
                healthyLive.emplace_back(inst.host, inst.port);
            }
        }

        if (healthyLive.empty()) return nullopt;
        size_t& idx = rrIndexByService[serviceName];
        auto chosen = healthyLive[idx % healthyLive.size()];
        idx++;
        return chosen;
    }
};

int main() {
    ServiceRegistry reg(/*failThresh=*/2, /*okThresh=*/2);

    reg.registerOrHeartbeat("order-svc", "ord-1", "10.0.1.10", 8080, /*ttlMs=*/5000, 1000);
    reg.registerOrHeartbeat("order-svc", "ord-2", "10.0.1.11", 8080, /*ttlMs=*/5000, 1000);

    // 2 failed health probes mark ord-1 UNHEALTHY -> only ord-2 receives traffic
    reg.recordProbe("order-svc", "ord-1", false);
    reg.recordProbe("order-svc", "ord-1", false);

    auto ep1 = reg.resolveEndpoint("order-svc", 2000);
    cout << "Resolved at t=2000ms: " << ep1->first << ":" << ep1->second << "\n";

    // ord-2 stops heartbeating past TTL=5000ms -> evicted at t=7000ms
    reg.evictExpiredLeases(7000);
    auto ep2 = reg.resolveEndpoint("order-svc", 7000);
    cout << "Resolved at t=7000ms: " << (ep2.has_value() ? ep2->first : "NONE_AVAILABLE") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread service_registry.cpp -o service_registry
./service_registry
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Hysteresis Health Counters:** Requiring 2 consecutive probe failures before marking `UNHEALTHY` prevents a single transient network blip from dropping an instance mid-request.
- **Combined Lease TTL + Health Status:** An instance must *both* have an unexpired heartbeat lease *and* be `HEALTHY` to be selected by `resolveEndpoint()`.
Topic 28: Message Queues vs. Event Streaming (RabbitMQ / SQS vs. Kafka)
