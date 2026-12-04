---
title: My Calendar I
order: 142
subsection: "Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/my-calendar-i/
tags: [dsa, cpp, faang-160, intervals, binary-search, design]
---

# LeetCode 729 — My Calendar I

**LeetCode:** [My Calendar I](https://leetcode.com/problems/my-calendar-i/)

## Problem

You are implementing a program to use as your calendar. We can add a new event if adding the event will **not cause a double booking** (two events have some non-empty intersection). The event can be represented as a pair of integers `start` and `end` that represents a booking on the **half-open interval** `[start, end)`, the range of real numbers `x` such that `start <= x < end`. Implement the `MyCalendar` class with `bool book(int start, int end)`.

**Example:**
```text
Input:  book(10, 20), book(15, 25), book(20, 30)
Output: true, false, true
Explanation: [10, 20) overlaps [15, 25) -> false; [20, 30) touches [10, 20) at half-open boundary 20 -> true.
```

---

## Optimal Approach: Balanced BST (`std::map`) `lower_bound` Neighbor Check ($O(\log N)$)

### 1. Core Intuition

Because all accepted events in the calendar are **mutually disjoint**, their `start` times strictly order them in a balanced binary search tree `map<int, int> booked` (`start -> end`). To check whether a new half-open interval `[start, end)` overlaps any existing booking in $O(\log N)$ time, we only need to inspect its **two immediate neighbors** around `start`:
1. Query `auto nextIt = booked.lower_bound(start);` (the earliest booked event starting at or after `start`).
   - **Right neighbor conflict:** If `nextIt != booked.end() && nextIt->first < end`, the next event starts before `[start, end)` finishes $\rightarrow$ return `false`.
2. Check the immediate left neighbor (`prev(nextIt)` when `nextIt != booked.begin()`):
   - **Left neighbor conflict:** If `prev(nextIt)->second > start`, the preceding event finishes after `start` begins $\rightarrow$ return `false`.
3. Otherwise, insert `booked[start] = end` and return `true`.

### 2. Optimal C++ Solution

```cpp
#include <iterator>
#include <map>
using namespace std;

class MyCalendar {
    map<int, int> booked; // start -> end for half-open [start, end)

public:
    MyCalendar() = default;

    bool book(int start, int end) {
        auto nextIt = booked.lower_bound(start);

        // Check overlap with the earliest event starting >= start
        if (nextIt != booked.end() && nextIt->first < end) {
            return false;
        }

        // Check overlap with the latest event starting < start
        if (nextIt != booked.begin() && prev(nextIt)->second > start) {
            return false;
        }

        booked.emplace(start, end);
        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `book(10, 20)`, `book(15, 25)`, `book(20, 30)`

- `book(10, 20)`: `booked` empty $\rightarrow$ inserts `{10: 20}`, returns `true`.
- `book(15, 25)`: `lower_bound(15)` returns `end()`. `prev(end())` is `{10: 20}` $\rightarrow$ `20 > 15` is `true` $\rightarrow$ returns `false`.
- `book(20, 30)`: `lower_bound(20)` returns `end()`. `prev(end())` is `{10: 20}` $\rightarrow$ `20 > 20` is `false` $\rightarrow$ inserts `{20: 30}`, returns `true`.

**Final Output:** `true, false, true`

### 4. Why This Works

In a set of non-overlapping intervals sorted by start time, no interval earlier than `prev(nextIt)` can extend past `prev(nextIt)->second`, and no interval later than `nextIt` can start before `nextIt->first`—making two $O(1)$ iterator checks after `lower_bound` complete and exact.

### 5. Important Edge Cases & Follow-Ups

- **Duplicate `start` time (`book(10, 15)` after `book(10, 20)`):** `lower_bound(10)` points directly to `{10: 20}`, and `10 < 15` triggers `false` cleanly.
- **Follow-up — Allow double bookings but reject triple bookings (My Calendar II, LC 731):** Maintain two lists/maps (`booked` and `overlaps`), or use a Boundary-Count Sweeping `map<int, int> delta` (`++delta[start]; --delta[end];`) checking running prefix sum `< 3` (which generalizes directly to $K$-booking in My Calendar III, LC 732).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log N)$ | Per `book` call ($O(N \log N)$ total across $N$ booking requests) via Red-Black Tree lookup/insert. |
| **Space** | $O(N)$ | Stores up to $N$ non-overlapping `[start, end)` entries in `std::map`. |

> **Interview Pattern:** Balanced BST Neighbor Overlap Check (`lower_bound(start)` + `prev(it)`). Standard $O(\log N)$ online interval-insertion idiom in C++.
