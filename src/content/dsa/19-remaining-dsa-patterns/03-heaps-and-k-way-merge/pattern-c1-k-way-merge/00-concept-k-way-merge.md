---
title: Section C – Pattern C1: K-Way Merge & Min-Heap Selection — Concept Guide
order: 1
subsection: DSA
---

# Section C – Pattern C1: K-Way Merge & Min-Heap Selection — Concept Guide

* **Section:** Section C – Heaps / K-Way Merge
* **Pattern:** Pattern C1 – K-Way Merge & Min-Heap Selection
* **Priority:** **P1 – Must Do** (6 High-Yield Questions)
* **Target Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Databricks, Stripe
* **Key Data Structure:** `std::priority_queue` (min-heap or max-heap) + index/iterator tuples

---

## 1. Core Concept & Intuition

Whenever you must **merge `K` sorted sequences** or **extract the `k`-th smallest / lexicographically smallest / tightest-window element** across `K` sorted streams without materializing all $O(N \cdot K)$ combinations:
* A **min-heap of size at most `K`** tracks the **current candidate frontier**—one active element from each of up to `K` streams/lists.
* At every step, popping the minimum element from the min-heap gives the **globally next smallest item** among all unconsumed candidates, and advancing along that item's own stream pushes **only one** immediate successor (`O(log K)` per step).

### Why `O(log K)` Instead of `O(log N)`?
If there are `K` lists of length `M` each (`N = K * M` total elements), a min-heap holds at most `K` entries at any instant—so each push/pop costs $O(\log K)$ rather than $O(\log(K \cdot M))$.

---

## 2. Standard C++ Templates

### Template 1: Min-Heap Comparator (`std::greater` / Custom Struct)
```cpp
#include <queue>
#include <vector>
using namespace std;

struct HeapItem {
    int val;
    int listIdx;
    int elemIdx;

    bool operator>(const HeapItem& other) const {
        return val > other.val; // Min-heap orders smallest `val` on top
    }
};

using MinHeap = priority_queue<HeapItem, vector<HeapItem>, greater<HeapItem>>;
// Template 2: K-Way Frontier Loop
MinHeap minHeap;
for (int k = 0; k < numLists; ++k) {
    if (!lists[k].empty()) {
        minHeap.push({lists[k][0], k, 0});
    }
}

while (!minHeap.empty()) {
    HeapItem cur = minHeap.top();
    minHeap.pop();

    // Process `cur.val`...

    if (cur.elemIdx + 1 < static_cast<int>(lists[cur.listIdx].size())) {
        int nextIdx = cur.elemIdx + 1;
        minHeap.push({lists[cur.listIdx][nextIdx], cur.listIdx, nextIdx});
    }
}

```

## 3. Master Problem Checklist (Pattern C1)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Merge k Sorted Lists | LC 23 | Hard | Min-heap of list heads (ListNode*) splicing into dummy tail |
| 2 | Kth Smallest Element in a Sorted Matrix | LC 378 | Medium | Row-wise min-heap of min(k, n) rows (or binary search on value range) |
| 3 | Find K Pairs with Smallest Sums | LC 373 | Medium | Min-heap advancing (i, j + 1) from (i, 0) seeds |
| 4 | Smallest Range Covering Elements from K Lists | LC 632 | Hard | Min-heap + live currentMax across all K lists to minimize max - min |
| 5 | Ugly Number II | LC 264 | Medium | Multi-pointer / min-heap generating multiples of 2, 3, 5 in sorted order |
| 6 | Super Ugly Number | LC 313 | Medium | Generalized K-prime min-heap / pointer frontier |

## 4. Common Pitfalls & Interview Tips

- **Avoiding duplicate (i, j) pair pushes in sorted-pair problems:** Only seed (i, 0) for i in 0 .. min(k, m) - 1, and from a popped pair (i, j) push only (i, j + 1)—never also (i + 1, j) from multiple parents
- **Using long long for sums/differences when inputs approach bounds:** Prevents overflow during heap comparisons or range comparisons (maxVal - minVal)

---
