---
title: Find Median from Data Stream – LeetCode 295 (Hard)
order: 3
subsection: DSA
---

# Find Median from Data Stream – LeetCode 295 (Hard)

* **LeetCode Link:** [LeetCode 295 – Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Dual Heaps for Running Median
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, Goldman Sachs

---

## 1. Problem Statement
The **median** is the middle value in an ordered integer list. If the size of the list is **even**, there is no middle value, and the median is the **mean of the two middle values**.

Implement the `MedianFinder` class:
* `MedianFinder()` initializes the `MedianFinder` object.
* `void addNum(int num)` adds the integer `num` from the data stream to the data structure.
* `double findMedian()` returns the **median of all elements so far**. Answers within `10^-5` of the actual answer will be accepted.

---

## 2. Key Intuition: Partition Stream into Sorted Lower Half (`maxHeap`) and Upper Half (`minHeap`)

Maintain two heaps:
1. `lowHeap` (**max-heap**): holds the **smaller half** of numbers (`lowHeap.top()` is the largest number in the lower half).
2. `highHeap` (**min-heap**): holds the **larger half** of numbers (`highHeap.top()` is the smallest number in the upper half).

### Two Invariants After Every `addNum(num)`
1. **Ordering invariant:** `lowHeap.top() <= highHeap.top()` (whenever both are non-empty).
2. **Size invariant:** `lowHeap.size() == highHeap.size()` **or** `lowHeap.size() == highHeap.size() + 1` (at most `1` extra element in `lowHeap`).

### Insertion Rule (`addNum(num)`)
1. Push `num` into `lowHeap`, then move `lowHeap.top()` into `highHeap` (`highHeap.push(lowHeap.top()); lowHeap.pop();`) so `num` is routed through the lower half's boundary first.
2. If `highHeap.size() > lowHeap.size()`, rebalance by moving `highHeap.top()` back to `lowHeap` (`lowHeap.push(highHeap.top()); highHeap.pop();`).

### Median Lookup (`findMedian()`)
* If `lowHeap.size() > highHeap.size()`: return `static_cast<double>(lowHeap.top())`.
* Else (`lowHeap.size() == highHeap.size()`): return `(static_cast<double>(lowHeap.top()) + highHeap.top()) / 2.0`.

---

## 3. Detailed Step-by-Step Walkthrough

* `addNum(1)`: `low = [1], high = []` $\to$ median `1.0`.
* `addNum(2)`: push `2` to `low` (`[2, 1]`), pop `2` to `high` (`[2]`); sizes `1 == 1` $\to$ median `(1 + 2) / 2.0 = 1.5`.
* `addNum(3)`: push `3` to `low` (`[3, 1]`), pop `3` to `high` (`[2, 3]`); `high.size() (2) > low.size() (1)` so pop `2` from `high` to `low` (`low = [2, 1]`, `high = [3]`). `low.size() == 2 > high.size() == 1` $\to$ median **`2.0`**.

---

## 4. C++ Solution ($O(\log N)$ `addNum`, $O(1)$ `findMedian`, $O(N)$ Space)

```cpp
#include <queue>
#include <vector>
using namespace std;

class MedianFinder {
private:
    priority_queue<int> lowHeap;                                // Max-heap: lower half
    priority_queue<int, vector<int>, greater<int>> highHeap;    // Min-heap: upper half

public:
    MedianFinder() {}

    void addNum(int num) {
        lowHeap.push(num);

        // Route largest of lower half into upper half to preserve ordering invariant
        highHeap.push(lowHeap.top());
        lowHeap.pop();

        // Maintain `lowHeap.size() >= highHeap.size()` with at most `+1` difference
        if (highHeap.size() > lowHeap.size()) {
            lowHeap.push(highHeap.top());
            highHeap.pop();
        }
    }

    double findMedian() const {
        if (lowHeap.size() > highHeap.size()) {
            return static_cast<double>(lowHeap.top());
        }
        return (static_cast<double>(lowHeap.top()) + highHeap.top()) / 2.0;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(\log N)$ per addNum() call (at most two heap pushes and two pops); $O(1)$ per findMedian() call.

**Space Complexity:** $O(N)$ — stores all N elements across lowHeap and highHeap.

## 6. Common Mistakes to Avoid

Integer division (lowHeap.top() + highHeap.top()) / 2: Truncates fractional .5 medians and can overflow int before division; always cast to double first.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you handle a sliding window median of size k (LeetCode 480)?

**A:** Use two heaps with lazy deletion (an unordered_map<int, int> delayed counting expired elements) and track valid element counts on each side so the window stays balanced in $O(N \log k)$ time.
---

Reply **`next`** for the next batch of **Heaps / K-Way Merge** guides (**Kth Largest Element in an Array (LC 215)**, **Task Scheduler (LC 621)**, **Reorganize String (LC 767)**, and **Meeting Rooms II (LC 253)**)!
