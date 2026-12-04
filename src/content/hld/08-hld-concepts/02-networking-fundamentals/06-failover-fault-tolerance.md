---
title: "Failover & Fault Tolerance"
order: 1106
subsection: "HLD Concepts - Networking Fundamentals"
tags: [hld, system-design, topic-06]
---

# Failover & Fault Tolerance — Complete SDE2 Interview Guide

In distributed systems, hardware failures, network timeouts, and transient downstream slowdowns are continuous background noise rather than rare exceptions. At SDE2 level, you must explain how systems detect failures automatically, execute clean failovers without split-brain, and shield callers from cascading collapse using retries with jitter, idempotency keys, circuit breakers, and dead-letter queues.

You should be able to explain:
- Failover vs. Fault Tolerance (reactive recovery vs. continuous uninterrupted operation)
- Active-Passive vs. Active-Active failover mechanics and heartbeat failure detection
- Why naive retries cause **retry storms** and how **exponential backoff + full jitter** fixes thundering herds
- Why non-idempotent operations (`POST /payments`) require **Idempotency Keys** before retrying
- Circuit Breaker state machine (`Closed -> Open -> Half-Open`) vs. health checks
- Follow-up questions an interviewer might ask

---

## 1. Failover vs. Fault Tolerance

| Concept | Definition | Primary Goal | Concrete Example |
| :--- | :--- | :--- | :--- |
| **Failover** | Automated switching from a failed primary component to a redundant standby or replica | Minimize downtime (**MTTR**) when a node dies | Primary PostgreSQL fails heartbeat -> Standby in AZ-2 promoted to Primary |
| **Fault Tolerance** | Architectural ability to keep serving requests uninterrupted (possibly degraded) *while* components fail | Shield end users from errors without manual intervention | Quorum read ($R=2, N=3$) succeeds seamlessly when 1 replica crashes |

---

## 2. Retries, Exponential Backoff, and Jitter

When a downstream RPC times out, immediately retrying at fixed intervals across 10,000 clients creates a synchronized **thundering herd** that keeps the recovering server pinned at 100% CPU:

```text
Without Jitter (Synchronized Waves):
t = 1.0s: 10,000 clients retry simultaneously -> Server crashes
t = 2.0s: 10,000 clients retry simultaneously -> Server crashes
t = 4.0s: 10,000 clients retry simultaneously -> Server crashes

With Full Jitter (Spread Smoothly Over Time):
t = 1.0s .. 4.0s: Clients spread evenly across [0, min(cap, base * 2^attempt)]
                  -> Server recovers smoothly!
```

### Backoff Formulas
- **Pure Exponential Backoff:** $t_n = \min(t_{\max}, t_0 \cdot 2^n)$
- **Full Jitter (AWS Recommended):** $t_n = \text{random}(0, \min(t_{\max}, t_0 \cdot 2^n))$
- **Retry Budget:** Cap cluster-wide retries at e.g. **10% of normal request volume** so an overloaded dependency is never amplified by $3\times$ retry traffic.

---

## 3. Idempotency Keys for Safe Retries

Retrying `GET /users/42` or `DELETE /orders/99` is naturally safe. Retrying `POST /charges` (`$500`) after a network timeout can double-charge the customer if the server actually committed the first request before the response packet dropped:

```text
Client                          Payment Service                 DB
  |-- POST /charges ------------->|                              |
  |   Idempotency-Key: uuid-789   |-- BEGIN TX ----------------->|
  |                               |-- Deduct $500 & save key --->|
  |         (Response lost!)  X<--|-- COMMIT --------------------|
  |                               |                              |
  |-- RETRY POST /charges ------->|                              |
  |   Idempotency-Key: uuid-789   |-- Lookup uuid-789 -> FOUND!  |
  |<-- 200 OK (Cached receipt) ---|   (No second charge!)        |
```

---

## 4. Circuit Breaker State Machine

A **Circuit Breaker** wraps remote calls to fail fast when a downstream dependency is degraded, preventing caller thread-pool exhaustion:

```text
                failures >= threshold
       +---------------------------------------+
       |                                       v
   [ CLOSED ]                            [   OPEN   ]
 (Normal traffic;                      (Fail fast immediately;
  count failures)                       zero network calls)
       ^                                       |
       |                                       | cooldown timer expires
       |         probe requests succeed        v
       +-------------------------------- [ HALF-OPEN ]
                                         (Allow limited test
                                          requests; 1 fail -> OPEN)
```

---

## 5. SDE2 Interview Follow-Up Questions & Answers

**Q1. What is the difference between a Health Check and a Circuit Breaker?**
A health check is proactive external probing (e.g., load balancer polling `GET /health` every 5s) to decide whether to route traffic to a backend. A circuit breaker is passive client-side protection around live production calls that trips immediately when real traffic experiences high error rates or timeouts.

**Q2. Which HTTP/RPC status codes should trigger a retry vs. fail immediately?**
- **Retryable:** Network timeouts, connection resets, `HTTP 429 Too Many Requests` (respect `Retry-After`), `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout`.
- **Non-retryable:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `422 Unprocessable Entity` (retrying wastes quota and will never succeed).

**Q3. What happens if two concurrent requests arrive at the exact same millisecond with the same `Idempotency-Key`?**
Insert the `Idempotency-Key` into a database unique constraint or atomic Redis `SETNX` with status `IN_PROGRESS` inside the transaction boundary. The second concurrent request sees `IN_PROGRESS` and either returns `HTTP 409 Conflict` / `425 Too Early` or polls briefly until the first request writes `COMPLETED`.

**Q4. Why do you need both per-try timeouts and an overall end-to-end request deadline?**
If a client sets a 500 ms overall deadline and makes 3 retry attempts each with a 400 ms timeout, attempt 2 will keep running in the background long after the caller has already timed out and abandoned the request ("deadline propagation" / gRPC `grpc-timeout` solves this).

**Q5. How do Dead-Letter Queues (DLQs) fit into fault-tolerant asynchronous pipelines?**
When an asynchronous worker fails to process a message after $K$ retries (due to a corrupted payload or unrecoverable bug), moving the message to a DLQ unblocks the main queue so healthy messages keep flowing while engineers inspect and replay the failed message later.

**Q6. What is fail-fast vs. fail-safe (fallback)?**
- **Fail-fast:** Immediately reject requests when preconditions or circuit breakers fail (e.g., rejecting payments when fraud-check ledger is unreachable) to avoid corruption or thread exhaustion.
- **Fail-safe:** Return a safe default or cached value (e.g., default feature flags or cached catalog) when a non-critical subsystem fails.

**Q7. Why use a sliding window of failure rates (e.g., >50% errors over last 20 calls) instead of a simple consecutive failure counter for a Circuit Breaker?**
In high-RPS systems, 5 consecutive failures might occur within 2 milliseconds due to a transient packet drop, tripping the breaker unnecessarily. A rolling count/time window with a minimum request volume threshold (`minCalls = 20`) avoids false trips.

**Q8. How do you test fault tolerance in production safely?**
Use **Chaos Engineering** (fault injection)—such as injecting artificial latency, dropping packets between AZs, or terminating random instances during business hours under automated rollback guardrails—to verify that circuit breakers, failovers, and alerts actually work before a real outage hits.

---

## 6. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Failover** | Automated promotion of a standby replica upon primary failure |
| **Full Jitter Backoff** | `random(0, min(cap, base * 2^attempt))` prevents synchronized retry storms |
| **Idempotency Key** | Unique client UUID deduplicating retried mutating requests (`POST`) |
| **Circuit Breaker** | `Closed -> Open -> Half-Open` state machine preventing thread exhaustion |
| **Deadline Propagation** | Passes remaining caller time budget downstream so expired work stops early |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 03 — Failover (Active-Passive vs. Active-Active)

* **Category:** Core Concepts
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** High Availability, Heartbeats, Split-Brain, Fencing Tokens, RTO & RPO

---

### [Topic 03] 1. Detailed Explanation

**Failover** is the automated (or manual) process of switching traffic and workload responsibility from a failed or degraded primary component to a redundant standby component so the system remains available.

#### Key Failover Metrics
* **RTO (Recovery Time Objective):** Maximum tolerable **downtime** between failure detection and full service restoration (e.g., `RTO < 30 seconds`).
* **RPO (Recovery Point Objective):** Maximum tolerable **data loss** measured in time (e.g., `RPO = 0` with synchronous replication vs. `RPO = 5 seconds` with asynchronous replication).

#### Two Primary Topologies
1. **Active-Passive (Hot / Warm / Cold Standby):**
   * **Active** node handles all live traffic; **Passive** standby receives replicated state and takes over only when health checks/heartbeats fail.
   * **Hot Standby:** Running, synced in real time, immediate promotion (`RTO` seconds).
   * **Warm Standby:** Running at reduced capacity, needs brief catch-up/scale-up (`RTO` minutes).
   * **Cold Standby:** Provisioned from backups/snapshots on demand (`RTO` hours).
2. **Active-Active:**
   * Multiple nodes/regions actively serve live traffic simultaneously via DNS routing, Anycast, or load balancers.
   * When one node fails, remaining nodes absorb its share of traffic immediately (`RTO ~ 0`), but writes require conflict resolution (CRDTs, last-write-wins, or partitioned ownership).

#### The Split-Brain Danger & Fencing
If a network partition isolates the old primary (it is still alive, just unreachable by the monitor) and the monitor promotes the standby, **both nodes think they are primary** and accept conflicting writes (**split-brain**).
* **Mitigation:**
  1. **Quorum-based election** (Raft/Paxos — old primary cannot commit writes without majority acknowledgement).
  2. **STONITH ("Shoot The Other Node In The Head"):** Power-fence or revoke network/storage access of the old primary.
  3. **Fencing Tokens / Epoch Numbers:** Every promotion increments a monotonically increasing `epoch`; storage nodes reject any write carrying a stale `epoch`.

---

### [Topic 03] 2. Example with Walkthrough

#### Scenario: Automated PostgreSQL Primary Failover (Patroni + etcd)
1. **Steady State:** `PG-Primary` holds a TTL lease in `etcd` (`epoch = 10`) and renews it every `2 seconds`, streaming WAL records to `PG-Standby`.
2. **Crash Event:** `PG-Primary` suffers a kernel panic at `t = 0s`.
3. **Failure Detection:** At `t = 6s`, `PG-Primary` misses `3` heartbeat renewals; its `etcd` lease expires.
4. **Leader Election & Promotion:** `PG-Standby` acquires the `etcd` leader lock (`epoch = 11`), replays remaining WAL logs, promotes itself to read-write primary, and updates HAProxy/service discovery endpoints.
5. **Zombie Primary Prevention:** If old `PG-Primary` wakes up from a GC pause/network glitch and tries to write with `epoch = 10`, storage/proxy layers reject it because `10 < 11`.

---

### [Topic 03] Interview Patterns & When to Apply
* **Database Tier:** Default to **Active-Passive** with automated quorum-backed failover for relational OLTP databases (PostgreSQL/MySQL) to avoid multi-master write conflicts.
* **Stateless API Tier:** Always use **Active-Active** behind a load balancer.

---

### [Topic 03] Tradeoffs
| Dimension | Active-Passive Failover | Active-Active Failover |
| :--- | :--- | :--- |
| **Resource Utilization** | Standby capacity sits idle during normal operation | `100%` of nodes serve live traffic |
| **Failover Speed (`RTO`)** | Non-zero (`5–60s` for health check + DNS/VIP/promotion) | Near-instant (`0–2s` via load balancer health checks) |
| **Data Consistency** | Strong consistency is straightforward (single writer) | Complex; requires partitioned keys, distributed transactions, or CRDTs |
| **Overload Risk on Failure** | Standby sized identically handles full load cleanly | Remaining nodes must have enough headroom to absorb failed node's traffic |

---

### [Topic 03] Interview Follow-Ups & Q&A
1. **Q: Why can DNS-based failover take several minutes even after the standby is promoted?**
   * **A:** Because intermediate ISP resolvers and client OS/JVM caches may ignore short DNS TTLs (`30s–60s`) and continue sending traffic to the dead IP; use Elastic IPs / Anycast / L4 load balancer health checks for sub-second rerouting.
2. **Q: How do you prevent a standby from being promoted when it is missing recent transactions?**
   * **A:** Use **semi-synchronous replication** (commit succeeds on primary only after at least one standby persists the WAL entry) or configure `maximum_lag_on_failover` so stale replicas cannot win leader election.

## Supplemental Guide 04 — Fault Tolerance

* **Category:** Core Concepts
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Graceful Degradation, Bulkhead Pattern, Circuit Breaker, Retries with Exponential Backoff & Jitter, Checksums

---

### [Topic 04] 1. Detailed Explanation

**Fault Tolerance** is the ability of a system to **continue operating properly (either at full capacity or gracefully degraded)** even when one or more hardware, network, or software subcomponents fail—without human intervention.

Whereas **High Availability** measures *uptime percentage* (`99.99%`), **Fault Tolerance** describes the *architectural mechanisms* that survive faults with zero or bounded disruption.

#### Core Fault-Tolerance Building Blocks
1. **Redundancy & Replication:** Multiple stateless workers, replicated database shards, multi-AZ deployment.
2. **Retries with Exponential Backoff + Jitter:**
   * Transient network blips succeed on retry, but immediate synchronized retries cause a **thundering herd** that crushes a recovering service.
   * Formula: $\text{sleep} = \text{random}\bigl(0,\; \min(\text{cap},\; \text{base} \times 2^{\text{attempt}})\bigr)$.
3. **Timeouts & Deadlines:** Bound every network call (`connectTimeout`, `readTimeout`) and propagate remaining request deadline across downstream microservices.
4. **Circuit Breaker:** Stop calling a failing downstream dependency (`OPEN` state) to fail fast and give it time to recover.
5. **Bulkhead Isolation:** Partition thread pools, connection pools, and compute quotas per tenant/dependency so one slow downstream endpoint cannot exhaust resources for unrelated features.
6. **Graceful Degradation (Fallback):** When recommendations or reviews fail on an e-commerce product page, return cached/static defaults while keeping "Add to Cart" and "Checkout" operational.
7. **Data Integrity & Durability:** Checksums (`CRC32`), Write-Ahead Logs (WAL), and periodic verified backups.

---

### [Topic 04] 2. Example with Walkthrough

#### Scenario: E-Commerce Product Page Under Downstream Outage
* **Dependencies:**
  1. `Inventory Service` (Critical)
  2. `Pricing Service` (Critical)
  3. `Personalized Recommendations Service` (Non-critical)
* **Fault Event:** `Recommendations Service` experiences a memory leak and response times spike from `15 ms` to `10,000 ms`.
* **How Fault-Tolerant Design Survives:**
  1. **Bulkhead:** `Recommendations` uses its own `20`-thread pool, separate from the `100`-thread pool used by `Inventory` and `Pricing`.
  2. **Strict Timeout:** Product Aggregator enforces a `50 ms` timeout on `Recommendations`.
  3. **Circuit Breaker:** After `50%` of requests time out over `10 seconds`, the circuit trips `OPEN`.
  4. **Graceful Degradation:** Aggregator immediately falls back to a precomputed `"Top 10 Trending Items"` Redis key (`1 ms`), keeping product page latency under `40 ms` with `0%` checkout impact.

---

### [Topic 04] 3. C++ Example: Exponential Backoff with Full Jitter

```cpp
#include <algorithm>
#include <chrono>
#include <random>
#include <thread>
using namespace std;

class RetryPolicy {
private:
    int maxRetries_;
    int baseDelayMs_;
    int maxCapMs_;
    mt19937 rng_;

public:
    RetryPolicy(int maxRetries, int baseDelayMs, int maxCapMs)
        : maxRetries_(maxRetries),
          baseDelayMs_(baseDelayMs),
          maxCapMs_(maxCapMs),
          rng_(random_device{}()) {}

    template <typename Func>
    bool executeWithRetry(Func&& operation) {
        for (int attempt = 0; attempt <= maxRetries_; ++attempt) {
            if (operation()) {
                return true;
            }
            if (attempt == maxRetries_) {
                break;
            }

            // Exponential ceiling capped at maxCapMs_
            int expCeiling = min(maxCapMs_, baseDelayMs_ * (1 << min(attempt, 20)));
            uniform_int_distribution<int> dist(0, expCeiling);
            int sleepMs = dist(rng_);

            this_thread::sleep_for(chrono::milliseconds(sleepMs));
        }
        return false;
    }
};
```



### [Topic 04] Interview Patterns & When to Apply

Critical vs. Non-Critical Path Split: Explicitly classify every component in your design into Tier-0 (must succeed) vs. Tier-1 (can degrade gracefully), and assign aggressive timeouts + fallbacks to all Tier-1 dependencies.Idempotency + Retries: Never enable automatic retries on mutating endpoints (POST /charge) unless paired with an idempotency key.

### [Topic 04] Tradeoffs

Fault-Tolerance MechanismBenefitCost / RiskAggressive RetriesRecovers from transient packet drops/timeoutsAmplifies load (3x–5x traffic) during partial outages if retry budgets are missingShort TimeoutsFrees worker threads quickly and bounds tail latencyCan prematurely abort legitimate slow queries and trigger cascading retriesBulkhead IsolationPrevents one failing dependency from starving the entire processUnder-utilizes idle threads/connections locked inside healthy poolsMulti-Region Active-ActiveSurvives entire regional cloud outagesHigh cross-region replication cost and complex conflict resolution6. Interview Follow-Ups & Q&AQ: What is a retry storm and how do you prevent it across multi-hop microservice call chains?A: When Service A retries 3 times, Service B retries 3 times, and Service C retries 3 times, a single user request becomes $3 \times 3 \times 3 = 27$ requests at the database. Prevent this by retrying only at one layer (typically the edge/client) and enforcing per-service retry budgets (e.g., max 10% of outbound traffic may be retries).Q: How does Fault Tolerance differ from Resilience?A: Fault tolerance masks faults so the user notices zero disruption (e.g., RAID disk parity, quorum reads), whereas resilience encompasses the broader ability to absorb, adapt, and recover quickly when unexpected failures breach normal tolerances (chaos engineering, load shedding, disaster recovery).

## Supplemental Guide 42 — Circuit Breaker Pattern (Closed, Open & Half-Open States)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Cascading Failures, Fail-Fast, Half-Open Probes, Timeouts, Bulkheads & Fallbacks

---

### [Topic 42] 1. Detailed Explanation

A **circuit breaker** prevents a caller service from repeatedly making doomed or high-latency calls to a **failing or overloaded downstream dependency**, protecting caller threads/connections and giving the failing service room to recover (**preventing cascading failures**).

#### Three State-Machine States
1. **CLOSED (Normal Operation):**
   * Requests flow normally to the downstream service.
   * Circuit breaker tracks recent outcomes (e.g., error rate or slow-call percentage over a sliding window of `N` requests). If the failure threshold is breached, it trips to **OPEN**.
2. **OPEN (Fail-Fast):**
   * Requests immediately fail fast (or execute a **fallback**) **without** calling the overloaded downstream service, for a configured `openDuration` (e.g., `15s`).
   * Frees worker threads/sockets immediately and stops piling traffic onto a struggling dependency.
3. **HALF-OPEN (Recovery Probe):**
   * After `openDuration` elapses, the breaker allows a **limited number of probe requests** through:
     * If probes succeed $\to$ reset metrics and transition back to **CLOSED**.
     * If probes fail $\to$ trip back to **OPEN** and reset the open timer.

---

### [Topic 42] 2. Example with Walkthrough

#### Scenario: Stopping a Cascading Failure Between `Order Service` and `Fraud Service`
1. `Fraud Service` slows down (`3,000 ms` latency) and starts returning `503`s on `60%` of requests.
2. `Order Service` has a `200 ms` timeout and a circuit breaker that trips `OPEN` if `>= 50%` of the last `20` requests fail/time out.
3. Once tripped **OPEN**, `Order Service` immediately fails fast or uses a fallback/queued review path in `< 1 ms` instead of waiting `200 ms` per request or flooding `Fraud Service` with retries.
4. After `15s`, the breaker enters **HALF-OPEN**, lets `3` probe requests hit `Fraud Service`—all `3` succeed—and closes the circuit back to **CLOSED**.

---

### [Topic 42] 3. C++ Example: Thread-Safe Circuit Breaker State Machine

```cpp
#include <chrono>
#include <mutex>
using namespace std;

class CircuitBreaker {
public:
    enum class State { Closed, Open, HalfOpen };

private:
    using Clock = chrono::steady_clock;
    int failureThreshold_;
    Clock::duration openDuration_;
    int halfOpenMaxProbes_;

    mutex mu_;
    State state_ = State::Closed;
    int consecutiveFailures_ = 0;
    int halfOpenInFlight_ = 0;
    Clock::time_point openedAt_{};

public:
    CircuitBreaker(int failureThreshold,
                   Clock::duration openDuration,
                   int halfOpenMaxProbes = 2)
        : failureThreshold_(failureThreshold),
          openDuration_(openDuration),
          halfOpenMaxProbes_(max(1, halfOpenMaxProbes)) {}

    bool allowRequest() {
        lock_guard<mutex> lock(mu_);
        auto now = Clock::now();

        if (state_ == State::Closed) {
            return true;
        }
        if (state_ == State::Open) {
            if (now - openedAt_ >= openDuration_) {
                state_ = State::HalfOpen;
                halfOpenInFlight_ = 1;
                return true;
            }
            return false;
        }
        // State::HalfOpen
        if (halfOpenInFlight_ < halfOpenMaxProbes_) {
            ++halfOpenInFlight_;
            return true;
        }
        return false;
    }

    void recordSuccess() {
        lock_guard<mutex> lock(mu_);
        if (state_ == State::HalfOpen) {
            halfOpenInFlight_ = max(0, halfOpenInFlight_ - 1);
            state_ = State::Closed;
            consecutiveFailures_ = 0;
            return;
        }
        consecutiveFailures_ = 0;
    }

    void recordFailure() {
        lock_guard<mutex> lock(mu_);
        if (state_ == State::HalfOpen) {
            halfOpenInFlight_ = max(0, halfOpenInFlight_ - 1);
            state_ = State::Open;
            openedAt_ = Clock::now();
            return;
        }
        ++consecutiveFailures_;
        if (consecutiveFailures_ >= failureThreshold_) {
            state_ = State::Open;
            openedAt_ = Clock::now();
        }
    }

    State currentState() {
        lock_guard<mutex> lock(mu_);
        return state_;
    }
};
```



### [Topic 42] Interview Patterns & When to Apply

Synchronous Microservice Dependencies: Pair timeouts + circuit breakers + fallbacks/bulkheads on outbound RPC/HTTP calls so a slow or failing downstream service cannot exhaust upstream threads/connections.

### [Topic 42] Tradeoffs

AspectWith Circuit BreakerWithout Circuit BreakerUpstream StabilityFails fast in OPEN state; preserves upstream thread/connection poolsThreads block on timeouts/retries; cascading failure can take down caller tooDownstream RecoveryReduces load while OPEN, then tests recovery in HALF-OPENContinues hammering an already overloaded serviceConfiguration SensitivityPoor thresholds can trip prematurely or react too slowlyNo automatic trip protection6. Interview Follow-Ups & Q&AQ: Why should a circuit breaker consider slow responses (timeouts) as failures, not just 5xx errors?A: A downstream service that hangs for 10s instead of returning 500 ties up caller threads/sockets just as severely—treating timeout/latency-SLA breaches as failures trips the breaker before thread pools starve.Q: Should a circuit breaker trip on client/business errors like 400 Bad Request or 404 Not Found?A: Usually no—a 404 or 400 means the request itself wasn't found or was invalid, not that the downstream server is unhealthy or overloaded.

## Supplemental Guide 43 — Disaster Recovery (RPO, RTO, Backups, Pilot Light, Warm Standby & Multi-Region)

* **Category:** Distributed System and Microservices
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** RPO & RTO, Cross-Region Replication, Immutable Backups, Chaos / DR Drills

---

### [Topic 43] 1. Detailed Explanation

**Disaster Recovery (DR)** is the set of architectures, data replication/backup practices, and runbooks used to restore critical systems and data after a **severe, large-scale disruption** (regional cloud outage, availability-zone loss, data corruption, or accidental/malicious deletion).

#### Core Metrics & DR Tiers
* **RPO (Recovery Point Objective):** How much data loss (measured in time) is acceptable—e.g., `RPO = 0` (synchronous cross-region/quorum replication) vs. `RPO = 5 minutes` (continuous WAL/log shipping or periodic snapshots).
* **RTO (Recovery Time Objective):** How quickly service must be restored after disaster declaration—e.g., `RTO < 1 minute` vs. `RTO < 1 hour`.
* **Four Common DR Strategies (Increasing Cost, Lower RTO/RPO):**
  1. **Backup & Restore:** Periodic snapshots + WAL/object backups; lowest cost, highest `RTO` (hours) and `RPO` (minutes–hours).
  2. **Pilot Light:** Core minimal infrastructure/database replica runs in DR region, ready to scale up compute on failover (`RTO` tens of minutes).
  3. **Warm Standby:** Scaled-down always-on copy of critical services + synced DB in DR region; scales up and takes traffic faster (`RTO` minutes).
  4. **Active-Active (Multi-Region):** Multiple regions serve live traffic concurrently; lowest `RTO` (near-zero failover) and potentially lowest `RPO`, at highest cost and consistency complexity.

---

### [Topic 43] 2. Example with Walkthrough

#### Scenario: Designing DR for a Core Transactional Platform (`RPO <= 1 min`, `RTO <= 15 min`)
1. **Database:** Primary in `us-east-1` streams WAL continuously (`< 5s` lag) to a **Warm Standby** read replica in `us-west-2`, plus automated daily snapshots and WAL archives in cross-region object storage.
2. **Stateless Compute:** Minimal warm pool running in `us-west-2` with autoscaling policies pre-configured to scale up within minutes.
3. **Disaster Drill & Failover:** If `us-east-1` suffers a regional outage:
   * Promote `us-west-2` DB replica to read-write primary (`RPO` is at most the `~5s` WAL lag).
   * Scale up `us-west-2` app nodes and shift global DNS/traffic steering to `us-west-2`.
   * Regularly **test** failover and backup restores so runbooks and DNS/DB promotion work under real pressure.

---

### [Topic 43] Interview Patterns & When to Apply
* **Always Anchor DR on RPO & RTO:** Don't propose expensive active-active multi-region for everything—ask or state the **target RPO and RTO** first, then pick the matching tier (`Backup/Restore`, `Pilot Light`, `Warm Standby`, or `Active-Active`) and explain **data replication + backup/restore testing**.

---

### [Topic 43] Tradeoffs
| DR Tier | Cost | Recovery Speed (`RTO`) | Data Loss Risk (`RPO`) |
| :--- | :--- | :--- | :--- |
| **Backup & Restore** | Lowest | Slowest (hours) | Highest (up to last backup/WAL point) |
| **Pilot Light** | Low–Moderate | Moderate (tens of minutes) | Low (with continuous WAL/log replication) |
| **Warm Standby** | Moderate–High | Fast (minutes) | Very low (with near-real-time replication) |
| **Multi-Region Active-Active** | Highest | Fastest (near-instant traffic shift) | Lowest, but requires careful write conflict/consistency design |

---

### [Topic 43] Interview Follow-Ups & Q&A
1. **Q: Why isn't a *replication replica* alone a substitute for *backups*?**
   * **A:** Because replication copies mutations quickly—if someone runs an accidental `DELETE`/`UPDATE` without a `WHERE` clause or corrupts data logically, replicas replicate that corruption too; point-in-time backups/snapshots let you restore to a clean timestamp *before* the mistake.
2. **Q: What is a common hidden failure mode during a real regional failover?**
   * **A:** Un-tested DR capacity or quotas (hitting regional vCPU/IP/connection limits during scale-up), stale DNS TTLs, or missing cross-region replication for secondary stores (like auth keys, feature flags, or queues).
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Circuit Breaker, Exponential Backoff with Full Jitter & Idempotency Store — SDE2 LLD Implementation

We'll implement a thread-safe **Resilient RPC Executor** in C++17 combining three production fault-tolerance primitives:
1. **Circuit Breaker** (`CLOSED`, `OPEN`, `HALF_OPEN`) with failure threshold, cooldown window, and half-open probe limit
2. **Retry Policy with Exponential Backoff + Full Jitter** (`random(0, min(cap, base * 2^attempt))`)
3. **Idempotency Deduplication Store** (`IN_PROGRESS` / `COMPLETED` state tracking so retried mutations execute once)

---

## 1. Design

```text
ResilientExecutor
 ├── CircuitBreaker (mutex)
 │     ├── CLOSED -> tracks failures -> trips to OPEN at threshold
 │     ├── OPEN   -> fails fast until cooldownMs elapses -> HALF_OPEN
 │     └── HALF_OPEN -> allows limited probe calls -> CLOSED on success / OPEN on fail
 ├── RetryPolicy (exponential backoff + uniform_int_distribution jitter)
 └── IdempotencyStore (mutex)
       └── Tracks key state (IN_PROGRESS vs COMPLETED + cached result)
```

---

## 2. Complete C++17 Code (`fault_tolerant_executor.cpp`)

```cpp
#include <algorithm>
#include <chrono>
#include <cstdint>
#include <functional>
#include <iostream>
#include <mutex>
#include <optional>
#include <random>
#include <stdexcept>
#include <string>
#include <unordered_map>

using namespace std;

// ============================================================
// 1. Circuit Breaker State Machine
// ============================================================

enum class BreakerState {
    CLOSED,
    OPEN,
    HALF_OPEN
};

class CircuitBreaker {
private:
    mutable mutex mtx;
    BreakerState state = BreakerState::CLOSED;
    int failureThreshold;
    int consecutiveFailures = 0;
    int halfOpenMaxProbes;
    int halfOpenInFlight = 0;
    int halfOpenSuccesses = 0;
    long long cooldownMs;
    long long openedAtMs = 0;

public:
    CircuitBreaker(int failThreshold = 3, long long cooldown = 5000, int halfOpenProbes = 2)
        : failureThreshold(failThreshold),
          halfOpenMaxProbes(halfOpenProbes),
          cooldownMs(cooldown) {}

    bool allowRequest(long long nowMs) {
        lock_guard<mutex> lk(mtx);
        if (state == BreakerState::CLOSED) {
            return true;
        }
        if (state == BreakerState::OPEN) {
            if ((nowMs - openedAtMs) >= cooldownMs) {
                state = BreakerState::HALF_OPEN;
                halfOpenInFlight = 1;
                halfOpenSuccesses = 0;
                cout << "  [CircuitBreaker] Cooldown elapsed -> HALF_OPEN\n";
                return true;
            }
            return false;
        }
        // HALF_OPEN
        if (halfOpenInFlight < halfOpenMaxProbes) {
            ++halfOpenInFlight;
            return true;
        }
        return false;
    }

    void recordSuccess() {
        lock_guard<mutex> lk(mtx);
        if (state == BreakerState::HALF_OPEN) {
            --halfOpenInFlight;
            ++halfOpenSuccesses;
            if (halfOpenSuccesses >= halfOpenMaxProbes) {
                state = BreakerState::CLOSED;
                consecutiveFailures = 0;
                cout << "  [CircuitBreaker] Probes succeeded -> CLOSED\n";
            }
        } else {
            consecutiveFailures = 0;
        }
    }

    void recordFailure(long long nowMs) {
        lock_guard<mutex> lk(mtx);
        if (state == BreakerState::HALF_OPEN) {
            --halfOpenInFlight;
            state = BreakerState::OPEN;
            openedAtMs = nowMs;
            cout << "  [CircuitBreaker] Half-open probe failed -> OPEN\n";
            return;
        }
        ++consecutiveFailures;
        if (consecutiveFailures >= failureThreshold && state == BreakerState::CLOSED) {
            state = BreakerState::OPEN;
            openedAtMs = nowMs;
            cout << "  [CircuitBreaker] Threshold reached -> OPEN\n";
        }
    }

    BreakerState getState() const {
        lock_guard<mutex> lk(mtx);
        return state;
    }
};

// ============================================================
// 2. Exponential Backoff + Full Jitter Calculator
// ============================================================

class JitterBackoffPolicy {
private:
    int baseDelayMs;
    int maxDelayMs;
    mutable mutex rngMutex;
    mutable mt19937 rng{42}; // Deterministic seed for reproducible demo

public:
    JitterBackoffPolicy(int baseMs = 100, int maxMs = 2000)
        : baseDelayMs(baseMs), maxDelayMs(maxMs) {}

    int nextDelayMs(int attempt) const {
        int expDelay = baseDelayMs * (1 << min(attempt, 15));
        int ceiling = min(maxDelayMs, expDelay);
        lock_guard<mutex> lk(rngMutex);
        uniform_int_distribution<int> dist(0, max(0, ceiling));
        return dist(rng);
    }
};

// ============================================================
// 3. Idempotency Deduplication Store
// ============================================================

class IdempotencyStore {
private:
    enum class Status { IN_PROGRESS, COMPLETED };
    struct Entry {
        Status status;
        string response;
    };

    mutable mutex mtx;
    unordered_map<string, Entry> entries;

public:
    // Returns cached response if already completed; throws if currently in-flight
    optional<string> beginOperation(const string& key) {
        lock_guard<mutex> lk(mtx);
        auto it = entries.find(key);
        if (it != entries.end()) {
            if (it->second.status == Status::IN_PROGRESS) {
                throw runtime_error("Duplicate concurrent request in progress for key: " + key);
            }
            return it->second.response;
        }
        entries[key] = Entry{Status::IN_PROGRESS, ""};
        return nullopt;
    }

    void completeOperation(const string& key, const string& response) {
        lock_guard<mutex> lk(mtx);
        entries[key] = Entry{Status::COMPLETED, response};
    }

    void abortOperation(const string& key) {
        lock_guard<mutex> lk(mtx);
        entries.erase(key);
    }
};

// ============================================================
// 4. Demo: Idempotent Retry + Circuit Breaker
// ============================================================

int main() {
    CircuitBreaker breaker(/*failThreshold=*/3, /*cooldown=*/5000, /*halfOpenProbes=*/2);
    JitterBackoffPolicy backoff(100, 2000);
    IdempotencyStore idemp;

    // 1. Idempotency demo: client retries after simulated response timeout
    string idemKey = "pay-uuid-991";
    int actualBackendExecutions = 0;

    auto executePayment = [&](const string& key) -> string {
        if (auto cached = idemp.beginOperation(key)) {
            cout << "[Idempotency HIT] Returning cached response without re-charging\n";
            return *cached;
        }
        ++actualBackendExecutions;
        string receipt = "RECEIPT#500_INR";
        idemp.completeOperation(key, receipt);
        return receipt;
    };

    cout << "Call 1: " << executePayment(idemKey) << "\n";
    cout << "Retry 2: " << executePayment(idemKey) << "\n";
    cout << "Actual backend charges executed: " << actualBackendExecutions << "\n\n";

    // 2. Backoff + Circuit Breaker demo
    for (int attempt = 0; attempt < 4; ++attempt) {
        long long now = 1000 + attempt * 200;
        if (!breaker.allowRequest(now)) {
            cout << "[t=" << now << "ms] Request blocked fast by OPEN circuit breaker\n";
            continue;
        }
        cout << "[t=" << now << "ms] Attempt " << attempt
             << " failed; jitter backoff=" << backoff.nextDelayMs(attempt) << "ms\n";
        breaker.recordFailure(now);
    }

    // After cooldown (t=6500ms), circuit moves to HALF_OPEN and recovers on 2 successful probes
    for (int p = 0; p < 2; ++p) {
        long long now = 6500 + p * 100;
        if (breaker.allowRequest(now)) {
            cout << "[t=" << now << "ms] Half-open probe succeeded\n";
            breaker.recordSuccess();
        }
    }
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread fault_tolerant_executor.cpp -o fault_tolerant_executor
./fault_tolerant_executor
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Safe Idempotency Lifecycle (`beginOperation` / `completeOperation` / `abortOperation`):** Distinguishes `IN_PROGRESS` from `COMPLETED` so concurrent duplicate retries cannot run side effects simultaneously, while failed attempts roll back via `abortOperation` so subsequent retries can succeed.
- **Bounded Half-Open Probing (`halfOpenInFlight < halfOpenMaxProbes`):** Prevents a newly half-open circuit breaker from flooding a fragile recovering downstream service with thousands of simultaneous test probes.
Topic 7: OSI Model & IP Addressing (IPv4, IPv6, CIDR & NAT)
