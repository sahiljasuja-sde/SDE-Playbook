---
title: "Microsoft Software Engineer Interview Preparation (2026)"
order: 312
---

<!-- COMPANY_TAB_DSA -->
## 4. DSA: core practice set

### 4.1 Candidate-reported examples and mappings

- Weighted grid shortest path: Dijkstra / 0-1 BFS depending on edge weights; clarify movement and cost.
- Number of Islands: [Number of Islands](https://leetcode.com/problems/number-of-islands/).
- Contains Duplicate II variant: [Contains Duplicate II](https://leetcode.com/problems/contains-duplicate-ii/).
- Edit distance: [Edit Distance](https://leetcode.com/problems/edit-distance/).
- Cheapest Flights Within K Stops: [Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/).
- Single-threaded CPU scheduling: [Single-Threaded CPU](https://leetcode.com/problems/single-threaded-cpu/).
- Min Stack: [Min Stack](https://leetcode.com/problems/min-stack/).
- Reverse Nodes in k-Group: [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/).
- Median from Data Stream: [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/).
- MaxStack: [Max Stack](https://leetcode.com/problems/max-stack/).

### 4.2 High-value patterns

Pattern | Practice

BFS / multi-source BFS | [Rotting Oranges](https://leetcode.com/problems/rotting-oranges/), [01 Matrix](https://leetcode.com/problems/01-matrix/)

Dijkstra | [Network Delay Time](https://leetcode.com/problems/network-delay-time/)

Topological sort | [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)

DP | [Edit Distance](https://leetcode.com/problems/edit-distance/), [Minimum Difficulty of a Job Schedule](https://leetcode.com/problems/minimum-difficulty-of-a-job-schedule/)

Monotonic stack | [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/)

Heap scheduling | [Single-Threaded CPU](https://leetcode.com/problems/single-threaded-cpu/)

Trees | [Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/), [Binary Tree Maximum Path Sum](https://leetcode.com/problems/binary-tree-maximum-path-sum/)

Graphs | [Is Graph Bipartite?](https://leetcode.com/problems/is-graph-bipartite/), [Shortest Cycle in a Graph](https://leetcode.com/problems/shortest-cycle-in-a-graph/)

Sliding window | [Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

Cache | [LRU Cache](https://leetcode.com/problems/lru-cache/)

### 4.3 How to present a DSA solution

1. Restate input, output and constraints.
2. Ask about duplicates, empty input, negative values and overflow.
3. Give brute force and its complexity.
4. Identify the optimization pattern and justify it.
5. Implement cleanly in C++.
6. Dry-run a normal case and at least two edge cases.
7. State complexity and limitations.

<!-- COMPANY_TAB_LLD -->
## 5. LLD / machine coding

### 5.1 Rate limiter — reported prompt
**Requirements**

- Configure limits by API / user / tenant.
- Support different windows and quotas.
- Allow combined policies across multiple APIs.
- Define burst behavior and retry response.
**Design**

- `RateLimiter` interface.
- `RateLimitPolicy` containing key dimensions, algorithm, limit and duration.
- Strategy implementations: fixed window, sliding log, sliding counter, token bucket.
- `KeyBuilder` for user/API/tenant composite identity.
- Storage interface for local or distributed counters.
**Follow-ups**

- Two API endpoints share one quota.
- One user has multiple policies.
- Multiple app instances must enforce a global limit.
- Clock moves backward.
- Redis unavailable: fail-open or fail-closed?
- Atomicity: Lua script / transaction / compare-and-set.

### 5.2 Distributed LRU cache

- Local cache: hash map + doubly linked list, O(1) get/put.
- Distributed version: key partitioning, cache nodes, replication, eviction policy per shard.
- Define consistency semantics and whether LRU is global or per-shard.
- Handle node failure, hot keys, cache stampede, TTL and invalidation.
- Test concurrent get/put/evict and capacity boundary.

### 5.3 Elevator system

- `Elevator`, `ElevatorController`, `Request`, `Floor`, `Direction`, `Door`.
- Separate scheduling policy from elevator state.
- Define feasibility: capacity, direction, existing stops, maximum delay.
- Handle concurrent hall and cabin requests.
- Discuss SCAN / LOOK-like scheduling, starvation and fairness.
- Unit-test state transitions and scheduling independently.

### 5.4 Transaction filtering system
A candidate report described filtering transactions by customer ID and date range, with thread-safe access.

- Immutable `Transaction` record.
- Repository indexed by customer and timestamp.
- Query API with validated range and pagination.
- Add mutex / reader-writer lock only around shared mutable state.
- For larger scale, move filtering to database indexes and partitioning.
- Test concurrent inserts and queries; define snapshot consistency.

### 5.5 Job scheduler

- Job state machine, worker capabilities, bounded queue.
- Strategy for worker selection.
- Lease / heartbeat for crashed workers.
- Retry, timeout, cancellation and idempotent execution.
- Avoid holding scheduler lock while running user task.

### 5.6 Logging framework

- Bounded producer-consumer queue.
- Sequence IDs and severity.
- Async sink workers.
- Backpressure policy and durability acknowledgment semantics.
- Rotation, flush, shutdown and dropped-log metrics.

<!-- COMPANY_TAB_BEHAVIORAL -->
## 8. Behavioral / AA round
Microsoft publicly emphasizes problem solving, adaptability, customer perspective, design, coding and testing. Prepare examples that demonstrate:

- Growth after technical feedback.
- Customer impact, not just code shipped.
- Disagreement handled constructively.
- Collaboration across teams.
- Owning a production issue end-to-end.
- A design decision and its trade-offs.
- A time you changed your mind based on evidence.
For every story, quantify impact and distinguish your contribution from the team's.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

**Scope:** India mid-level software engineering roles. Level mapping and interview loops vary by org and team.

> Important correction: AI-assisted LLD should not be treated as a standard Microsoft interview round. Microsoft's public guidance emphasizes problem solving, design, coding and testing. AI-related evaluation may exist for particular roles, but do not assume it is universal.

## 1. What Microsoft publicly says it evaluates
Microsoft's technical-interview guidance explicitly calls out:

- Problem solving: clarify ambiguity, plan before implementation and manage time.
- Design: build or extend platforms and systems.
- Coding: clean, concise, bug-free executable code in a language you know.
- Testing: test your own solution, edge cases, boundaries, security and stress behavior.
- Technical excellence: algorithms, system design, distributed systems, networking and role-specific depth.
This is more reliable than claims that every candidate receives an identical four-round loop.

## 2. Candidate-reported interview patterns
Recent India candidate reports describe variations including:

- OA followed by three technical rounds and an AA round.
- DSA + LLD combinations.
- Rate limiter, vending machine, parking lot, elevator, distributed cache and transaction-filtering LLD.
- HLD prompts such as distributed key-value store, leaderboard and cloud logging.
- Project deep dives and behavioral / growth mindset discussion.
A Bengaluru SDE-II report from 2026 described a weighted-grid shortest-path problem, vending machine or parking lot LLD, distributed key-value store HLD and an AA round. Another report described rate limiter LLD and leaderboard HLD. A Hyderabad L61 report described stack / Factory questions and distributed LRU cache design with tests.

## 3. Interview process: prepare for a flexible loop

Round | Potential content | Preparation

OA / screening | Arrays, strings, DP, graphs | Timed coding and edge cases

DSA | Medium / hard algorithmic problems | Explain brute force, optimize, test

LLD | Object modeling and executable code | SOLID, state, strategy, concurrency

HLD | Distributed systems / architecture | Sharding, replication, caching, reliability

AA / HM | Project deep dive, problem solving, behavior | Trade-offs, ownership, customer impact

Microsoft's official guidance says the process varies by role. Do not overfit to one candidate's exact sequence.

## 6. HLD: likely design areas

### 6.1 Distributed key-value store
**Requirements:** get, put, delete, TTL, high availability, scale-out, durability.

**Architecture**

- Client/router -> consistent hash ring / partition map -> storage nodes.
- Replication factor N; quorum reads/writes if appropriate.
- WAL + memtable + SSTable / LSM-tree storage.
- Compaction and tombstones.
- Membership / metadata service.
- Rebalancing on node addition/removal.
**Trade-offs**

- Strong consistency vs availability during partitions.
- Read repair / hinted handoff / anti-entropy.
- Hot-key mitigation.
- Consistent hashing reduces movement but does not solve uneven key popularity.
- Define durability acknowledgment: memory, local disk or replicated quorum.

### 6.2 Leaderboard

- APIs: submit score, get rank, top N, user rank.
- Store score and tie-break metadata.
- Redis sorted set for fast ranking / top-N, durable DB for persistence.
- Partition by game / season; global rank across partitions requires merge or coordinated index.
- Handle score updates, cheating, late events and reset.
- Clarify whether rank is dense, competition or ordinal.

### 6.3 Cloud logging system

- Agent / SDK ingestion -> gateway -> durable event stream -> processors -> hot search store + cold object storage.
- Tenant isolation, quotas, schema evolution and PII redaction.
- Query by time range, service, severity, trace ID.
- Retention tiers and lifecycle policies.
- Backpressure and ingestion durability.
- Metrics: ingest lag, dropped events, query latency, storage cost.

### 6.4 Microsoft Teams / collaborative editing

- WebSocket gateway, presence service, conversation/message service, notification fan-out.
- For document collaboration: operational transformation or CRDT; define conflict semantics.
- Persist operation log and snapshots.
- Reconnect and replay missed operations.
- Multi-region availability and user presence expiry.

### 6.5 Design a rate limiter / notification service
These are useful bridge prompts: LLD class design first, then HLD distribution, persistence, scaling and failure handling.

## 7. Concurrency, OS and networking

### C++ concurrency

- Data race vs race condition.
- Mutex, shared mutex, condition variable, semaphore, atomic.
- Acquire/release and happens-before.
- Deadlock conditions and lock ordering.
- False sharing, contention, thread pool sizing.
- Object lifetime while another thread holds a pointer/reference.
- Avoid returning references to protected mutable state after releasing lock.

### Operating systems

- Process vs thread, virtual memory, stack vs heap.
- Context switching and scheduling.
- Page faults, mmap, file descriptors.
- User vs kernel mode.
- Blocking vs non-blocking I/O.

### Networking

- TCP handshake, retransmission, congestion control.
- HTTP/1.1 vs HTTP/2 vs HTTP/3.
- REST vs gRPC.
- TLS handshake and certificate validation.
- WebSocket vs SSE vs long polling.
- DNS and load balancing.

### Databases / distributed systems

- Indexes, B-tree, query plan, transactions.
- Isolation levels and anomalies.
- Replication lag, sharding, consistent hashing.
- CAP and quorum.
- Idempotency, retries, outbox pattern.
- Cache invalidation and stampede prevention.

## 9. Official resources and candidate reports

- Microsoft: [Technical interviewing guidance](https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing.html) — authoritative overview of problem solving, design, coding, testing and technical areas.
- Microsoft Learn: [Service resilience in Microsoft Teams](https://learn.microsoft.com/en-us/compliance/assurance/assurance-service-resilience-microsoft-teams) — active/active regional architecture and resilience concepts.
- Candidate report: [Microsoft SDE-2 Bengaluru, 2026](https://leetcode.com/discuss/post/7769548/microsoft-interview-experience-sde-2-l61-xdc2/)
- Candidate report: [Microsoft SDE-2 Noida, Dec 2025 interview](https://leetcode.com/discuss/post/7498667/microsoft-sde-2-interview-experience-noi-9ck3/)
- Candidate report: [Microsoft L61 Hyderabad](https://leetcode.com/discuss/post/7541629/interview-experience-microsoft-sde-2l61-qvanx/)
- Candidate report: [Microsoft transaction filtering and cloud logging](https://www.linkedin.com/posts/ankur-dhawan01_sde1-sde2-sde3-activity-7348330003530489857-7v_o)

## 10. Recommended preparation order

1. DSA: graphs, DP, heaps, monotonic stacks, binary search and trees.
2. Implement LRU, rate limiter and transaction filtering in C++.
3. Implement elevator or job scheduler with unit tests and concurrency discussion.
4. Design distributed KV store, leaderboard and cloud logging.
5. Revise OS, networking, DBMS and C++ concurrency.
6. Prepare project deep dive and behavioral stories.

## 11. Interview-day checklist

- Clarify semantics and constraints before coding.
- Use your strongest language; Microsoft says candidates should code in a language they know.
- Write real code, not pseudocode.
- Test edge cases and explain what you tested.
- Discuss security, reliability and performance where relevant.
- Do not assume an AI-assisted round or to
