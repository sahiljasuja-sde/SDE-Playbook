---
title: "Amazon Software Engineer Interview Preparation (2026)"
order: 310
---

<!-- COMPANY_TAB_DSA -->
## 3. DSA: high-value patterns and candidate-reported examples

### 3.1 Reported examples

Reported prompt / theme | Practice mapping | Follow-up

Zig-zag binary tree traversal | [Binary Tree Zigzag Level Order Traversal](https://leetcode.com/problems/binary-tree-zigzag-level-order-traversal/) | BFS vs DFS

Knapsack variation | [0/1 Knapsack pattern](https://www.geeksforgeeks.org/0-1-knapsack-problem-dp-10/) | Greedy counterexample, reconstruct selected items

Binary search on answer | [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/), [Capacity To Ship Packages](https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/) | Prove monotonic feasibility

LRU-like cache | [LRU Cache](https://leetcode.com/problems/lru-cache/) | TTL, concurrency, eviction

Median from stream | [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/) | Duplicates, deletion, balancing

Inventory race | [Design Underground System](https://leetcode.com/problems/design-underground-system/) is not the same problem; implement atomic inventory reservation as a coding exercise | Race conditions and transactions

Dependency scheduler | [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/) | Parallel execution by topological layer

Delivery estimation | [Network Delay Time](https://leetcode.com/problems/network-delay-time/) | Weighted graph, live traffic and ETA uncertainty

### 3.2 Core DSA checklist

- Arrays / strings: two pointers, sliding window, prefix sums, hashing.
- Trees: traversal, serialization, LCA, path DP, level order.
- Graphs: BFS/DFS, topological sort, Dijkstra, union-find.
- DP: 0/1 and unbounded knapsack, LIS, interval DP, grid DP.
- Heaps: top-K, merge K lists, scheduling, streaming median.
- Binary search: lower/upper bound and search on answer.
- Monotonic stack/deque: next greater, sliding maximum, histogram.
- Data structures: LRU/LFU, trie, union-find.
**Practice list**

- [Two Sum](https://leetcode.com/problems/two-sum/)
- [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)
- [Merge Intervals](https://leetcode.com/problems/merge-intervals/)
- [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
- [Word Ladder](https://leetcode.com/problems/word-ladder/)
- [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/)
- [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
- [Coin Change](https://leetcode.com/problems/coin-change/)
- [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/)
- [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)
- [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
- [LRU Cache](https://leetcode.com/problems/lru-cache/)

<!-- COMPANY_TAB_LLD -->
## 4. LLD / machine coding

### 4.1 Rate limiter — candidate-reported
**Requirements**

- Limit by user, API, tenant or IP.
- Support different algorithms and policy configurations.
- Return allowed / rejected plus retry-after metadata.
- Support a distributed deployment.
**Design**

- `RateLimiter` interface: `allow(key, now) -> Decision`.
- `RateLimitPolicy`: algorithm, capacity, refill rate/window, dimensions.
- `FixedWindowLimiter`, `SlidingWindowLimiter`, `TokenBucketLimiter`.
- `KeyResolver` creates user/API/tenant composite key.
- `RateLimitStore` abstracts in-memory vs Redis atomic state.
**Correctness questions**

- Does a rejected request consume quota?
- Is the window exact or approximate?
- Are bursts permitted?
- What happens when Redis is unavailable?
- Is the limit global or per instance?
- How do you handle clock skew and hot keys?

### 4.2 Inventory management / reservation
**Invariant:** available inventory must never become negative and the same unit cannot be sold twice.

Possible API:

- `reserve(sku, quantity, customerId, idempotencyKey)`
- `confirm(reservationId, paymentRef)`
- `release(reservationId, reason)`
- `getAvailability(sku, location)`
Model `Inventory`, `Reservation`, `Order`, `ReservationExpiry`, `InventoryMovement`.

Use a conditional update such as `UPDATE inventory SET available = available - :q WHERE sku = :sku AND available >= :q` inside a transaction. Check affected row count. A cache may accelerate reads, but durable reservation logic is authoritative.

Follow-ups: two buyers for last unit, reservation timeout, payment success after expiry, duplicate requests, partial shipment, multiple warehouses and reconciliation.

### 4.3 Delivery estimation service

- Input: origin/destination, package/order attributes, service level and time.
- Estimate: route time, handling time, capacity, cut-off and confidence range.
- Keep `Estimator` strategy separate from routing provider.
- Cache only with a clear invalidation/TTL policy.
- Persist estimate version and actual delivery outcome for model evaluation.
- Handle provider timeout and stale traffic data.

### 4.4 Subscription management + database migration
**Subscription:** plans, entitlements, billing period, renewal, cancellation, grace period, invoice and payment attempt.

**Migration behind stable API**

- Strangler pattern: read from old/new with controlled cutover.
- Backfill with checkpoints.
- Dual-write only with an explicit reconciliation strategy; it is not automatically safe.
- Change Data Capture (CDC) to catch updates during backfill.
- Compare counts and checksums.
- Shadow reads, gradual traffic shift, rollback plan.
- Saga orchestrator tracks step state and compensating actions.

### 4.5 Job scheduler with dependencies

- `Job`, `Dependency`, `JobRun`, `Worker`, `Queue`, `Scheduler`.
- Validate DAG; detect cycles with Kahn's algorithm.
- Dispatch only when all dependencies succeed.
- Lease jobs to workers; heartbeat and reclaim expired leases.
- Retries with exponential backoff + jitter; dead-letter terminal failures.
- Idempotency is required because a worker can complete work but fail before acknowledgment.

<!-- COMPANY_TAB_BEHAVIORAL -->
## 2. Leadership Principles: treat this as a technical requirement
Official resource: [Amazon interview guide](https://www.aboutamazon.com/news/workplace/amazon-interview-guide) and [Leadership Principles interview guidance](https://www.aboutamazon.com/news/workplace/amazon-leadership-principles-interview).

Prepare 8–10 strong stories that can be adapted across LPs:

- Customer Obsession
- Ownership
- Invent and Simplify
- Are Right, A Lot
- Learn and Be Curious
- Hire and Develop the Best (if applicable)
- Insist on the Highest Standards
- Think Big
- Bias for Action
- Frugality
- Earn Trust
- Dive Deep
- Have Backbone; Disagree and Commit
- Deliver Results
- Strive to be Earth's Best Employer
- Success and Scale Bring Broad Responsibility
**STAR format**

- Situation: short context and stakes.
- Task: your responsibility and success criteria.
- Action: what *you* did, decisions, alternatives and obstacles.
- Result: measurable outcome, customer impact and what changed afterward.
For every story prepare follow-ups: Why this approach? What alternatives? What did you personally own? What failed? What would you change? How did you measure impact? What did you learn?

Do not fabricate metrics. If you lack an exact metric, give a defensible proxy or explain how you measured the outcome.

<!-- COMPANY_TAB_OTHER -->
**Focus:** India / Bengaluru backend and platform engineering. Exact loop varies by org, level and recruiter.

> **Evidence discipline:** Candidate reports below are anecdotes, not Amazon's official question bank. Official Amazon interview guidance confirms that technical interviews combine role-relevant technical assessment with Leadership Principles (LPs), and recommends STAR, concrete actions and measurable results.

## 1. Interview process and what matters
A recent Bengaluru SDE-2 candidate report described OA, phone screen, HLD + LPs, DSA + LPs, LLD/HM + LPs and Bar Raiser DSA + LPs. The candidate reported:

- OA: binary search on answer plus Python/Django debugging.
- HLD: inventory management, including the last-unit / two-checkouts oversell race.
- LLD: rate limiter, including fixed window, sliding window, token bucket, Redis and distributed consistency.
- Bar Raiser: knapsack-style problem where a greedy approach failed.
Another 2026 Bengaluru Alexa Devices report described:

- DSA: zig-zag tree traversal and knapsack variation.
- LLD: delivery estimation service.
- HLD: dependency-aware job scheduler; Kahn's algorithm, queues, partitioning, database schema, retries, exponential backoff and ELK.
- Additional LLD: subscription system, database migration behind a stable API and Saga orchestration.
These reports make inventory, rate limiting, job scheduling, delivery estimation and saga orchestration high-value practice—not guaranteed questions.

### Typical stages

Stage | Possible focus | What to show

OA | DSA + work simulation / work style | Correctness, speed, practical judgment

Phone screen | DSA + LPs | Optimal approach and concise STAR evidence

Technical loop | DSA, LLD, HLD, project deep dive | Strong fundamentals and role-specific depth

Bar Raiser | Technical + LPs | Independent judgment, ownership, raising the bar

HM | Team fit, project depth, execution | Clear impact and trade-offs

Amazon's own published guidance says technical roles devote substantial interview time to technical assessment while also evaluating Leadership Principles. Do not assume every team uses the same exact loop.

## 5. HLD: systems worth designing

### 5.1 Inventory and checkout
**Architecture:** product/catalog, inventory authority, reservation service, cart/checkout, payment adapter, order service, event bus, fulfilment and notification.

**Key choices**

- Strong correctness at reservation boundary.
- Cache product availability as advisory, not final truth.
- Saga for payment/inventory/order across independent services.
- Outbox pattern for DB state + event publication.
- Idempotency on checkout and payment APIs.
- Reconciliation for unknown payment outcome.

### 5.2 Distributed job scheduler

- API + metadata DB.
- DAG validator and scheduler.
- Ready queue partitioned by tenant / workload.
- Worker pools with capability labels.
- Lease / heartbeat / retry state.
- Event stream for audit and metrics.
- Horizontal scale via partition ownership.
- Handle poison jobs, dependency failure propagation and scheduler failover.

### 5.3 Delivery estimation

- Geospatial candidate lookup, route service, traffic signal, merchant/warehouse handling model, ETA aggregator.
- Return ETA range / confidence, not false precision.
- Recompute when material events arrive.
- Keep prediction separate from delivery commitment.
- Measure calibration and p50/p95 error.

### 5.4 URL shortener / notification / feed
These remain common system-design practice because they test storage, cache, fan-out, rate limits, idempotency and consistency.

## 6. Core backend topics

- SQL transactions, isolation, optimistic vs pessimistic locking.
- Redis data structures, Lua scripts, TTL and cache stampede.
- Kafka partitioning, consumer groups, offset commits and replay.
- REST API idempotency, pagination and versioning.
- Retries, timeouts, circuit breakers, bulkheads and backpressure.
- Observability: structured logs, metrics, traces, SLOs.
- C++/Java fundamentals relevant to the job description.

## 7. Resources and candidate reports

- Official: [Amazon interview guide](https://www.aboutamazon.com/news/workplace/amazon-interview-guide)
- Official: [Amazon Leadership Principles interview guidance](https://www.aboutamazon.com/news/workplace/amazon-leadership-principles-interview)
- Candidate report: [Amazon SDE-2 Bengaluru, Aug 2026 — inventory HLD, rate limiter, knapsack](https://leetcode.com/discuss/post/8512004/amazon-sde2-interview-experience-oa-phon-jhvj/)
- Candidate report: [Amazon SDE-2 Alexa Devices — delivery estimation, job scheduler, Saga](https://leetcode.com/discuss/post/8554896/amazon-sde-2-banaglore-alexa-devices-28-x49pi/)
- Candidate report: [Amazon SDE-2 OA / DSA / LLD experience](https://www.linkedin.com/posts/vaneela-khatri_amazon-sde2-interviewexperience-activity-7396905848909889537-ar2l)

## 8. Preparation order

1. DSA: binary search, trees, graphs, heaps and knapsack DP.
2. Implement rate limiter and inventory reservation with tests.
3. Design job scheduler and delivery estimation.
4. Build 8–10 STAR stories with measurable results.
5. Practice a 45-minute mixed LP + coding session.
6. Review each story for depth: trade-offs, failure, ownership and lessons.
