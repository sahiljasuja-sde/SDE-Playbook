---
title: "Q16: Median Finder from Streaming Data"
order: 2116
difficulty: Medium
tags: [lld, cpp, data-structures, heaps, priority-queue, streaming, median]
subsection: "LLD - Data Structures and Storage"
---

# Q16: Median Finder from Streaming Data

A **Median Finder from Streaming Data** computes the running median in **$O(1)$** query time and **$O(\log N)$** insertion time by maintaining two heaps: a **max-heap** (`lowerHalf`) for the smaller half of numbers and a **min-heap** (`upperHalf`) for the larger half, keeping their sizes balanced within at most `1` element.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a data structure that continuously receives a stream of integers and computes the current median of all elements received so far in O(1) query time.

### 2. Basic Requirements
1. Support `addNum(int num)` to insert a streaming integer cleanly.
2. Support `findMedian()` returning the current median as `double` in **$O(1)$** time.
3. Maintain heap size invariant: `lowerHalf.size() >= upperHalf.size()` and `lowerHalf.size() - upperHalf.size() <= 1`.
4. Handle odd and even total counts accurately, as well as negative numbers and duplicates.
5. Throw or guard clearly if `findMedian()` is called when no elements have been inserted yet.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `MedianFinder` | Encapsulates `lowerHalf` (max-heap), `upperHalf` (min-heap), heap-rebalancing logic, and median calculation |

### 4. Concepts from Your Roadmap
- **Dual Priority Queues:** Splitting values around the median lets top elements of both heaps give immediate access to the middle value(s).
- **Heap Invariants & Rebalancing:** Every `addNum()` restores both value ordering (`max(lowerHalf) <= min(upperHalf)`) and size balance (`diff <= 1`).

### 5. Your First Task (Before Coding)
1. Why do we put the smaller half in a **max-heap** and the larger half in a **min-heap** rather than two min-heaps?
2. After pushing a new element into `lowerHalf`, why do we push `lowerHalf.top()` into `upperHalf` before rebalancing?
3. When the total count is odd vs. even, which heap elements determine the median?
4. How do we handle duplicate values in the stream (e.g., `[5, 5, 5, 5]`)?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Dual-Heap Split Design

```text
Stream of ints ──► addNum(x)
                    ├── lowerHalf (max-heap): [ ... smaller half, max at top ]
                    └── upperHalf (min-heap): [ min at top, larger half ... ]

findMedian():
  - If lowerHalf.size() > upperHalf.size() ──► lowerHalf.top()
  - Else                                   ──► (lowerHalf.top() + upperHalf.top()) / 2.0
```

### 2. Complete C++17 Implementation

```cpp
#include <functional>
#include <iostream>
#include <queue>
#include <stdexcept>
#include <vector>

using namespace std;

class MedianFinder {
private:
    priority_queue<int> lowerHalf; // max-heap for lower half
    priority_queue<int, vector<int>, greater<int>> upperHalf; // min-heap for upper half

    void rebalance() {
        if (lowerHalf.size() > upperHalf.size() + 1) {
            upperHalf.push(lowerHalf.top());
            lowerHalf.pop();
        } else if (upperHalf.size() > lowerHalf.size()) {
            lowerHalf.push(upperHalf.top());
            upperHalf.pop();
        }
    }

public:
    void addNum(int num) {
        if (lowerHalf.empty() || num <= lowerHalf.top()) {
            lowerHalf.push(num);
        } else {
            upperHalf.push(num);
        }
        rebalance();
    }

    double findMedian() const {
        if (lowerHalf.empty() && upperHalf.empty()) {
            throw logic_error("Cannot compute median of an empty stream.");
        }
        if (lowerHalf.size() > upperHalf.size()) {
            return static_cast<double>(lowerHalf.top());
        }
        return (static_cast<double>(lowerHalf.top()) + static_cast<double>(upperHalf.top())) / 2.0;
    }

    size_t size() const {
        return lowerHalf.size() + upperHalf.size();
    }
};

// ---------- Demo ----------

int main() {
    MedianFinder mf;
    mf.addNum(12);
    cout << "Median after 12: " << mf.findMedian() << "\n"; // 12.0
    mf.addNum(4);
    cout << "Median after 4: " << mf.findMedian() << "\n";  // 8.0
    mf.addNum(5);
    cout << "Median after 5: " << mf.findMedian() << "\n";  // 5.0
    mf.addNum(3);
    cout << "Median after 3: " << mf.findMedian() << "\n";  // 4.5
    return 0;
}
```

**Output:**
```text
Median after 12: 12
Median after 4: 8
Median after 5: 5
Median after 3: 4.5
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Step-by-Step Walkthrough of `addNum()` and `rebalance()`
- **`addNum(num)`:** If `lowerHalf` is empty or `num <= lowerHalf.top()`, `num` belongs in the lower partition (`lowerHalf`); otherwise it goes to `upperHalf`. Notice this preserves the value invariant that every element in `lowerHalf` is $\le$ every element in `upperHalf`.
- **`rebalance()`:** We allow `lowerHalf` to hold at most 1 extra element over `upperHalf` (`lowerHalf.size() == upperHalf.size() + 1` when total count is odd, or `==` when even). If `lowerHalf` grows too large, its top moves to `upperHalf`; if `upperHalf` has more elements than `lowerHalf`, its smallest element moves to `lowerHalf`.
- **`findMedian()`:** Casts operands to `double` before averaging so two large `int`s never overflow an intermediate `int` sum (`a + b`).

### 2. Complexity Table
- `addNum()`: **$O(\log N)$** heap push/pop where $N$ is total stream elements.
- `findMedian()`: **$O(1)$** time; total space is **$O(N)$** across both heaps.

### 3. Limitations & Improvements
- Plain `MedianFinder` is single-threaded and keeps all stream elements in memory. For concurrent callers, guard `addNum()` and `findMedian()` with a `std::mutex`; for bounded recent history or approximate percentiles, see the follow-ups below.

---

## Part 4: Revision Strategy & Interview Tips
- **State Both Invariants Up Front:** Value order (`lowerHalf` max $\le$ `upperHalf` min) and size balance (`0` or `1` difference).
- **Avoid `(a + b) / 2` Integer Overflow:** Always cast to `double` (or compute `a + (b - a) / 2.0`).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you support finding the median over only a fixed sliding window of size $K$?
**Answer:** Use two heaps or indexed multisets (`std::multiset`) plus lazy deletion (`unordered_map<int, int> delayed` counting expired elements) and prune expired top elements whenever they reach a heap top.

### Follow-Up 2: How do you estimate percentile metrics (e.g., p99, p90) in sub-linear space?
**Answer:** Use a **T-Digest** or quantile sketch / bucketed histogram over value ranges so p90/p99 queries stay within fixed memory instead of storing every event.

### Follow-Up 3: How do you handle high-throughput concurrent insertions?
**Answer:** Guard `MedianFinder` methods with a `std::mutex` (`std::lock_guard<std::mutex>`) or batch updates into an ingestion buffer flushed into the heaps.

### Follow-Up 4: What if `num` is inserted into `lowerHalf` when `lowerHalf.top()` is larger than `upperHalf.top()`?
**Answer:** Because `addNum()` routes `num > lowerHalf.top()` to `upperHalf` and `rebalance()` only transfers boundary tops (`lowerHalf.top()` or `upperHalf.top()`), the cross-heap ordering invariant stays intact.

### Follow-Up 5: How do you compute the exact median when stream count is even and values are around `INT_MAX`?
**Answer:** Compute `static_cast<double>(lowerHalf.top()) + (static_cast<double>(upperHalf.top()) - static_cast<double>(lowerHalf.top())) / 2.0` to avoid overflow.

### Follow-Up 6: How do you reset the stream state?
**Answer:** Swap both heaps with empty `priority_queue` instances (`lowerHalf = {}; upperHalf = {};`).

### Follow-Up 7: Why is a sorted `std::vector` slower for `addNum()`?
**Answer:** Inserting into a sorted vector shifts elements in $O(N)$ time, whereas heap operations take $O(\log N)$.

### Follow-Up 8: How do you support `int64_t` (`long long`) streams?
**Answer:** Template or change `int` to `long long` across both `priority_queue` definitions.
