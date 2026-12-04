---
title: "Walmart Software Engineer Interview Preparation (2026)"
order: 411
---

<!-- COMPANY_TAB_DSA -->
## 3. DSA: reported questions and targeted patterns

### 3.1 Candidate-reported examples

- Sliding-window maximum / sum of maximum for every window: [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/) — monotonic deque, O(n).
- Subset sum = K, with bitmasking follow-up: [Partition Equal Subset Sum](https://leetcode.com/problems/partition-equal-subset-sum/) — clarify whether bitmask means subset enumeration or DP bitset.
- Tree shortest distance with duplicate node values: define node identity vs value equality; use BFS / parent map.
- Stable matching / preference-based pairing: understand Gale–Shapley and tie / incomplete preference lists.
- Rotated sorted array: [Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/).
- Edit distance: [Edit Distance](https://leetcode.com/problems/edit-distance/).
- Spiral matrix: [Spiral Matrix](https://leetcode.com/problems/spiral-matrix/).

### 3.2 Core practice set

Pattern | LeetCode

Sliding window + deque | [239. Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/)

Prefix sums / hashing | [560. Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/)

Graph traversal | [200. Number of Islands](https://leetcode.com/problems/number-of-islands/)

Distinct island shapes | [694. Number of Distinct Islands](https://leetcode.com/problems/number-of-distinct-islands/)

Heap / top-K | [973. K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/)

Intervals | [56. Merge Intervals](https://leetcode.com/problems/merge-intervals/)

DP | [322. Coin Change](https://leetcode.com/problems/coin-change/)

LIS | [300. Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)

Cache design | [146. LRU Cache](https://leetcode.com/problems/lru-cache/) and [460. LFU Cache](https://leetcode.com/problems/lfu-cache/)

Stack | [155. Min Stack](https://leetcode.com/problems/min-stack/)

Linked list | [160. Intersection of Two Linked Lists](https://leetcode.com/problems/intersection-of-two-linked-lists/)

Sorting / two pointers | [75. Sort Colors](https://leetcode.com/problems/sort-colors/)

Strings | [49. Group Anagrams](https://leetcode.com/problems/group-anagrams/)

Sliding window | [3. Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

### 3.3 Retail-flavoured extensions

1. **Minimum cost skilled team:** bucket candidates by skill combination; derive feasibility and prefix minima. Test candidates with neither skill and candidates with both.
2. **Retry scheduler:** min-heap by `(next_attempt_time, event_id)`; exponential backoff, jitter, max attempts and dead-letter queue.
3. **Merchant refund limiter:** define rolling-window semantics and whether rejected attempts count. Use timestamp deque for exact per-process window; distributed implementation needs atomic shared state.
4. **Nearest locations / hotspots:** geospatial distance, duplicate normalization, top-K frequency and deterministic tie-break.
5. **Numeric string sorting:** compare sign, integer magnitude, fractional digits without floating point; preserve stable ordering for equal numeric values.
6. **Stock trading with K transactions:** state DP; explain unlimited-transaction shortcut when K is large.

<!-- COMPANY_TAB_LLD -->
## 4. LLD / machine coding

### 4.1 BookMyShow / seat booking — high priority
**Requirements**

- Multiple cities, cinemas, screens and shows.
- Seat map and seat categories.
- Temporary seat hold with TTL.
- Confirm booking after payment.
- Prevent two users from booking the same seat.
- Expire abandoned holds and release seats.
**Entities:** `Cinema`, `Screen`, `Seat`, `Show`, `ShowSeat`, `Booking`, `Payment`, `SeatHold`.

**Critical invariant:** A seat for a show can have at most one confirmed booking and at most one active hold owner.

**Concurrency approaches**

- DB transaction + unique constraint on `(show_id, seat_id)` for confirmed booking.
- Pessimistic lock (`SELECT ... FOR UPDATE`) for highly contended seats.
- Optimistic version column for lower contention; retry on conflict.
- Redis hold with TTL can improve user experience, but durable DB constraint remains the final correctness guard.
**Follow-ups:** payment succeeds after hold expiry; payment timeout; multiple seats atomicity; cancellation; refund; waitlist; idempotent booking API; clock skew; lock timeout.

### 4.2 Notification system — Observer pattern

- `NotificationEvent`, `UserPreference`, `Channel`, `Notification`, `DeliveryAttempt`.
- Channels: email, SMS, push.
- Observer / publisher-subscriber relationship.
- Retry with backoff, deduplication key, dead-letter handling.
- Preferences and unsubscribe must be checked at send time.
- Discuss at-least-once delivery and duplicate suppression.

### 4.3 Credit-card / payment processing

- `PaymentGateway` interface and implementations.
- Strategy chooses gateway; Factory constructs provider; fallback policy handles provider outage.
- Idempotency key prevents duplicate charge.
- Payment states: `INITIATED`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `REFUNDED`.
- Never store raw card credentials; use tokenization.
- Discuss reconciliation when gateway response is lost after charge.

### 4.4 Thread pool executor
Implement bounded queue, worker lifecycle, rejection policy, graceful shutdown and task exceptions. Explain condition variables, mutex scope, spurious wakeups, shutdown races and whether queued tasks drain.

### 4.5 Rate limiter
Support per-user / per-merchant / per-endpoint policies. Compare fixed window, sliding log, sliding counter, token bucket and leaky bucket. Discuss distributed atomicity, clock source, burst allowance and fail-open vs fail-closed.

### 4.6 ATM / restaurant ordering
Use explicit state machines and separate domain logic from storage. For ATM cash dispensing, exact change must be possible with available denominations; greedy is not always optimal.

<!-- COMPANY_TAB_BEHAVIORAL -->
## 7. Behavioral
Prepare examples around:

- Handling a production incident during peak traffic.
- Resolving conflict between product urgency and data correctness.
- Improving latency or reliability with measurable evidence.
- Working across teams with unclear ownership.
- A design you simplified or reversed.
- A failure and concrete preventative action.

<!-- COMPANY_TAB_OTHER -->
**Scope:** India backend / SDE-2 / SWE-3 / Senior Software Engineer adjacent roles. Walmart title mappings differ across teams.

> Candidate experiences are anecdotal and hiring loops vary. “Reported” means a candidate publicly described it; preparation extensions are not claimed as actual questions.

## 1. Interview signal and role expectations
Recent Bengaluru candidate reports show a practical combination of:

- DSA with emphasis on optimal complexity and clear reasoning.
- LLD / machine coding with API design, database design and concurrency.
- HLD on commerce subsystems such as ratings/reviews, inventory and fulfilment.
- Java / Spring Boot fundamentals for Java backend roles.
- Hiring manager discussion focused on project depth and ownership.
One Bengaluru SWE3 report (around 3 years' experience) described a sliding-window maximum problem and subset-sum/bitmasking, BookMyShow LLD with DB locking and isolation-level follow-ups, then managerial discussion. Another report described an e-commerce review/rating HLD and SMS/email notification LLD.

## 2. Possible interview loop

Stage | Common focus | Preparation

OA / coding screen | DSA, sometimes MCQs | Arrays, strings, graphs, DP, complexity

DSA | 1–2 problems, follow-ups | Explain optimality and test edge cases

LLD / machine coding | API + classes + DB + concurrency | BookMyShow, payments, notifications, rate limiter

HLD | E-commerce / retail backend | Inventory, checkout, fulfilment, reviews

Language / backend | Java / Spring / SQL for relevant roles | Collections, JVM, Spring DI, JPA, SQL

HM | Ownership, collaboration, trade-offs | Deep dive into production project

Do not assume every role has all rounds or the same order.

## 5. HLD: commerce and retail systems

### 5.1 Flash-sale inventory and checkout
**Requirements:** high read traffic, limited stock, prevent oversell, payment integration, order confirmation, retries.

**Architecture**

- Product/catalog service + CDN/cache.
- Inventory service as authority for available-to-sell quantity.
- Reservation API with idempotency key and short reservation TTL.
- Atomic inventory decrement / conditional update.
- Checkout orchestrator coordinates reservation, payment and order creation.
- Event bus publishes order events to fulfilment, notification and analytics.
- Reconciliation handles payment/inventory mismatches.
**Important trade-offs**

- Redis atomic decrement can protect a hot path, but persistence/reconciliation and crash recovery must be designed.
- DB conditional update (`available >= requested`) provides a durable correctness boundary.
- Do not claim a distributed transaction across payment provider and DB; use saga / compensating actions.
- Define reservation expiry and what happens if payment completes after expiry.

### 5.2 Omnichannel inventory sync

- Inventory by SKU + location.
- POS and warehouse events through Kafka / event bus.
- Partition by SKU or location depending on ordering requirement.
- Maintain versioned inventory snapshots and event log.
- Handle duplicate, delayed and out-of-order events.
- Distinguish on-hand, reserved, damaged, in-transit and available-to-promise.
- Eventual consistency is acceptable only if checkout has a final reservation step.

### 5.3 Review and rating subsystem
A reported Bengaluru HLD prompt involved an e-commerce review/rating subsystem.

- APIs: create review, edit/delete own review, vote, list reviews, aggregate rating.
- Schema: `Review`, `ReviewVote`, `Product`, `RatingAggregate`.
- Unique constraint `(review_id, user_id)` for votes.
- Validate verified purchase if required.
- Read-heavy: cache top reviews and aggregate rating.
- Write-heavy hot product: async aggregate updates / sharded counters.
- Moderation, spam detection, abuse throttling and audit trail.
- Define whether edits reset vote counts and how deleted reviews affect aggregates.

### 5.4 Fulfilment and delivery orchestration
Study order routing to store/warehouse, pick-pack, driver assignment, delivery promise, substitutions, partial fulfilment and cancellation.

## 6. Java / Spring Boot / SQL core
For Java backend roles:

- `HashMap`: hashing, buckets, collision handling, resize, equals/hashCode contract.
- `ConcurrentHashMap`: concurrency model and atomic methods.
- Collections complexity and iterator behavior.
- `equals()` / `hashCode()` contract; mutable keys are dangerous.
- `synchronized`, `volatile`, atomics, locks, thread pools, `CompletableFuture`.
- Spring IoC / DI, bean scopes, constructor injection, circular dependency causes.
- REST validation, exception mapping, filters/interceptors.
- JPA persistence context, N+1 queries, fetch joins, batching, transaction boundaries.
- SQL indexes, composite indexes, query plans, isolation levels, deadlocks.
**Isolation levels**

- Read Uncommitted, Read Committed, Repeatable Read, Serializable.
- Understand dirty read, non-repeatable read, phantom read and write skew.
- Defaults differ by database; never state one default for all SQL engines.
For C++-based roles, translate the same fundamentals to RAII, smart pointers, STL complexity, mutexes, condition variables and memory model.

## 8. Real resources and reports

- Candidate report: [Walmart SWE3 Bengaluru — sliding window, subset sum, BookMyShow, DB locking](https://leetcode.com/discuss/post/7342438/walmart-swe3-bangalore-august-selected-b-83sb/)
- Candidate report: [Walmart Global Tech SDE-2 experiences](https://interviewexperiences.in/company/walmart/sde-2)
- Walmart engineering: [AI network orchestrating holiday deliveries](https://tech.walmart.com/content/walmart-global-tech/en_us/blog/post/inside-the-ai-network-orchestrating-walmarts-fastest-holiday-deliveries-yet.html)
- Walmart engineering: [Element ML platform](https://tech.walmart.com/content/walmart-global-tech/en_us/blog/post/walmarts-element-a-machine-learning-platform-like-no-other.html)
Read engineering blogs for architecture context, not as proof that the same system will be asked in an interview.

## 9. Recommended preparation order

1. Sliding window, graph, heap, DP, binary search and intervals.
2. Build BookMyShow with seat-hold concurrency and tests.
3. Build notification service and rate limiter.
4. Design inventory reservation, checkout saga, review subsystem.
5. Revise Java/Spring/SQL if the job description requires it.
6. Prepare project deep dives with metrics, failures and trade-offs.
