---
title: Time Needed to Inform All Employees
order: 64
subsection: BFS and Level Order
difficulty: Medium
leetcode: https://leetcode.com/problems/time-needed-to-inform-all-employees/
tags: [dsa, cpp, trees, n-ary-tree, dfs]
---

# LeetCode 1376 — Time Needed to Inform All Employees

**LeetCode:** [Time Needed to Inform All Employees](https://leetcode.com/problems/time-needed-to-inform-all-employees/)

## Problem

A company has `n` employees with IDs `0` to `n - 1`. The head of the company is `headID`. Each employee `i` has one direct manager `manager[i]` (`manager[headID] = -1`) and needs `informTime[i]` minutes to inform all of their direct subordinates simultaneously. Return the **number of minutes** needed to inform all employees.

**Example:**
```text
Input:  n = 6, headID = 2, manager = {2, 2, -1, 2, 2, 2}, informTime = {0, 0, 1, 0, 0, 0}
Output: 1
Explanation: Head 2 informs all 5 direct subordinates simultaneously in 1 minute.
```

---

## Optimal Approach: N-ary Reporting Tree Construction + Weighted Root-to-Leaf Max-Path DFS

### 1. Core Intuition

The `manager` array defines a directed **N-ary tree** rooted at `headID` where edge weight out of node `u` is `informTime[u]`. Because a manager informs all direct subordinates in parallel, the total time to inform the entire organization equals the **maximum weighted root-to-leaf path sum**:
1. Build `vector<vector<int>> subordinates(n)` for every `i != headID` (`subordinates[manager[i]].push_back(i)`).
2. Run DFS from `headID`:
   $$\text{dfs}(u) = \text{informTime}[u] + \max_{v \in \text{subordinates}[u]} \text{dfs}(v)$$
   *(Base case: when `subordinates[u]` is empty, `dfs(u)` returns `0` since leaves inform nobody.)*

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    int dfs(int u, const vector<vector<int>>& subordinates,
            const vector<int>& informTime) {
        if (subordinates[u].empty()) return 0;

        int maxChildTime = 0;
        for (int v : subordinates[u]) {
            maxChildTime = max(maxChildTime, dfs(v, subordinates, informTime));
        }
        return informTime[u] + maxChildTime;
    }

public:
    int numOfMinutes(int n, int headID, vector<int>& manager,
                     vector<int>& informTime) {
        vector<vector<int>> subordinates(n);
        for (int i = 0; i < n; ++i) {
            if (manager[i] != -1) {
                subordinates[manager[i]].push_back(i);
            }
        }

        return dfs(headID, subordinates, informTime);
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 7, headID = 6, manager = {1, 2, 3, 4, 5, 6, -1}, informTime = {0, 6, 5, 4, 3, 2, 1}`

- Linear reporting chain `6 -> 5 -> 4 -> 3 -> 2 -> 1 -> 0`:
- `dfs(0) = 0`, `dfs(1) = 6`, `dfs(2) = 11`, `dfs(3) = 15`, `dfs(4) = 18`, `dfs(5) = 20`, `dfs(6) = 1 + 20 = 21`.

**Final Output:** `21`

### 4. Why This Works

Every employee has a unique manager, guaranteeing the reporting graph is a strict tree (no cycles and no shared paths), so DFS requires no `visited` array.

### 5. Important Edge Cases

- **Single employee (`n = 1, headID = 0, manager = {-1}, informTime = {0}`):** `subordinates[0]` is empty, returning `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Builds `subordinates` in $O(n)$ and visits each of the $n$ employees once in DFS. |
| **Space** | $O(n)$ | Adjacency vector `subordinates` and recursion stack of size $O(n)$. |

> **Interview Pattern:** N-ary Parent-Array Tree + Max Weighted Path (`informTime[u] + max(dfs(v))`).
That completes Batch 4 (Files 49–64: Patterns 7 & 8 — Tree DP & Distance K / Burning Tree / Graph Mapping) of Trees_Master_Guide.pdf (06-trees/). Say next to generate Batch 5 (Files 65–76: Patterns 9 & 10 — Tree Views, Structural Transformations & Tries).
