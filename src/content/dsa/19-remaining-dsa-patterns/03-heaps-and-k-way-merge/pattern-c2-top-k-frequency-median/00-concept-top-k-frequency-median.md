---
title: Section C – Pattern C2: Top-K, Frequency & Running Median Heaps — Concept Guide
order: 1
subsection: DSA
---

# Section C – Pattern C2: Top-K, Frequency & Running Median Heaps — Concept Guide

* **Section:** Section C – Heaps / K-Way Merge
* **Pattern:** Pattern C2 – Top-K, Frequency & Running Median Heaps
* **Priority:** **P1 – Must Do** (6 High-Yield Questions)
* **Target Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, Stripe
* **Key Data Structure:** Bounded Min-Heap / Max-Heap (`std::priority_queue`) + Dual Balanced Heaps

---

## 1. Core Concept & Intuition

Heaps excel whenever you need **order statistics** (`k`-th largest/smallest, top-`k` most frequent, or dynamic **median**) without sorting all $N$ items every time:

1. **Top-`K` Largest / Most Frequent (`O(N log K)`):**
   * Maintain a **min-heap of size at most `K`** (`top()` is the **smallest** among the current top-`K` candidates).
   * Push each candidate; whenever `heap.size() > k`, `pop()` the weakest candidate in the top-`K` set. At the end, the heap holds the exact top `K` elements!
2. **Running Median via Two Heaps (`O(log N)` insert, `O(1)` median):**
   * `lowHeap` (**max-heap**): stores the **smaller half** of numbers (`top()` is the largest element in the lower half).
   * `highHeap` (**min-heap**): stores the **larger half** of numbers (`top()` is the smallest element in the upper half).
   * Keep sizes balanced (`lowHeap.size() == highHeap.size()` or `lowHeap.size() == highHeap.size() + 1`) and every element in `lowHeap` `<=` every element in `highHeap`.

---

## 2. Standard C++ Templates

### Bounded Top-K Min-Heap
```cpp
#include <queue>
#include <vector>
#include <utility>
using namespace std;

// Example: {frequency, value} min-heap keeping top `k` highest frequencies
priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> minHeap;
// Dual Heaps for Running Median
priority_queue<int> lowHeap;                                   // Max-heap (lower half)
priority_queue<int, vector<int>, greater<int>> highHeap;       // Min-heap (upper half)

```

## 3. Master Problem Checklist (Pattern C2)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Top K Frequent Elements | LC 347 | Medium | Frequency map + bounded min-heap of size k (or bucket sort in $O(N)$) |
| 2 | Find Median from Data Stream | LC 295 | Hard | Max-heap (low) + min-heap (high) with size invariant |
| 3 | Kth Largest Element in an Array | LC 215 | Medium | Min-heap of size k (or Quickselect average $O(N)$) |
| 4 | Task Scheduler | LC 621 | Medium | Max-heap of task counts + cooldown queue / greedy idle math |
| 5 | Reorganize String | LC 767 | Medium | Max-heap by remaining frequency; alternate highest-count characters |
| 6 | Meeting Rooms II | LC 253 | Medium | Sort intervals by start time + min-heap of active end times |

## 4. Common Pitfalls & Interview Tips

Using a max-heap of size N instead of a min-heap of size k for Top-K largest: A min-heap of size k uses $O(K)$ space instead of $O(N)$ and evicts irrelevant small elements immediately.
---
