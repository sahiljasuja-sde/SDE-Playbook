---
title: "Goldman Sachs Software Engineer Interview Preparation (2026)"
order: 510
---

<!-- COMPANY_TAB_DSA -->
## 3. DSA: candidate-reported examples

### 3.1 Reported question examples

1. **Fraction to decimal with recurring cycle**
- Example: `2/3 -> 0.(6)`.
- Track remainder -> output position in a hash map; repeated remainder identifies cycle start.
- Handle sign, zero numerator, denominator zero, and 64-bit overflow.
2. **Expression calculator with parentheses**
- Parse precedence and parentheses; do not rely on `eval`.
- Practice [Basic Calculator](https://leetcode.com/problems/basic-calculator/) and [Basic Calculator II](https://leetcode.com/problems/basic-calculator-ii/).
3. **Maximum matrix path with diagonal-up, diagonal-down or right movement**
- DP over cells; clarify start/end and whether cells may be revisited.
4. **Store visit query**
- Query whether at least two distinct customers visited a store on a day.
- Hash map keyed by `(store, day)` with a set of customer IDs; discuss DB index and memory trade-offs.
5. **Twitter clone design**
- LLD entities for users, tweets and follows; HLD fan-out, queues, caching and notifications.
6. **Highest average student score**
- Group sums/counts; define floor behavior for negative values.
7. **String burst / repeated substring deletion**
- Stack of character-count pairs or streaming prefix matcher.
8. **Largest tree in a forest**
- Build parent/children map, find roots, traverse and count nodes.
9. **Longest XOR-adjacent subsequence**
- DP over values: extend state at `x ^ k`; consider value domain and constraints.
10. **Container With Most Water / Trapping Rain Water**
- Two pointers or monotonic stack; explain why each pointer movement is safe.

### 3.2 Direct LeetCode practice

Pattern | Problems

Sliding window | [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/), [At Most K Distinct](https://leetcode.com/problems/longest-substring-with-at-most-k-distinct-characters/)

Binary search | [Single Element in a Sorted Array](https://leetcode.com/problems/single-element-in-a-sorted-array/), [Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)

DP | [Unique Paths](https://leetcode.com/problems/unique-paths/), [Minimum Path Sum](https://leetcode.com/problems/minimum-path-sum/), [Coin Change](https://leetcode.com/problems/coin-change/), [Word Break](https://leetcode.com/problems/word-break/)

Graphs | [Number of Islands](https://leetcode.com/problems/number-of-islands/), [Max Area of Island](https://leetcode.com/problems/max-area-of-island/), [Snakes and Ladders](https://leetcode.com/problems/snakes-and-ladders/)

Stack / monotonic | [Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/), [Task Scheduler](https://leetcode.com/problems/task-scheduler/)

Trees | [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/)

Greedy / sorting | [Frequency of the Most Frequent Element](https://leetcode.com/problems/frequency-of-the-most-frequent-element/)

Data structure design | [LRU Cache](https://leetcode.com/problems/lru-cache/)

### 3.3 Correctness traps worth rehearsing

- Fraction conversion: remainder map must store output index, not merely seen/not-seen.
- Negative division: truncation toward zero differs from floor.
- Calculator: unary minus, whitespace, nested parentheses, integer overflow and division semantics.
- Matrix DP: topological ordering / memoization must match allowed movement; cycles arise if movement rules permit them.
- Store-visit query: “two different customers” requires distinct IDs, not event count.
- Financial values: use integer minor units or decimal types, not binary floating point for currency.

<!-- COMPANY_TAB_LLD -->
## 4. LLD / machine coding

### 4.1 E-commerce checkout and payment
**Core API**

- `createOrder(cart, idempotencyKey)`
- `initiatePayment(orderId, method)`
- `confirmPayment(providerReference)`
- `cancelOrder(orderId)`
- `refund(paymentId, amount)`
**Entities:** `User`, `Cart`, `Order`, `OrderItem`, `Payment`, `PaymentAttempt`, `Refund`, `LedgerEntry`.

**Design**

- `PaymentStrategy` for card, UPI, bank transfer and provider adapters.
- Separate payment state from order state.
- Idempotency key for charge and refund.
- Durable payment attempt record before provider call.
- Reconciliation for timeout / unknown provider outcome.
- Audit log for every money movement.

### 4.2 Stock investing platform

- User, wallet, instrument, quote, order, trade, holding and ledger.
- Market vs limit order semantics.
- Validate funds / holdings before accepting.
- Avoid negative balances through atomic reservation.
- Separate quote price from executed trade price.
- Portfolio valuation is derived; ledger is the source of truth.

### 4.3 TTL cache

- Map key -> value + expiry.
- Lazy expiry on read; optional min-heap / timing wheel for cleanup.
- Define whether updating key refreshes TTL.
- Handle stale heap records using version numbers.
- Capacity eviction policy separate from TTL expiry.
- Concurrent access: lock granularity and cleanup race.

### 4.4 Expense sharing

- Equal, exact and percentage splits.
- Validate split totals.
- Maintain ledger of owed amounts.
- Debt simplification is an optimization; preserve original expense records for audit.
- Use integer minor units and deterministic remainder allocation.

### 4.5 Rate limiter
Compare fixed window, sliding log, sliding counter, token bucket and leaky bucket. Discuss per-user and per-resource configuration, distributed atomicity, burst semantics and clock drift.

<!-- COMPANY_TAB_BEHAVIORAL -->
## 7. Behavioral and project discussion
Prepare examples for:

- A subtle correctness bug you found.
- A latency or throughput improvement with before/after numbers.
- A trade-off between delivery speed and auditability.
- Handling a production incident with incomplete information.
- A disagreement about design or prioritization.
- Learning an unfamiliar business domain quickly.
Explain your personal contribution precisely. Avoid describing team output as if you individually built every component.

<!-- COMPANY_TAB_OTHER -->
**Scope:** Bengaluru / India software engineering roles around Associate / mid-level. Title-to-experience mapping varies by division and team.

> Public candidate experiences are anecdotal. Finance technology roles differ significantly: low-latency trading, risk, data platforms, internal tools and web applications do not share one universal interview loop.

## 1. What to expect
A Bengaluru Associate candidate report from 2025 described an OA, four technical rounds and a hiring-manager round. The technical rounds included fraction-to-decimal conversion with recurring decimals, a calculator with parentheses and precedence, a constrained matrix path DP, a store-visit query data structure and Twitter-like system design. Other candidate reports describe trapping rain water, collision simulation, singleton discussion and utility-bill payment design.

Likely evaluation themes:

- Strong coding fundamentals and time/space complexity.
- Correctness, edge cases and numerical precision.
- DSA under time pressure.
- LLD / API design and practical system design.
- Project ownership, communication and business context.
- For trading / core systems roles: C++, concurrency, latency, memory, networking and performance.

## 2. Interview loop

Stage | Possible format | What to demonstrate

OA | HackerRank / coding platform | Correctness and complexity

Live coding | CoderPad / shared editor | Working code, tests, edge cases

Technical rounds | DSA + role-specific fundamentals | Clear reasoning and implementation

Design | LLD, HLD or hybrid | API, data model, consistency, scaling

HM / leadership | Project and behavioral | Ownership, judgment, communication

Some candidate reports mention repeated DSA rounds; others include a system-design-heavy Superday. Confirm the actual loop and language expectations with the recruiter.

## 5. HLD: finance-oriented design

### 5.1 Low-latency order matching engine
**Functional requirements**

- Accept limit / market orders, cancel and replace.
- Match by price-time priority.
- Publish trades and market data.
- Recover after process crash without losing accepted orders.
**Core design**

- Single-writer sequencer per instrument or partition.
- Order book: ordered price levels; FIFO queue per price.
- Append-only write-ahead log before acknowledging durable acceptance.
- Deterministic event replay to rebuild book.
- Separate market-data fan-out from matching critical path.
- Risk checks and pre-trade limits before matching.
- Backpressure and overload policy must be explicit.
**Trade-offs**

- Single-writer simplifies determinism and lock contention but limits per-partition throughput.
- Partitioning by instrument allows parallelism but cross-instrument atomicity becomes difficult.
- In-memory book gives low latency; WAL and snapshots provide recovery.
- Avoid network calls or blocking logging in the matching hot path.

### 5.2 Financial ledger and settlement

- Double-entry accounting: every transaction has balanced debit and credit entries.
- Immutable journal; corrections are compensating entries, not silent edits.
- Idempotency keys and unique external references.
- ACID transaction for journal posting.
- Reconciliation against bank / provider statements.
- Settlement lifecycle and pending vs posted balances.
- Explain why eventual consistency is acceptable for dashboards but not for authoritative balance mutation.

### 5.3 Market data ingestion

- FIX / WebSocket / vendor feed ingestion.
- Validate sequence numbers and detect gaps.
- Partition by instrument; preserve ordering per key.
- Normalize events and publish to downstream consumers.
- Redis / in-memory cache for latest quote; durable historical store for analytics.
- Backpressure, replay, stale quote handling and market-open surge.

### 5.4 Twitter / notification system
A reported GS interview included a Twitter-style design:

- Follow graph, tweet store, timeline service.
- Fan-out-on-write for normal users; fan-out-on-read or hybrid for celebrities.
- Queue-based fan-out and cache hot timelines.
- Push notifications are asynchronous and best-effort; feed correctness must not depend on notification delivery.

## 6. Role-specific core fundamentals

### C++ / systems / trading

- Object lifetime, RAII, move semantics, copy elision, smart pointers.
- STL complexity and iterator invalidation.
- Memory layout, cache locality, false sharing.
- Mutex vs atomic, acquire/release, condition variables, lock-free trade-offs.
- Thread pools, producer-consumer, deadlocks and lock ordering.
- TCP vs UDP, latency, packet loss, buffering, TLS.
- Profiling, allocation reduction, p99 latency and throughput measurement.

### Java / backend

- HashMap internals, equals/hashCode, concurrency primitives.
- JVM memory, GC trade-offs, thread pools.
- Spring DI, transactions, JPA query behavior.
- SQL indexes, isolation and deadlocks.

### Finance domain

- Market vs limit order.
- Bid/ask, spread, liquidity, partial fill.
- Settlement, reconciliation, corporate actions.
- Decimal precision, rounding, auditability and access control.

## 8. Reliable resources and candidate reports

- Candidate report: [Goldman Sachs Associate Bengaluru, Aug 2025 — detailed questions](https://leetcode.com/discuss/post/7239858/goldman-sachs-interview-experience-assoc-btc7/)
- Candidate report: [Associate interview experience, Bengaluru](https://interviewexperiences.in/experience/goldman-sachs/goldman-sachs-interview-experience-associate-august-2025-bangalore)
- Goldman Sachs: [India Engineering Careers](https://www.goldmansachs.com/worldwide/india/engineering-careers) — company-stated focus includes scalable systems and low-latency infrastructure.
- Goldman Sachs: [Engineering legacy-system modernization](https://www.goldmansachs.com/careers/blog/engineering-at-gs-overcoming-challenge-of-legacy-systems) — declarative transformations, streaming platforms, replay and operational tooling.
- Goldman Sachs: [Engineering C++ systems career story](https://www.goldmansachs.com/careers/blog/engineering-at-gs-a-boomerang-story) — Core Trading and low-latency platform context.

## 9. Recommended preparation order

1. Arrays, strings, sliding window, binary search, stack, graph and DP.
2. Implement fraction-to-decimal and calculator from scratch.
3. Build a payment service with idempotency and ledger.
4. Design matching engine, ledger and market-data pipeline.
5. Revise C++ concurrency / performance or Java backend topics according to the job description.
6. Prepare project deep dive and behavioral stories.

## 10. Interview-day checklist

- Clarify numeric limits and rounding semantics.
- Use safe integer widths and avoid floating-point currency.
- Write executable code and test boundary cases.
- Explain invariants, recovery and auditability.
- Ask which business domain and technology stack the team uses.
