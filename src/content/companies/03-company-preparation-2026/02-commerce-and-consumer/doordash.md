---
title: "DoorDash Software Engineer Interview Preparation (2026)"
order: 410
---

<!-- COMPANY_TAB_DSA -->
## 3. DSA: reported problems and high-value practice

### 3.1 Candidate-reported / directly mapped problems

Topic / reported prompt | Practice link | Core technique

Nearest Dasher / nearest DashMart on a grid | [Walls and Gates](https://leetcode.com/problems/walls-and-gates/), [01 Matrix](https://leetcode.com/problems/01-matrix/) | Multi-source BFS

All equally-near locations | [Shortest Path in Binary Matrix](https://leetcode.com/problems/shortest-path-in-binary-matrix/) | BFS distance layers

Connected customer regions covered by Dashers | [Count Sub Islands](https://leetcode.com/problems/count-sub-islands/) | DFS/BFS component validation

Longest increasing path in a matrix | [Longest Increasing Path in a Matrix](https://leetcode.com/problems/longest-increasing-path-in-a-matrix/) | DFS + memoization / topo sort

Longest common pickup sequence | [Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) | 2D DP

Max calories under budget, unlimited item reuse | [Coin Change II](https://leetcode.com/problems/coin-change-ii/), [Unbounded Knapsack pattern](https://www.geeksforgeeks.org/unbounded-knapsack-repetition-items-allowed/) | Unbounded knapsack

Binary tree maximum path | [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/) | Tree DP

Basic calculator / expression evaluation | [Basic Calculator II](https://leetcode.com/problems/basic-calculator-ii/), [Basic Calculator](https://leetcode.com/problems/basic-calculator/) | Parsing, precedence, stack

Randomized set | [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/) | Array + hash map

Palindromic substrings | [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/) | Expand around center

Next greater element | [Next Greater Element III](https://leetcode.com/problems/next-greater-element-iii/) | Monotonic stack / next permutation

Partition with bounded max-min difference | [Partition Array Such That Maximum Difference Is K](https://leetcode.com/problems/partition-array-such-that-maximum-difference-is-k/) | Sorting + greedy

One swap to make strings equal | [Check if One String Swap Can Make Strings Equal](https://leetcode.com/problems/check-if-one-string-swap-can-make-strings-equal/) | Mismatch counting

The links are canonical practice mappings. The exact wording, constraints and follow-ups in an interview may differ.

### 3.2 Additional DoorDash-shaped practice

1. **Nearest DashMart for many queries**
- Single query: BFS from query cell until first reachable store.
- Many queries: multi-source BFS from all stores once, then answer each query in O(1).
- Discuss blocked roads, unreachable cells, tie-breaking and rectangular grids.
2. **Which DashMart serves the most customers?**
- Compute nearest-store ownership with multi-source BFS.
- Define tie policy explicitly: split credit, deterministic store ID, or mark ambiguous.
- Count customers per store; explain weighted demand vs customer count.
3. **Dasher assignment**
- Start with nearest eligible Dasher.
- Extend with capacity, vehicle type, batching, delivery deadlines, fairness, stale GPS and reassignment.
4. **Order lifecycle**
- Model legal transitions; reject duplicate or out-of-order events.
- Add idempotency key and event version to handle retries/out-of-order delivery.
5. **Menu tree diff**
- Compare stable IDs, not display names.
- Return added, deleted and changed nodes; define whether child changes make parent “changed”.
6. **Repeated removal / scheduling problems**
- Clarify whether removals are simultaneous or sequential.
- Use linked list + heap only when adjacency changes and priority ordering require both.

### 3.3 DSA execution checklist

- State brute force first, then optimize.
- Explain why BFS is correct for unweighted shortest paths; use Dijkstra for weighted edges.
- For multi-source BFS, initialize every source at distance zero.
- Define whether diagonals are allowed and whether blocked cells are traversable.
- Test empty input, one cell, no source, multiple equal-distance sources, disconnected regions and large dimensions.
- In C++, watch integer overflow, reference invalidation, recursion depth and accidental O(RC × queries) repeated work.

<!-- COMPANY_TAB_LLD -->
## 4. Code Craft / LLD / machine coding

### 4.1 Dasher payout service — practical specification
**Core entities**

- `DeliveryActivity`: event ID, Dasher ID, order ID, event type, event timestamp, metadata.
- `PayComponent`: base pay, distance pay, wait bonus, peak pay, batch bonus, adjustment.
- `Payout`: Dasher, service date, currency, components, total, calculation version.
- `PayoutService`: ingest events, validate lifecycle, calculate payout, query statement.
**Required behavior**

1. Accept activity events in arbitrary arrival order but calculate from event time.
2. Deduplicate by event ID.
3. Do not pay twice for duplicate `DELIVERED` events.
4. Handle cancellation and reassignment.
5. Define day boundary and timezone.
6. Return an auditable breakdown, not just a total.
**Follow-ups:** late-arriving event, corrected event, overlapping delivery windows, multi-order batch, concurrent updates, recalculation after policy change, money representation (integer cents / decimal), immutable payout history.

### 4.2 Workflow automation / refund engine
Use a state machine:
`OPEN -> PREPARING -> PICKED_UP -> DELIVERED`, with cancellation/refund branches.

Keep policy separate from workflow:

- `RefundPolicy::calculate(order, issue, context)`
- `OrderRepository`
- `EventHandler`
- `NotificationPublisher`
Tests must cover exact threshold boundaries, duplicate events, post-closure updates, cancellation before/after preparation, partial refund and retry after publisher failure.

### 4.3 Debugging exercise method

1. Read the entry point and data model before editing.
2. Run the smallest reproducer.
3. Write down expected vs actual state.
4. Trace one request end-to-end.
5. Fix the root cause with the smallest safe change.
6. Add a regression test.
7. Re-run existing tests and explain remaining risks.
**Common router bugs:** incrementing index before selecting server, modulo by zero after all servers removed, stale index after vector erase, unhealthy server not skipped, duplicate server IDs, race between health check and dispatch.

### 4.4 Other practical coding exercises

- Trie restaurant search with exact search, prefix search and top-K lexicographic results.
- Gift-card split payment with atomic balance deduction and rollback on partial failure.
- Review/voting service: prevent self-votes and duplicate votes; monthly ranking; tie-breakers.
- LRU cache for Dasher assignment history.
- Notification fan-out with subscription deduplication and retry policy.
For each exercise, implement a compilable C++ version, unit tests and a short README describing invariants.

<!-- COMPANY_TAB_BEHAVIORAL -->
## 6. Behavioral and project deep dive
Prepare STAR stories for:

- A production defect you personally diagnosed.
- A design decision you changed after feedback.
- A disagreement resolved using measurements or a prototype.
- A project with measurable customer / engineering impact.
- A time you reduced operational toil.
- A failure, what you owned and what prevention you added.
For each project, be ready to draw request flow, data model, dependencies, bottlenecks, failure modes, deployment, monitoring, test strategy and one trade-off you would revisit.

<!-- COMPANY_TAB_OTHER -->
**Scope:** Backend / Software Engineer, approximately mid-level (SDE-2 / E4-like). Level names vary by org and geography.

> **Evidence labels**
> 
> 
> - **Candidate-reported:** appeared in a public candidate interview write-up. This is anecdotal, not an official question bank.
> - **Company engineering context:** based on DoorDash engineering publications.
> - **Preparation extension:** a realistic follow-up or adjacent exercise; not claimed to have been asked.
> Interview loops change by team, level, location and hiring cycle. Confirm the exact loop with the recruiter.

## 1. What the interview appears to test
Public candidate reports from 2025–2026 describe combinations of:

- Code Craft: practical, executable coding with APIs, state and edge cases.
- Debugging: read unfamiliar code, identify logic defects, fix them and explain trade-offs.
- System design: often starts with a candidate's project, then moves to a DoorDash-relevant service.
- Hiring manager / behavioral: ownership, impact, collaboration, project depth.
- Some recent reports describe AI-assisted Code Craft. Treat this as a possible team-specific round, not a universal stage.
A 2025 candidate report described an Ads Click Aggregator design, a debugging exercise with several bugs, and a Code Craft round where running correct logic mattered more than elaborate class design. A separate report described nearest-Dasher BFS, Dasher payment Code Craft and a review/voting system design.

## 2. Interview process: prepare for these possible rounds

Round | Likely evaluation | How to prepare

Recruiter / screen | Role fit, experience, communication | 90-second career summary; explain why logistics/marketplaces

Coding / Code Craft | Working implementation, correctness, edge cases | Implement APIs, state transitions, parsing, BFS/DFS, heaps

Debugging | Reading unfamiliar code, diagnosis, minimal safe fixes | Trace state, reproduce bug, add tests, avoid broad rewrites

System design | Requirements, APIs, data model, scaling, reliability | Dispatch, reviews, tracking, ads aggregation

HM / behavioral | Ownership, impact, conflict, judgment | 5–7 evidence-backed STAR stories

AI-assisted coding (reported for some loops) | Design judgment, prompt quality, code review, testing | Be able to audit generated code; do not assume AI is permitted unless recruiter confirms

## 5. HLD: design the systems DoorDash actually operates

### 5.1 Real-time dispatch and Dasher matching
**Functional requirements**

- Ingest order-ready / order-created events and Dasher GPS updates.
- Find eligible nearby Dashers.
- Rank candidates using ETA, capacity, vehicle, delivery promise, fairness and batching value.
- Reserve a Dasher, handle accept/reject/timeout and re-dispatch.
- Track state and provide customer-facing ETA.
**High-level components**

1. Order service — source of order lifecycle.
2. Location ingestion — mobile GPS updates over streaming channel.
3. Geospatial index — H3 / S2 / geohash cells to find nearby candidates.
4. Dispatch coordinator — owns assignment state and business rules.
5. Stateless compute workers — evaluate candidate sets / optimization.
6. Event bus — publish assignment, acceptance, pickup and delivery events.
7. ETA service — traffic + merchant prep + route prediction.
8. Notification gateway — push / WebSocket / polling fallback.
9. Operational store — durable order and assignment state; cache for hot active locations.
**Important design choices**

- Geospatial index narrows candidate search; it does not replace route-time estimation.
- Use a reservation lease with expiry to avoid assigning one Dasher to two orders.
- Use idempotency keys and compare-and-set / version checks for state transitions.
- Keep coordinator stateful where ownership matters; scale compute workers independently.
- Partition by market / geographic cell while accounting for boundary spillover.
- Define degraded behavior when GPS is stale, routing provider fails or workers lag.
**Metrics:** dispatch latency, assignment success rate, time-to-accept, on-time delivery, stale-location ratio, worker queue depth, duplicate assignment rate.

### 5.2 Live order tracking and ETA

- GPS ingestion -> event stream -> latest-location cache -> fan-out to customer.
- Push updates when meaningful movement occurs; throttle noisy coordinates.
- ETA combines route duration, merchant prep time, batching and traffic.
- Use sequence numbers / timestamps to reject stale location events.
- WebSocket/SSE for active session; polling fallback.
- Privacy: expose only the active delivery's necessary location and expire it after retention window.

### 5.3 Reviews and voting system

- Write path: authenticate -> validate order eligibility -> insert review -> update aggregate asynchronously.
- Vote path: unique `(review_id, user_id)` constraint prevents duplicate votes.
- Read path: cached review pages and materialized rating aggregates.
- Ranking: define time window, abuse controls, tie-breaking and eventual consistency.
- Shard by restaurant ID if a few merchants become hot; avoid one global counter key.

### 5.4 Ads click aggregation
A candidate report describes an Ads Click Aggregator design. Prepare:

- Ingest click events with event ID and timestamp.
- Deduplicate at least once delivery.
- Aggregate by campaign / advertiser / time bucket.
- Handle late events and corrections.
- Stream processing + durable raw event store + OLAP/query store.
- Explain exactly-once claims carefully: practical systems usually combine at-least-once delivery with idempotent processing and transactional checkpoints.

## 7. Company engineering resources

- DoorDash: [Next-generation real-time dispatch platform](https://careersatdoordash.com/blog/how-doordash-built-a-next-generation-real-time-dispatch-platform/) — study coordinator vs distributed compute, optimization complexity, throughput and latency.
- Candidate report: [DoorDash backend interview, Sep 2025](https://leetcode.com/discuss/post/7203153/doordash-backend-interview-experience-re-v4gu/)
- Candidate report: [DoorDash Code Craft / nearest Dasher / review system](https://leetcode.com/discuss/post/7546922/doordash-senior-engineer-details-about-c-f06u/)
- Candidate discussion: [DoorDash interview round and AI Code Craft report](https://www.reddit.com/r/InterviewDB/comments/1x46upq/doordash_swe_interview_experience_questions_phone/)

## 8. Recommended preparation order

1. Multi-source BFS, graph traversal, heaps, intervals, DP and parsing.
2. Implement payout service and order state machine in C++ with tests.
3. Debug a round-robin router and a Dasher assignment service.
4. Design dispatch, tracking, reviews and ads aggregation aloud.
5. Prepare project deep dive and behavioral stories.
6. Practice explaining correctness and trade-offs; speed alone is insufficient.

## 9. Final interview-day checklist

- Clarify constraints, scale and semantics.
- Make code runnable; test before claiming completion.
- Explain invariants and failure cases.
- Keep business rules separate from infrastructure.
- Avoid overengineering a Code Craft prompt.
- Never assume AI tools are allowed; follow the interviewer’s instructions.
