---
title: "Google Software Engineer Interview Preparation (2026)"
order: 311
---

<!-- COMPANY_TAB_DSA -->
## Tab 1: Data Structures & Algorithms (DSA)

### Direct LeetCode Practice Problems
* [Sum of Distances in Tree](https://leetcode.com/problems/sum-of-distances-in-tree/description/) *(Re-rooting tree DP)*
* [Lowest Common Ancestor of a Binary Tree](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/description/)

### Frequently Asked Google Algorithmic & Data-Structure Problems
1. **Minimum Time to Reach All Targets:** Multi-source BFS on a grid with obstacles to find the earliest time all target cells are reached (`-1` if any target is unreachable).
2. **Restore Astronaut Transmission:** Decode nested `count[section]` strings using stack or recursive descent.
3. **Help Article Suggestions:** Connected components / Union-Find over related articles; rank up to `k` suggestions by `(helpfulnessScore desc, articleId asc)`.
4. **Group Buddy Strings:** Canonicalize equal-length strings by cyclic character-difference patterns while preserving group first-seen order and within-group order.
5. **Shortest Word Tile Group:** Minimum-length contiguous substring/window containing all required characters (including multiplicities) of a target word.
6. **Advertisement Score Delay:** Max-heap / priority selection of highest-scoring eligible ad that decrements score by `1` after serving and enforces a cooldown so the same ad isn't served on two consecutive requests.
7. **Route Handler Matching:** Match parameterized URL paths (e.g., `/users/:id/posts`), preferring more static segments first and earlier registration order on ties.
8. **Alternating Color Binary Tree Nodes:** Determine which nodes can root a binary tree with strictly alternating colors by level; follow-up computes minimum recolorings to make at least one root valid.
9. **Longest Repeated Activity Pattern:** Longest substring appearing at least twice in a string (binary search + rolling hash / suffix structures).
10. **Subset Sum Equal to K & Total Number of Ways to Decode a Message:** Classic 1D/2D dynamic programming with zero/invalid-segment edge cases.
11. **Maximum Weekend Market Earnings & Maximum Score from Non-Adjacent Tiles:** Tree DP (independent set with neighbor penalty) and linear/circular non-adjacent DP.
12. **Minimum Suspension Strength:** Minimum maximum-edge-weight path on a grid (binary search + BFS/DFS or Dijkstra).
13. **Longest Learning Progression:** Longest subsequence in chronological order where each subsequent step increases difficulty by `+1` (`dp[x] = dp[x - 1] + 1`).
14. **Periodic Table Word Ways:** Count ways to segment/partition a string into valid element symbols (case-insensitive DP / memoized recursion).
15. **Chess Players Rank:** Topological ordering / reachability in a tournament DAG to identify players whose exact rank $1 \dots n$ is uniquely determined.
16. **Minimum Piano Hand Lifts:** Greedy/DP partitioning notes so each hand span covers `[min_pos, max_pos]` with `max_pos - min_pos <= k`.
17. **Count String Prefixes on Tree Paths:** Trie + DFS over simple tree paths counting occurrences of each prefix of string `s`.
18. **Most Used Airport Rest Pod:** Min-heap of available pod IDs + min-heap of occupied pods by release time (similar to meeting rooms / server allocation).
19. **Valid Course Order with Prerequisites & Can All Factory Machines Start:** Topological sort and cycle detection.
20. **Detect First Timed Out Job from Logs:** Track `START` and `END` timestamps per job ID and report the first job violating `timeoutThreshold`.
21. **Count Visible People in Queue with Taller Observer Rule:** Monotonic stack / visibility counting both left and right.
22. **Maximum Sum Subarray with Equal First and Last Elements:** Prefix sums + first occurrence index map per element value.
23. **Minimum Strokes to Paint Fence:** Greedy/divide-and-conquer horizontal vs. vertical strokes over bar heights.
24. **Detect Squares Rotated along the XY Plane:** Given a stream of 2D points, count squares (including rotated orientations) having a query point as a vertex.
25. **Sum of All Good Arithmetic Sequences:** Contiguous arithmetic subarrays with common difference `+1` or `-1` (count and sum of subarrays in `O(n)`).
26. **Equal Sum Subsets with K Changes:** Partition sum DP and bounded $\pm 1$ adjustments.
27. **Undirected Graph Path Queries (`|arr[i] - arr[j]| <= diff`):** Sorting/DSU or graph connectivity queries.
28. **Array Range Update Queries / Router Reachability & Shutdown Collisions / First Bad Version / Logger Rate Limiter (10s window) / Longest Path Grid (Row 1 to Last Row) / Merge Working Hour Intervals / Days When Everyone Is Free / Unpainted Segment Sizes / Checkpoint Interpolation Distance Error / Min CPUs for Tasks / Leaf Domain Score Rollup / Place Nth Rook / Most Active Chat Users / BookShelf Manager With Bookmarks / RLE With Index Lookup.**

---

<!-- COMPANY_TAB_LLD -->
## Tab 2: Low-Level Design (LLD)

* **Design a Rate Limiter (*Strategy Pattern*):** Fixed-window and sliding-window counter strategies per resource.
* **Design Logger Message Printer / Windowed Rate Limiter:** Thread-safe timestamped rate/deduplication state.
* **Design Route Matcher / Autocomplete / Cache / Scheduler Components:** Clean separation of data structures, concurrency guards, and extensible matching/eviction policies.

---

<!-- COMPANY_TAB_BEHAVIORAL -->
## Tab 4: Googleyness & Collaboration

* Highlight comfort with ambiguity, structured root-cause analysis, seeking diverse viewpoints, and building reusable abstractions that elevate the whole team.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

## Interview Loop & Process Overview
* **Core Rounds:**
  1. **Coding / DSA Rounds (Typically 2–3 rounds):** Emphasize problem decomposition, clear invariant reasoning, clean modular code, dry-running edge cases, and time/space complexity analysis.
  2. **System Design (HLD — for L4/SDE-2 and above):** Focus on data flow, storage/indexing choices, consistency/availability trade-offs, backpressure, observability, and failure modes.
  3. **Googleyness & Leadership:** Collaboration, navigating ambiguity, ethical/user-first judgment, and inclusive team execution.

---

## Tab 3: High-Level Design (HLD)

* **Design Distributed Rate Limiter / Quota & Traffic Control Service:** Low-latency atomic counters, regional sync vs. local approximation, fail-open vs. fail-closed trade-offs.
* **Design Real-Time Event/Log Processing & Monitoring Pipeline:** High-throughput ingestion, windowing/aggregation, late-arriving data handling, and alerting.
* **Design Large-Scale Search / Autocomplete / Hierarchical Metadata Service:** Sharding, read replicas, caching layers, index updates, and tail-latency (`p99`) mitigation.

---
