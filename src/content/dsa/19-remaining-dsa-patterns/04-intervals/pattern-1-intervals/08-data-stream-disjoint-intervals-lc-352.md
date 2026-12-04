---
title: Data Stream as Disjoint Intervals – LeetCode 352 (Hard)
order: 9
subsection: DSA
---

# Data Stream as Disjoint Intervals – LeetCode 352 (Hard)

* **LeetCode Link:** [LeetCode 352 – Data Stream as Disjoint Intervals](https://leetcode.com/problems/data-stream-as-disjoint-intervals/)
* **Section & Pattern:** Pattern 1 – Intervals | Ordered Map (`std::map`) Dynamic Interval Merging
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Uber

---

## 1. Problem Statement
Given a data stream input of non-negative integers `a_1, a_2, ..., a_n`, **summarize the numbers seen so far as a list of disjoint intervals** `[start_i, end_i]`.

Implement the `SummaryRanges` class:
* `SummaryRanges()` initializes the object with an empty stream.
* `void addNum(int value)` adds the integer `value` to the stream.
* `vector<vector<int>> getIntervals()` returns a summary of the integers in the stream currently as a list of **disjoint intervals** sorted by `start_i`.

---

## 2. Key Intuition: `std::map<int, int>` (`start -> end`) + Neighbor Merging

Store disjoint intervals in `std::map<int, int> intervals` mapping **`start -> end`** (kept sorted by `start`):
When `addNum(val)` is called:
1. Find the first entry with key `> val` using `auto rightIt = intervals.upper_bound(val);`.
2. Let `leftIt` be the entry immediately before `rightIt` (if `rightIt != intervals.begin()`, `leftIt = prev(rightIt)`):
   * **Already covered:** If `leftIt` exists and `leftIt->first <= val && val <= leftIt->second`, `val` is already inside an existing interval $\to$ **return immediately**!
   * Check whether `val` **extends/touches** `leftIt` (`touchesLeft = (leftIt != intervals.end() && leftIt->second + 1 == val)`) and/or **extends/touches** `rightIt` (`touchesRight = (rightIt != intervals.end() && rightIt->first - 1 == val)`):
     * **Both `touchesLeft` and `touchesRight`:** Bridge them into one interval `[leftIt->first, rightIt->second]` and erase `rightIt`!
     * **Only `touchesLeft`:** Extend `leftIt->second = val;`!
     * **Only `touchesRight`:** Insert `[val, rightIt->second]` and erase `rightIt`!
     * **Neither:** Insert new singleton interval `intervals[val] = val;`!

---

## 3. Detailed Step-by-Step Walkthrough

* `addNum(1)`: `intervals` becomes `{1: 1}`.
* `addNum(3)`: `rightIt` is `end()`, `leftIt` is `{1: 1}` (`1 + 1 != 3`) $\to$ insert `{3: 3}`. Map: `{1: 1, 3: 3}`.
* `addNum(2)`: `rightIt` is `{3: 3}` (`3 - 1 == 2`, `touchesRight`), `leftIt` is `{1: 1}` (`1 + 1 == 2`, `touchesLeft`) $\to$ bridge to `{1: 3}` and erase `{3: 3}`. Map: `{1: 3}`.

---

## 4. C++ Solution ($O(\log N)$ `addNum`, $O(N)$ `getIntervals`)

```cpp
#include <map>
#include <vector>
#include <iterator>
using namespace std;

class SummaryRanges {
private:
    map<int, int> intervals; // Maps interval `start` -> `end` for disjoint intervals

public:
    SummaryRanges() {}

    void addNum(int value) {
        auto rightIt = intervals.upper_bound(value);
        auto leftIt = (rightIt == intervals.begin()) ? intervals.end() : prev(rightIt);

        // If `value` already falls inside `leftIt`
        if (leftIt != intervals.end() && leftIt->first <= value && value <= leftIt->second) {
            return;
        }

        bool touchesLeft = (leftIt != intervals.end() && leftIt->second + 1 == value);
        bool touchesRight = (rightIt != intervals.end() && rightIt->first - 1 == value);

        if (touchesLeft && touchesRight) {
            leftIt->second = rightIt->second;
            intervals.erase(rightIt);
        } else if (touchesLeft) {
            leftIt->second = value;
        } else if (touchesRight) {
            int mergedEnd = rightIt->second;
            intervals.erase(rightIt);
            intervals[value] = mergedEnd;
        } else {
            intervals[value] = value;
        }
    }

    vector<vector<int>> getIntervals() const {
        vector<vector<int>> ans;
        ans.reserve(intervals.size());
        for (const auto& [start, end] : intervals) {
            ans.push_back({start, end});
        }
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(\log N)$ per addNum() call where $N$ is the number of disjoint intervals; $O(N)$ per getIntervals() call to serialize the map.

**Space Complexity:** $O(N)$ to store the disjoint intervals in std::map.

## 6. Common Mistakes to Avoid

- **Invalidating rightIt before reading rightIt->second when touchesRight is true:** Save int mergedEnd = rightIt->second; before calling intervals.erase(rightIt);.

## 7. Interview Follow-Ups & Q&A

**Q:**
- **Why use std:** :map (start -> end) instead of std::set<vector<int>>?

**A:**
- **In std:** :map<int, int>, upper_bound(value) directly locates the first interval starting strictly after value, and prev(rightIt) gives the immediate preceding interval in $O(\log N)$ without needing custom comparator tricks

---

That completes **Pattern 1: Intervals**! Reply **`next`** to start **Pattern 3: K-Way Merge** (and note we already built the full **Heaps / K-Way Merge** guides earlier—I can either link/re-present or provide the exact K-Way Merge files from your cheat sheet including **Kth Smallest Number in Multiplication Table (LC 668)** and **Merge Sorted Array (LC 88)**, followed by **Pattern 4: Bit Manipulation**, **Pattern 5: Greedy Algorithms**, and **Pattern 6: Backtracking**!).
