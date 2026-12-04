---
title: Find Median from Data Stream
order: 72
subsection: "Heaps & Intervals"
difficulty: Hard
leetcode: https://leetcode.com/problems/find-median-from-data-stream/
tags: [dsa, cpp, faang-160, heap, priority-queue, design, data-stream]
---

# LeetCode 295 — Find Median from Data Stream

**LeetCode:** [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)

## Problem

Design a data structure `MedianFinder` that supports adding integers from a continuous data stream and querying the **median** of all elements so far:
- `void addNum(int num)` adds the integer `num` to the data structure.
- `double findMedian()` returns the median of all elements so far.

**Example:**
```text
Input:  addNum(1), addNum(2), findMedian(), addNum(3), findMedian()
Output: 1.5, 2.0
Explanation: Two balanced heaps expose the middle element(s) at their tops in O(1) time.
```

---

## Optimal Approach: Balanced Dual-Heap Partition (`lowerMaxHeap` + `upperMinHeap`)

### 1. Core Intuition

Split the sorted stream down the middle into two halves:
- `lower` (**Max-Heap**): stores the smaller half of numbers, exposing the largest element of the lower half at `lower.top()`.
- `upper` (**Min-Heap**): stores the larger half of numbers, exposing the smallest element of the upper half at `upper.top()`.

Maintain two invariants after every `addNum(num)`:
1. **Order invariant:** Every element in `lower <=` every element in `upper`.
2. **Size invariant:** `lower.size() == upper.size()` (even count) or `lower.size() == upper.size() + 1` (odd count).

**3-Step Rebalance on `addNum(num)`:**
1. Push `num` into `lower`.
2. Promote `lower.top()` to `upper` (`upper.push(lower.top()); lower.pop();`) so no element in `lower` exceeds `upper.top()`.
3. If `upper.size() > lower.size()`, move `upper.top()` back to `lower` (`lower.push(upper.top()); upper.pop();`).

### 2. Optimal C++ Solution

```cpp
#include <functional>
#include <queue>
#include <vector>
using namespace std;

class MedianFinder {
    priority_queue<int> lower;                            // Max-heap for smaller half
    priority_queue<int, vector<int>, greater<int>> upper; // Min-heap for larger half

public:
    MedianFinder() = default;

    void addNum(int num) {
        lower.push(num);
        upper.push(lower.top());
        lower.pop();

        if (upper.size() > lower.size()) {
            lower.push(upper.top());
            upper.pop();
        }
    }

    double findMedian() {
        if (lower.size() > upper.size()) {
            return static_cast<double>(lower.top());
        }
        return (static_cast<double>(lower.top()) + upper.top()) / 2.0;
    }
};
```

### 3. Detailed Dry Run

- `addNum(1)`: `lower = [1] -> []`, `upper = [1]`, `upper.size() > lower.size()` $\rightarrow$ `lower = [1], upper = []`.
- `addNum(2)`: `lower = [2, 1] -> [1]`, `upper = [2]` $\rightarrow$ `lower = [1], upper = [2]`.
- `findMedian()`: sizes equal (`1 == 1`) $\rightarrow$ `(1.0 + 2.0) / 2.0 = 1.5`.
- `addNum(3)`: `lower = [3, 1] -> [1]`, `upper = [2, 3]`, `upper.size() > lower.size()` $\rightarrow$ `lower = [2, 1], upper = [3]`.
- `findMedian()`: `lower.size() > upper.size()` $\rightarrow$ returns `lower.top() = 2.0`.

### 4. Why This Works

Routing every incoming number through `lower` and bouncing the max into `upper` before rebalancing sizes enforces both order and size invariants in 3 lines without any `if (num <= lower.top())` branching.

### 5. Important Edge Cases & Follow-Ups

- **Negative values and duplicates (`-1, -2, -2`):** Handled seamlessly without overflow (`static_cast<double>` before adding `lower.top() + upper.top()` prevents `INT_MAX` overflow).
- **Follow-up — Numbers bounded in `[0, 100]`:** Replace heaps with a 101-bucket frequency array (`int freq[101]`) and cumulative count walk in $O(1)$ `addNum` and $O(100) = O(1)$ `findMedian`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ `addNum`, $O(1)$ `findMedian` | Each insertion executes at most 3 heap operations; median reads top element(s) directly. |
| **Space** | $O(n)$ | Stores all $n$ stream elements across `lower` and `upper`. |

> **Interview Pattern:** Dual-Heap Median Partition (`lower` Max-Heap + `upper` Min-Heap). Core primitive for Sliding Window Median (LC 480) and IPO (LC 502).
