---
title: Minimum Interval to Include Each Query
order: 140
subsection: "Intervals"
difficulty: Hard
leetcode: https://leetcode.com/problems/minimum-interval-to-include-each-query/
tags: [dsa, cpp, faang-160, intervals, heap, sorting, line-sweep]
---

# LeetCode 1851 — Minimum Interval to Include Each Query

**LeetCode:** [Minimum Interval to Include Each Query](https://leetcode.com/problems/minimum-interval-to-include-each-query/)

## Problem

You are given a 2D integer array `intervals`, where `intervals[i] = [left_i, right_i]` describes the $i$-th interval starting at `left_i` and ending at `right_i` (**inclusive**), with size `right_i - left_i + 1`. You are also given an integer array `queries`. The answer to the $j$-th query is the **size of the smallest interval** `i` such that `left_i <= queries[j] <= right_i` (or `-1` if no such interval exists). Return an array containing the answers to the queries.

**Example:**
```text
Input:  intervals = {{1, 4}, {2, 4}, {3, 6}, {4, 4}}, queries = {2, 3, 4, 5}
Output: {3, 3, 1, 4}
Explanation: Query 2 -> {2,4} (size 3); Query 3 -> {2,4} (size 3); Query 4 -> {4,4} (size 1); Query 5 -> {3,6} (size 4).
```

---

## Optimal Approach: Offline Query Sorting + Lazy-Deletion Min-Heap Line Sweep

### 1. Core Intuition

Processing queries in sorted ascending order turns interval inclusion into a monotonic **left-to-right line sweep**:
1. Sort `intervals` ascending by start time `left_i`.
2. Pair each query with its original index `{queries[j], j}` and sort ascending by query position `q`.
3. Maintain a Min-Heap `priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq` storing `{intervalSize, rightEndpoint}` (ordered by smallest `intervalSize` first).
4. For each sorted query `{q, origIdx}`:
   - **Activate started intervals:** While `idx < m && intervals[idx][0] <= q`, push `{intervals[idx][1] - intervals[idx][0] + 1, intervals[idx][1]}` into `pq` and advance `++idx`.
   - **Evict expired intervals:** While `!pq.empty() && pq.top().second < q`, pop `pq` (since `q` only increases, an interval ending before `q` can never cover `q` or any future query!).
   - Record `ans[origIdx] = pq.empty() ? -1 : pq.top().first`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> minInterval(vector<vector<int>>& intervals, vector<int>& queries) {
        sort(intervals.begin(), intervals.end());

        int qCount = static_cast<int>(queries.size());
        vector<pair<int, int>> sortedQueries(qCount);
        for (int i = 0; i < qCount; ++i) {
            sortedQueries[i] = {queries[i], i};
        }
        sort(sortedQueries.begin(), sortedQueries.end());

        using Entry = pair<int, int>; // {length, rightEndpoint}
        priority_queue<Entry, vector<Entry>, greater<Entry>> pq;

        vector<int> ans(qCount, -1);
        int m = static_cast<int>(intervals.size());
        int idx = 0;

        for (auto [q, origIdx] : sortedQueries) {
            while (idx < m && intervals[idx][0] <= q) {
                int len = intervals[idx][1] - intervals[idx][0] + 1;
                pq.emplace(len, intervals[idx][1]);
                ++idx;
            }

            while (!pq.empty() && pq.top().second < q) {
                pq.pop();
            }

            if (!pq.empty()) {
                ans[origIdx] = pq.top().first;
            }
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `intervals = {{1, 4}, {2, 4}, {3, 6}, {4, 4}}`, `queries = {2, 3, 4, 5}`

- `q = 2`: pushes `{4, 4}` (`[1,4]`) and `{3, 4}` (`[2,4]`). Top is `{3, 4}` $\rightarrow$ `ans[0] = 3`.
- `q = 3`: pushes `{4, 6}` (`[3,6]`). Top is still `{3, 4}` $\rightarrow$ `ans[1] = 3`.
- `q = 4`: pushes `{1, 4}` (`[4,4]`). Top is `{1, 4}` $\rightarrow$ `ans[2] = 1`.
- `q = 5`: pops `{1, 4}`, `{3, 4}`, and `{4, 4}` (`4 < 5`). Remaining top is `{4, 6}` $\rightarrow$ `ans[3] = 4`.

**Final Output:** `{3, 3, 1, 4}`

### 4. Why This Works

Each of the $m$ intervals is pushed into `pq` at most once and popped at most once across all $q$ queries, and lazy expiration guarantees `pq.top()` always covers `q` with minimum length.

### 5. Important Edge Cases & Follow-Ups

- **Single-point interval (`[4, 4]` covering `q = 4`):** `len = 4 - 4 + 1 = 1`, `4 <= 4` activates it and `4 < 4` is `false` so it stays valid for `q = 4`.
- **Query falling inside a gap between intervals:** All prior intervals expire (`right < q`) and future intervals have `left > q`, leaving `pq` empty and recording `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \log N + Q \log Q)$ | Sorting $N$ intervals and $Q$ queries, plus at most $N$ heap insertions/pops of cost $O(\log N)$. |
| **Space** | $O(N + Q)$ | Heap stores at most $N$ intervals; `sortedQueries` and `ans` store $Q$ entries. |

> **Interview Pattern:** Offline Query Reordering + Active Min-Heap Sweep (`push when left <= q`, `pop while right < q`). Classic paradigm whenever queries can be answered out of order.
