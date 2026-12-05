---
title: "Microservices vs. Monolith & Serverless"
order: 1133
subsection: "HLD Concepts - Observability, Security, and Architecture"
tags: [hld, system-design, topic-33]
---

# Microservices vs. Monolith & Serverless — Complete SDE2 Interview Guide

A common trap in system design interviews is treating **Microservices** as the default answer for every problem. At SDE2 level, you must compare **Modular Monolith**, **Microservices**, and **Serverless (FaaS)** across team topology, operational complexity, latency, cold starts, and data boundaries.

You should be able to explain:
- **Modular Monolith** vs. **Microservices** vs. **Serverless (AWS Lambda / Cloud Run)**
- Conway's Law and why premature microservices create a **"distributed monolith"** (shared DB, chatty sync chains, network failures)
- Serverless **cold starts**, execution time/memory limits, statelessness, and event-driven sweet spots
- Follow-up questions an interviewer might ask

---

## 1. Architecture Paradigms Compared

| Dimension | Modular Monolith | Microservices | Serverless (FaaS) |
| :--- | :--- | :--- | :--- |
| **Deployment Unit** | Single deployable artifact; strictly isolated internal modules | Independently deployable services per bounded context | Event-triggered functions/containers scaling to/from zero |
| **Network Overhead** | In-process function calls (nanoseconds, no network failure) | Network RPC/HTTP across services (ms latency + partial failure) | Event/API trigger overhead + **cold start** on idle functions |
| **Operational Burden** | Low (1 build/deploy pipeline, simpler local debugging & TXs) | High (CI/CD per service, service mesh, tracing, distributed state) | Low infra ops, but stateless limits, timeout caps & vendor/observability nuances |
| **Best Fit** | Early-to-mid stage products, small/medium teams, tight domain coupling | Large orgs with independent teams, distinct scaling/SLA needs per domain | Spiky/event-driven workloads, webhooks, async image/ETL jobs, glue APIs |

---

## 2. SDE2 Interview Follow-Up Questions & Answers

**Q1. What is a "Distributed Monolith," and how do microservices teams accidentally build one?**
When teams split a codebase into 20 microservices over the network, **but** all 20 services read/write the **same shared relational database**, deploy in lockstep, or make synchronous 8-hop RPC chains for every request—getting *all* the network latency and failure modes of distributed systems with *none* of the independent deployment/data isolation benefits. Enforce **Database-per-Service** and clear domain ownership.

**Q2. What causes a Serverless "Cold Start," and how do you mitigate it?**
When a function hasn't handled a request recently, the platform provisions a fresh execution environment—downloading code/container image, initializing runtime (JVM/Python/Node/C++), and running top-level initialization code—adding tens of milliseconds to several seconds on the first request. Mitigate using **provisioned concurrency** for latency-sensitive paths, keeping initialization lean, or using compiled/lightweight runtimes.

**Q3. Why is starting with a well-structured Modular Monolith often praised at SDE2/Staff level?**
Well-defined module boundaries with clean internal interfaces allow you to defer network boundaries until real scaling, team-ownership, or fault-isolation needs justify extracting a service—avoiding premature operational complexity while keeping future extraction straightforward.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Modular Monolith** | Clean internal domain modules in one deployable; fast calls, low ops overhead |
| **Microservices** | Independent deployable services + isolated data stores for large teams/scale |
| **Distributed Monolith** | Microservices coupled via shared DB or synchronous chains—worst of both worlds |
| **Serverless Cold Start** | Startup latency when invoking an idle function; mitigated via provisioned capacity |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 45 — Client-Server Architecture

* **Category:** Architectural Patterns
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Request/Response Model, Thin vs Fat Clients, Stateless vs Stateful Servers, Connection Pooling & Load Balancing

---

### [Topic 45] 1. Detailed Explanation

In **Client-Server Architecture**, software responsibilities are split between **Clients** (consumers that initiate requests—browsers, mobile apps, CLI tools, or upstream services) and **Servers** (providers that listen for requests, execute business/data logic, manage shared state, and return responses).

#### Core Mechanics & Design Choices
1. **Asynchronous Request/Response Over Network Protocols:** Clients don't need to know how servers store or compute data; they interact through well-defined interfaces (`HTTP/HTTPS`, `REST`, `GraphQL`, `gRPC`, `WebSocket`).
2. **Thin Client vs. Fat/Rich Client:**
   * **Thin Client:** Minimal client logic (rendering UI, capturing input); server handles business rules, validation, state, and heavy computation. Easier to enforce rules centrally and ship updates without client app releases.
   * **Rich/Thick Client:** Client performs substantial local logic, caching, offline queueing, or rendering (e.g., mobile apps, desktop editors). Reduces server load and improves perceived responsiveness, but requires careful version compatibility and client-side validation/security boundaries.
3. **Scaling Client-Server:** Because a single server hits CPU, memory, connection, and disk limits, production client-server systems place a **load balancer** in front of **stateless server replicas** and externalize persistent state to **databases/caches/object stores**.

---

### [Topic 45] 2. Example with Walkthrough

#### Scenario: Mobile Banking / Wallet App (`Client`) Talking to Core Ledger API (`Server`)
1. User taps **"Transfer ₹500"** on the mobile client.
2. Client validates basic input format (non-empty recipient, positive amount) and sends `POST /v1/transfers` with `Authorization: Bearer <jwt>` and `Idempotency-Key: tx_882` over `HTTPS` to the API load balancer.
3. Server authenticates token, checks idempotency key, executes an ACID balance transfer in the database, and returns `200 OK` with `{ "transfer_id": "tr_409", "status": "COMPLETED" }`.
4. Client updates UI state and shows confirmation.

---

### [Topic 45] Interview Patterns & When to Apply
* **Default Baseline Topology:** Most web, mobile, and API-driven systems start with a **client-server** foundation (clients $\to$ edge/API/load balancer $\to$ application servers $\to$ data stores) before layering microservices, event buses, or edge caches where specific bottlenecks warrant them.

---

### [Topic 45] Tradeoffs
| Aspect | Client-Server Model | Peer-to-Peer (P2P) / Direct Topology |
| :--- | :--- | :--- |
| **Control, Auth & Data Integrity** | Centralized enforcement, auditing, and access control on servers | Harder to enforce uniform trust/auth when peers are untrusted |
| **Scalability & Bottlenecks** | Server/database tier can become a bottleneck or SPOF without scaling/HA | Distributes bandwidth/storage across peers, but adds peer churn & NAT/discovery complexity |
| **Operational Simplicity** | Straightforward debugging, monitoring, and schema/policy rollouts | Higher protocol & network-topology complexity |

---

### [Topic 45] Interview Follow-Ups & Q&A
1. **Q: Why must *authorization and business-rule validation* (such as checking account balance or item price) always happen on the server even if the client already validates inputs?**
   * **A:** Clients run in untrusted environments—attackers or modified clients can bypass UI/client checks and send arbitrary crafted API requests directly to the server.
2. **Q: What happens when `100,000` clients open persistent connections or send bursty traffic to a small set of servers?**
   * **A:** Without load balancing, connection limits (`ephemeral ports`, file descriptors, DB pool exhaustion) and CPU saturation degrade latency or drop connections—mitigated via horizontal server replicas, connection pooling, rate limiting, and async queues for slow work.

## Supplemental Guide 46 — Microservices Architecture

* **Category:** Architectural Patterns
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Bounded Contexts, Service Decomposition, Database-per-Service, Distributed Transactions (Saga / Outbox), Observability

---

### [Topic 46] 1. Detailed Explanation

**Microservices Architecture** structures an application as a collection of **small, loosely coupled, independently deployable services**, each aligned around a specific **business capability / bounded context** (e.g., `User Service`, `Catalog Service`, `Order Service`, `Payment Service`, `Notification Service`) and owning its own data.

#### Core Principles & Operational Realities
1. **Independent Deployment & Scaling:** A high-traffic `Feed` or `Search` service can scale to `50` instances independently of a lower-traffic `Billing/Invoice` service, and teams can deploy changes without coordinating a giant monolithic release.
2. **Database-per-Service (Data Encapsulation):** Services do **not** read or write another service's private database tables directly; they communicate via well-defined APIs (`REST`/`gRPC`) or asynchronous events (`Kafka`/Pub-Sub). Direct shared DB access creates tight schema coupling and hidden runtime dependencies.
3. **Distributed Failure & Consistency:** Replacing in-process function calls with network calls introduces **partial failures, network latency, retries, timeouts, and eventual consistency**—requiring **Sagas** (choreography or orchestration) instead of distributed 2PC across services whenever multi-service workflows span separate databases.

---

### [Topic 46] 2. Example with Walkthrough

#### Scenario: Order Placement Across `Order`, `Inventory` & `Payment` Microservices (Saga Pattern)
1. Client calls `POST /v1/orders` (`Idempotency-Key: k_1`). `Order Service` creates order `ord_55` in state `PENDING` and publishes `OrderCreated` (via transactional outbox).
2. `Inventory Service` consumes `OrderCreated`, reserves stock atomically in its own DB, and emits `StockReserved` (or `StockReservationFailed`).
3. `Payment Service` consumes `StockReserved`, charges payment, and emits `PaymentSucceeded` $\to$ `Order Service` marks `ord_55` as `CONFIRMED`.
4. **Compensating Rollback:** If `PaymentService` fails *after* `InventoryService` reserved stock, it emits `PaymentFailed` $\to$ `Inventory Service` runs a **compensating action** releasing the reserved stock, and `Order Service` marks `ord_55` as `CANCELLED`.

---

### [Topic 46] Interview Patterns & When to Apply
* **Start with Domain Boundaries, Not Microservice Sprawl:** In interviews, group responsibilities into **cohesive domain services** rather than splitting into dozens of tiny CRUD wrappers—and explicitly address **inter-service communication (sync RPC vs async events)**, **data ownership**, and **failure isolation (timeouts, circuit breakers, idempotency)**.

---

### [Topic 46] Tradeoffs
| Dimension | Microservices | Modular Monolith |
| :--- | :--- | :--- |
| **Independent Scaling & Deploys** | High—scale & deploy individual services independently | Lower—entire monolith scales/deploys together (though modules can be clean) |
| **Network Latency & Debugging** | Cross-network calls add latency; needs distributed tracing & correlation IDs | In-process calls are fast & stack traces are unified |
| **Data Consistency & Joins** | Cross-service joins/transactions require API composition, events, or Sagas | Single DB supports direct relational `JOIN`s and local ACID transactions |
| **Operational Overhead** | Higher—service discovery, CI/CD per service, network security, observability | Lower initial infra & operational complexity |

---

### [Topic 46] Interview Follow-Ups & Q&A
1. **Q: Why is sharing *one relational database* across 10 microservices an anti-pattern?**
   * **A:** Two services touching the same tables couple their schemas (breaking one service when another alters/migrates a column or index), can contend on the same DB locks/IOPS, and bypass service business rules/authorization.
2. **Q: When should you choose *Saga Choreography* vs. *Saga Orchestration* for a multi-step workflow?**
   * **A:** **Choreography** (services react to published domain events) works well for simple `2–3` step chains with low coupling, whereas **Orchestration** (a workflow coordinator drives steps and compensations explicitly) is easier to reason about and monitor when workflows have many steps, branching conditions, or complex compensation logic.

## Supplemental Guide 47 — Serverless Architecture (FaaS & Serverless Containers)

* **Category:** Architectural Patterns
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Function-as-a-Service (FaaS), Cold Starts, Event Triggers, Stateless Execution, Scale-to-Zero

---

### [Topic 47] 1. Detailed Explanation

**Serverless Architecture** abstracts away server provisioning, OS patching, cluster capacity planning, and manual autoscaling: developers deploy **event-driven functions (FaaS, e.g., AWS Lambda)** or **scale-to-zero serverless containers**, and the cloud platform automatically scales execution instances up (including to **zero** when idle) and bills based on actual requests/compute duration.

#### Key Characteristics & Constraints
1. **Event-Driven & Ephemeral:** Functions are invoked by triggers (HTTP API gateway, object-storage upload events, message queues, cron schedules, webhooks) and can be frozen, recycled, or terminated between invocations.
2. **Strictly Stateless Compute:** Local disk or in-memory state inside a function invocation is **ephemeral and unreliable** across invocations—persist state in external databases, object stores, or caches.
3. **Cold Starts:** When no warm execution environment is ready for an incoming invocation, the platform initializes a new runtime/container/code bundle (**cold start**), adding tens to hundreds of milliseconds (or seconds for heavy runtimes/VPC attachments).
4. **Execution Limits & Connection Pooling:** Functions typically have bounded execution timeouts, memory ceilings, and short lifespans—opening a fresh database TCP/TLS connection on every spike can exhaust relational DB connection limits unless pooled/proxied (e.g., RDS Proxy, HTTP/queue-backed stores).

---

### [Topic 47] 2. Example with Walkthrough

#### Scenario: Asynchronous Thumbnail & Metadata Pipeline on Image Upload
1. User uploads `photo_91.jpg` to object storage (`S3`) via a presigned URL.
2. Storage emits an `ObjectCreated` event that triggers a **Thumbnail Function**.
3. Function downloads `photo_91.jpg` into `/tmp` (ephemeral scratch space), generates `200x200` and `800x800` WebP variants, uploads them back to object storage, writes metadata to the database, and exits.
4. During off-peak hours with zero uploads, active function instances scale to `0`—costing `$0` in idle compute.

---

### [Topic 47] Interview Patterns & When to Apply
* **Great Fit:** Spiky, intermittent, or event-driven workloads (image/video/file processing, webhooks, scheduled jobs, glue ETL, lightweight APIs with variable traffic).
* **Poor Fit:** Sustained high-QPS low-latency services sensitive to cold starts, long-running stateful connections/streams, or heavy local-memory/GPU workloads.

---

### [Topic 47] Tradeoffs
| Aspect | Serverless (FaaS) | Always-On Containers / VMs |
| :--- | :--- | :--- |
| **Idle & Spiky Cost** | Pay-per-use; scales to zero during idle periods | Pay for provisioned baseline capacity even when idle |
| **Latency Consistency** | **Cold starts** can cause tail-latency spikes on burst/idle transitions | Predictable warm instances (no cold start on steady traffic) |
| **State & Connections** | Stateless; watch DB connection limits & execution time caps | Supports long-lived connections, local caches, & custom runtimes |

---

### [Topic 47] Interview Follow-Ups & Q&A
1. **Q: How do you reduce *cold starts* in serverless functions?**
   * **A:** Keep deployment packages small, choose fast-starting runtimes (or compiled/lightweight runtimes), avoid heavy initialization outside/inside startup where unnecessary, keep functions warm with provisioned concurrency for latency-critical paths, and avoid unnecessary VPC attachment overhead where supported.
2. **Q: Why do serverless functions often cause *database connection exhaustion* during sudden traffic spikes?**
   * **A:** If `1,000` concurrent function instances each open `1` database connection at once, a traditional RDBMS with a connection limit of `200–500` can hit connection errors or thrash—mitigated using a **connection pooler/proxy**, **queue buffering**, or **HTTP/connectionless data stores**.

## Supplemental Guide 48 — Event-Driven Architecture (EDA)

* **Category:** Architectural Patterns
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Domain Events, Event Bus / Broker, Event Sourcing vs State Snapshot, CQRS, Idempotency & Ordering

---

### [Topic 48] 1. Detailed Explanation

In **Event-Driven Architecture (EDA)**, components communicate primarily by **producing and consuming immutable events**—records of **facts that have already occurred** in the system (e.g., `PaymentCaptured`, `RideAccepted`, `InventoryLow`)—rather than coupling every caller to synchronous point-to-point commands.

#### Core Building Blocks & Patterns
1. **Event Producers, Event Broker/Bus & Event Consumers:** Producers emit facts; the event backbone (Kafka, SNS/SQS, EventBridge) routes/persists them; consumers react asynchronously to update read models, trigger workflows, or run analytics.
2. **CQRS (Command Query Responsibility Segregation):** Separates **write models** (optimized for validating commands and enforcing invariants) from **read models** (denormalized views/indexes/caches tailored to fast queries), often synchronized via events/CDC.
3. **Event Sourcing (Optional Extension):** Instead of storing only the current row state (`balance = $450`), appends every state-changing event (`AccountOpened(+$1000)`, `TransferSent(-$550)`) to an immutable event log; current state is a projection/snapshot of events, giving a full audit trail and time-travel replay at the cost of projection/schema-evolution complexity.

---

### [Topic 48] 2. Example with Walkthrough

#### Scenario: Ride-Hailing Trip Lifecycle Events
1. Rider requests ride $\to$ `TripRequested` event emitted.
2. **Dispatch/Matching Consumer** finds nearby drivers and emits `DriverAssigned`.
3. **Notification Consumer** pushes alert to rider & driver; **Billing/Telemetry Consumer** starts trip meter/tracking stream.
4. Adding a new **Safety/Insurance Audit Consumer** later requires **zero changes** to `TripRequested` or `DriverAssigned` producers—it simply subscribes to the event stream.

---

### [Topic 48] Interview Patterns & When to Apply
* **Decoupling Side Effects, Spike Buffering & Multiple Downstream Reactions:** Use **EDA** when an action triggers multiple independent downstream effects, experiences bursty traffic, or doesn't need to complete synchronously inside the user's critical request path.
* **Always Address Eventual Consistency & Duplicates:** State clearly how UI/clients handle eventual consistency (optimistic UI, status polling/WebSocket updates) and how consumers stay **idempotent** under at-least-once delivery.

---

### [Topic 48] Tradeoffs
| Aspect | Event-Driven Architecture | Synchronous Request-Response |
| :--- | :--- | :--- |
| **Coupling & Extensibility** | Loose coupling; easy to add new event consumers | Tighter caller-callee coupling; adding work often expands call chain |
| **Consistency Model** | Typically **eventually consistent** across consumers | Easier immediate read-after-write feedback on the same call path |
| **Debugging & Ordering** | Harder end-to-end flow tracking & out-of-order/retry edge cases | Direct call stack & immediate error response to caller |

---

### [Topic 48] Interview Follow-Ups & Q&A
1. **Q: How do you handle *out-of-order* events in an event-driven system (e.g., `OrderShipped` arrives before `OrderPaid`)?**
   * **A:** Partition events by entity key (`order_id`) so events for the same order stay ordered in a partition, include a monotonically increasing **version/sequence number or timestamp**, and make consumers **version-aware / out-of-order safe** (e.g., buffering or ignoring stale versions while advancing valid state transitions).
2. **Q: When is *Event Sourcing* worth its complexity, and when is plain state + outbox/CDC better?**
   * **A:** Event sourcing shines in financial ledgers, audit-heavy domains, or systems needing exact historical replay/state reconstruction; for most CRUD/application entities, storing current state + transactional outbox/CDC gives reliable downstream events with much simpler querying and schema evolution.

## Supplemental Guide 49 — Peer-to-Peer (P2P) Architecture

* **Category:** Architectural Patterns
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Decentralized Nodes, Distributed Hash Table (DHT), BitTorrent / Chunk Distribution, NAT Traversal & Peer Churn

---

### [Topic 49] 1. Detailed Explanation

In **Peer-to-Peer (P2P) Architecture**, participating nodes (**peers**) act as **both clients and servers** simultaneously—sharing compute, bandwidth, storage, or content directly with one another rather than funneling all traffic through a single central server cluster.

#### Core Mechanisms & Challenges
1. **Resource & Bandwidth Offloading:** Instead of one origin server paying bandwidth to upload a `2 GB` file or software update to `1,000,000` clients, peers that already downloaded chunks upload those chunks to other peers—scaling capacity *with* demand.
2. **Peer Discovery & Routing:** Peers find one another via trackers, bootstrap nodes, gossip protocols, or a **Distributed Hash Table (DHT)** (`Kademlia`, `Chord`), which routes `key -> peer/value` lookups across dynamic nodes in $O(\log N)$ hops.
3. **Churn, Untrusted Peers & NAT Traversal:** Peers join and leave unpredictably (**peer churn**), may sit behind home NATs/firewalls (requiring STUN/TURN/hole-punching), or may be slow/malicious—requiring chunk integrity verification (hashes/Merkle trees), piece selection (rarest-first), and incentives/reputation.

---

### [Topic 49] 2. Example with Walkthrough

#### Scenario: Large File / Game-Patch Distribution via P2P Chunks
1. A `10 GB` game update is split into `4 MB` chunks, with a cryptographic hash per chunk and a manifest/tracker.
2. Initial seeders hold complete chunks; downloading peers fetch **missing chunks in parallel from multiple peers** (prioritizing rare chunks to keep swarm availability healthy).
3. Each peer verifies a downloaded chunk's hash before accepting it and immediately begins serving verified chunks to other peers—dramatically reducing origin egress bandwidth.

---

### [Topic 49] Interview Patterns & When to Apply
* **Massive Content/Artifact Fan-Out, Decentralized Networks & WebRTC Media/Data:** Mention **P2P** (or **hybrid P2P** with a lightweight central tracker/signaling/auth server) when distributing large files/updates to huge concurrent audiences or establishing low-latency peer media/data channels.

---

### [Topic 49] Tradeoffs
| P2P Advantage | P2P Challenge / Limitation |
| :--- | :--- |
| Offloads origin bandwidth & scales capacity as peers join | High **peer churn**—nodes go offline mid-transfer, requiring redundancy & retries |
| No single central content bottleneck | Harder centralized access control, moderation, & consistent state guarantees |
| Resilient decentralized topology | NAT traversal, uneven peer upload bandwidth, & poisoning/integrity risks need mitigation |

---

### [Topic 49] Interview Follow-Ups & Q&A
1. **Q: Why do many real-world P2P systems use a *hybrid* design (centralized metadata/auth/tracker + decentralized P2P data transfer)?**
   * **A:** Centralizing authentication, permissions, catalog/metadata lookup, and initial peer discovery makes trust and search clean and fast, while offloading heavy byte/media transfer across peers saves massive bandwidth.
2. **Q: How does a peer ensure a malicious or corrupted peer doesn't poison a downloaded file?**
   * **A:** Split data into verifiable chunks/blocks and check each chunk against trusted hashes or a **Merkle root/tree**—if a chunk's hash fails verification, discard it immediately, ban/deprioritize the bad peer, and fetch the chunk from another peer.

## Supplemental Guide 55 — Stateful vs. Stateless Design

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Session / In-Memory State, Externalizing State, Sticky Sessions, Rebalancing & Failover

---

### [Topic 55] 1. Detailed Explanation

* **Stateless Component:** Does **not** retain client-specific session state or durable business state in local memory/disk between requests; every request carries (or looks up from an external store) what is needed to process it. Any replica can serve any request.
* **Stateful Component:** Maintains **local in-memory, local-disk, or connection-bound state** across requests/time (e.g., database leaders/shards, stateful stream operators, open WebSocket connection tables, or local caches).

---

### [Topic 55] 2. Example with Walkthrough

#### Scenario: Shopping Cart & User Authentication Across `10` API Servers
* **Bad (Stateful App Memory):** Storing user shopping carts inside a local `unordered_map` on `App-Server-2` requires sticky sessions (`session affinity`)—if `App-Server-2` crashes or scales down, active carts on that server are lost and remaining servers get uneven load.
* **Good (Stateless API + Externalized State):** Keep API servers **stateless** and store carts/sessions in **Redis / database**; any of the `10` API servers can serve any user request, autoscale freely, and be replaced with zero cart loss.

---

### [Topic 55] Interview Patterns & When to Apply
* **Default to Stateless Application Tiers:** Make web/API/compute layers **stateless** whenever possible, and push persistent or shared state into **databases, caches, object stores, or partitioned logs**. Where state *must* live on nodes (DB shards, Kafka brokers, WebSocket gateways), explicitly describe **partitioning, replication, failover, and rebalancing**.

---

### [Topic 55] Tradeoffs
| Dimension | Stateless Compute | Stateful Compute |
| :--- | :--- | :--- |
| **Autoscaling & Rolling Deploys** | Fast, clean add/remove/replace of instances | Slower; requires data migration, WAL/log catch-up, or connection draining |
| **Request Routing** | Any healthy instance via simple round-robin / least-connections | Requires deterministic routing (shard/key/connection mapping) |
| **Latency & Locality** | Extra network hop to external DB/cache for state | Can achieve ultra-low latency from local RAM/NVMe/open socket |

---

### [Topic 55] Interview Follow-Ups & Q&A
1. **Q: Can a system with a database and Redis still be described as having a *stateless application tier*?**
   * **A:** Yes—the **application servers** themselves are stateless (no per-client/session state pinned in local app memory across requests), while durable and shared state lives in dedicated stateful storage tiers (DB, Redis, object store).

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Module Boundary Adapter & Serverless Warm-Pool Invoker — SDE2 LLD Implementation

We'll implement a clean **Domain Module Boundary & Warm/Cold Serverless Invoker** in C++17 demonstrating:
1. **Strict Module Interface Boundary (`IInventoryModule`)** decoupling callers from internal data structures so a module can run in-process (Monolith) or behind an RPC adapter (Microservice) behind the same interface
2. **Serverless Warm Instance Pool with Cold-Start Simulation & Idle Eviction** (`invoke(payload, nowMs)`)

---

## 1. Design

```text
Caller -> IInventoryModule (interface)
            |-- InProcessInventoryModule (monolith: direct memory call, ~0ms)
            +-- RemoteRpcInventoryAdapter (microservice: serializes + RPC call, +latency)

ServerlessFunctionPool
 ├── Warm/Idle instances (reused if idleTime <= idleEvictionMs)
 └── Cold start triggered when no warm instance available (adds coldStartLatencyMs)
```

---

## 2. Complete C++17 Code (`module_boundary_serverless_pool.cpp`)

```cpp
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. Clean Module Interface (Supports Monolith & RPC Swap)
// ============================================================

class IInventoryModule {
public:
    virtual ~IInventoryModule() = default;
    virtual bool reserveStock(const string& sku, int qty) = 0;
    virtual int availableStock(const string& sku) const = 0;
};

class InProcessInventoryModule : public IInventoryModule {
private:
    unordered_map<string, int> stock;

public:
    explicit InProcessInventoryModule(unordered_map<string, int> initial)
        : stock(move(initial)) {}

    bool reserveStock(const string& sku, int qty) override {
        auto it = stock.find(sku);
        if (it == stock.end() || it->second < qty) return false;
        it->second -= qty;
        return true;
    }

    int availableStock(const string& sku) const override {
        auto it = stock.find(sku);
        return (it == stock.end()) ? 0 : it->second;
    }
};

// ============================================================
// 2. Serverless Warm Pool with Cold-Start & Idle Eviction
// ============================================================

class ServerlessFunctionPool {
private:
    struct WarmWorker {
        string workerId;
        long long lastUsedMs;
    };

    string functionName;
    size_t maxWarmInstances;
    long long idleEvictionMs;
    double coldStartPenaltyMs;
    double warmExecMs;
    vector<WarmWorker> idleWorkers;
    uint64_t nextWorkerSeq = 1;

public:
    ServerlessFunctionPool(string fnName, size_t maxWarm, long long idleTimeoutMs,
                           double coldMs, double warmMs)
        : functionName(move(fnName)),
          maxWarmInstances(maxWarm),
          idleEvictionMs(idleTimeoutMs),
          coldStartPenaltyMs(coldMs),
          warmExecMs(warmMs) {}

    pair<string, double> invoke(const string& eventPayload, long long nowMs) {
        (void)eventPayload;
        // Evict workers idle longer than idleEvictionMs
        vector<WarmWorker> stillWarm;
        for (const auto& w : idleWorkers) {
            if ((nowMs - w.lastUsedMs) <= idleEvictionMs) {
                stillWarm.push_back(w);
            }
        }
        idleWorkers = move(stillWarm);

        string chosenId;
        double latencyMs = warmExecMs;

        if (!idleWorkers.empty()) {
            chosenId = idleWorkers.back().workerId;
            idleWorkers.pop_back();
        } else {
            // Cold start!
            chosenId = functionName + "-cold-" + to_string(nextWorkerSeq++);
            latencyMs += coldStartPenaltyMs;
        }

        // Return worker to warm pool if under cap
        if (idleWorkers.size() < maxWarmInstances) {
            idleWorkers.push_back(WarmWorker{chosenId, nowMs});
        }
        return {chosenId, latencyMs};
    }
};

int main() {
    InProcessInventoryModule inv({{"SKU-BOOK", 20}});
    IInventoryModule& mod = inv;
    mod.reserveStock("SKU-BOOK", 3);
    cout << "Remaining stock for SKU-BOOK: " << mod.availableStock("SKU-BOOK") << "\n\n";

    ServerlessFunctionPool fnPool("resize-thumbnail", /*maxWarm=*/2,
                                  /*idleTimeoutMs=*/5000, /*coldMs=*/250.0, /*warmMs=*/12.0);

    auto [w1, lat1] = fnPool.invoke("img1.png", 1000); // Cold start
    auto [w2, lat2] = fnPool.invoke("img2.png", 1100); // Warm reuse
    auto [w3, lat3] = fnPool.invoke("img3.png", 8000); // After 6900ms idle (>5000ms) -> cold start again

    cout << "Inv 1: worker=" << w1 << " latency=" << lat1 << "ms\n";
    cout << "Inv 2: worker=" << w2 << " latency=" << lat2 << "ms\n";
    cout << "Inv 3: worker=" << w3 << " latency=" << lat3 << "ms\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 module_boundary_serverless_pool.cpp -o module_boundary_serverless_pool
./module_boundary_serverless_pool
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Interface-First Module Boundary (`IInventoryModule`):** Keeps business callers independent of whether `reserveStock()` runs in-process or over RPC later.
- **Idle Eviction + Cold Start Modeling:** Shows why sporadic event-driven traffic incurs cold starts after idle periods while steady traffic reuses warm workers.
