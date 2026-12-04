---
title: My Calendar I
order: 51
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/my-calendar-i/
tags: [dsa, cpp, ordered-map, binary-search, intervals]
---

# LeetCode 729 — My Calendar I

**LeetCode:** [My Calendar I](https://leetcode.com/problems/my-calendar-i/)

## Problem

Implement a `MyCalendar` class to store half-open time intervals `[startTime, endTime)`. `book(startTime, endTime)` adds the event and returns `true` if it does **not** cause a double booking (non-empty intersection with any existing event); otherwise returns `false`.

**Example:**
```text
Input:  book(10, 20), book(15, 25), book(20, 30)
Output: true, false, true
Explanation: [15, 25) overlaps [10, 20), whereas [20, 30) touches at 20 without overlapping.
```

---

## Optimal Approach: Sorted Interval Tree Map (`std::map<int, int>`) + `lower_bound`

### 1. Core Intuition

Keep all accepted disjoint intervals sorted by start time in `map<int, int> booked` (`start -> end`):
1. Query `auto nextIt = booked.lower_bound(startTime)` (the first existing interval starting at or after `startTime`).
2. **Check right neighbor:** If `nextIt != booked.end() && nextIt->first < endTime`, the new interval runs into `nextIt`—return `false`.
3. **Check left neighbor:** If `nextIt != booked.begin()`, step backward `auto prevIt = prev(nextIt)`. If `prevIt->second > startTime`, `prevIt` spills past `startTime`—return `false`.
4. Otherwise, insert `booked[startTime] = endTime` and return `true`.

### 2. Optimal C++ Solution

```cpp
#include <iterator>
#include <map>
using namespace std;

class MyCalendar {
    map<int, int> booked;  // startTime -> endTime (disjoint intervals)

public:
    MyCalendar() = default;

    bool book(int startTime, int endTime) {
        auto nextIt = booked.lower_bound(startTime);

        // Overlaps with the next interval starting at or after startTime
        if (nextIt != booked.end() && nextIt->first < endTime) {
            return false;
        }

        // Overlaps with the immediately preceding interval
        if (nextIt != booked.begin() && prev(nextIt)->second > startTime) {
            return false;
        }

        booked[startTime] = endTime;
        return true;
    }
};
```

### 3. Detailed Dry Run

- `book(10, 20)`: `booked` empty $\rightarrow$ insert `[10, 20)` $\rightarrow$ `true`.
- `book(15, 25)`: `lower_bound(15)` is `end()`; `prev` is `[10, 20)` whose `end (20) > 15` $\rightarrow$ `false`.
- `book(20, 30)`: `lower_bound(20)` is `end()`; `prev` is `[10, 20)` whose `end (20) == 20` (not `> 20`) $\rightarrow$ insert `[20, 30)` $\rightarrow$ `true`.

### 4. Why This Works

Because all stored intervals are mutually disjoint, a candidate interval overlaps *any* interval in the calendar **if and only if** it overlaps its immediate predecessor or immediate successor in sorted start-time order.

### 5. Important Edge Cases

- **Exact duplicate start time (`book(10, 15)` after `book(10, 20)`):** `lower_bound(10)` returns `[10, 20)` itself, and `10 < 15` immediately rejects it.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ per `book` | Balanced Red-Black Tree `lower_bound` and insertion (`O(n log n)` total for `n` calls). |
| **Space** | $O(n)$ | Stores up to `n` accepted intervals. |

> **Interview Pattern:** Sorted Disjoint Interval Map (`std::map` + `lower_bound`). Always check `nextIt->first < end` and `prev(nextIt)->second > start` to validate non-overlapping insertion in $O(\log n)$.
