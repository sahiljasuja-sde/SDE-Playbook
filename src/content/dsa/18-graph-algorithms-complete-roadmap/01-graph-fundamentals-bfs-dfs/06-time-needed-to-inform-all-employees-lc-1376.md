---
title: "Time Needed to Inform All Employees – LeetCode 1376 (Medium)"
order: 1906
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Goldman Sachs]
leetcode: https://leetcode.com/problems/time-needed-to-inform-all-employees/
---
# Time Needed to Inform All Employees – LeetCode 1376 (Medium)

* **LeetCode Link:** [LeetCode 1376 – Time Needed to Inform All Employees](https://leetcode.com/problems/time-needed-to-inform-all-employees/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Graph Fundamentals (Tree / Directed Graph Traversal & Path Sum / Max) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Goldman Sachs

---

## 1. Topic Explanation: Rooted Tree Top-Down Accumulation
Every employee `i` (except `headID`, where `manager[headID] == -1`) has **exactly one** direct manager `manager[i]`. That forms a **rooted tree** directed from `manager` to `subordinate` (`adj[manager[i]].push_back(i)`).

When information starts at `headID` at time `0`:
* If manager `u` receives the news at time `elapsed[u]`, then each direct subordinate `v` receives the news at time `elapsed[u] + informTime[u]`.
* Because all subordinates of `u` are informed in parallel once `u` knows, the total time for the entire organization is the **maximum arrival time** over all employees (i.e., the maximum weighted root-to-leaf path sum).

---

## 2. Problem Explanation
A company has `n` employees with unique IDs from `0` to `n - 1`. The `headID` is the leader of the company.

* `manager[i]` is the direct manager of employee `i` (`manager[headID] == -1`).
* `informTime[i]` is the number of minutes needed for employee `i` to inform all their direct subordinates once employee `i` has been informed.

Return the number of minutes needed to inform **all** employees.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 6, headID = 2, manager = [2,2,-1,2,2,2], informTime = [0,0,1,0,0,0]
```
* Head is employee `2` (`informTime[2] = 1`), with direct reports `0, 1, 3, 4, 5` (all having `informTime = 0`).
* At `t = 0`, employee `2` starts informing subordinates.
* At `t = 1`, employees `0, 1, 3, 4, 5` are all informed.
* Total time = **`1`**.

### Example 2 (Multi-Level Hierarchy)
Suppose `headID = 0`, `informTime[0] = 4`, `0 -> 1` (`informTime[1] = 3`), `1 -> 2` (`informTime[2] = 0`):
* Employee `0` gets news at `t = 0`, finishes informing `1` at `t = 4`.
* Employee `1` gets news at `t = 4`, finishes informing `2` at `t = 4 + 3 = 7`.
* Employee `2` gets news at `t = 7` (`informTime[2] = 0`).
* Maximum time = **`7`**.

---

## 4. C++ Code Solutions

### Approach 1: Top-Down DFS
```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int dfs(int emp, int currentTime, const vector<vector<int>>& children,
            const vector<int>& informTime) {
        int maxTime = currentTime;
        for (int sub : children[emp]) {
            maxTime = max(maxTime, dfs(sub, currentTime + informTime[emp], children, informTime));
        }
        return maxTime;
    }

    int numOfMinutes(int n, int headID, vector<int>& manager, vector<int>& informTime) {
        vector<vector<int>> children(n);
        for (int i = 0; i < n; ++i) {
            if (manager[i] != -1) {
                children[manager[i]].push_back(i);
            }
        }
        return dfs(headID, 0, children, informTime);
    }
};
```

### Approach 2: BFS Level/Time Propagation
```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class SolutionBFS {
public:
    int numOfMinutes(int n, int headID, vector<int>& manager, vector<int>& informTime) {
        vector<vector<int>> children(n);
        for (int i = 0; i < n; ++i) {
            if (manager[i] != -1) {
                children[manager[i]].push_back(i);
            }
        }

        queue<pair<int, int>> q; // {employeeId, timeInformed}
        q.push({headID, 0});
        int ans = 0;

        while (!q.empty()) {
            auto [emp, t] = q.front();
            q.pop();
            ans = max(ans, t);

            int nextTime = t + informTime[emp];
            for (int sub : children[emp]) {
                q.push({sub, nextTime});
            }
        }
        return ans;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Building `children`:** `manager[i] = m` means `m` manages `i`, so we add `i` to `children[m]` (skipping `manager[i] == -1`).
* **Adding `informTime[emp]`:** A leaf employee has `informTime[leaf] == 0` and no children, so `currentTime` at a leaf is the exact time that leaf receives the news.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Because managers notify all their direct reports simultaneously once informed, the bottleneck is simply the **longest weighted path from `headID` to any node**.

### Complexity Analysis
* **Time Complexity:** $O(n)$ — building `children` takes $O(n)$ and visiting each of the `n` nodes once in a tree takes $O(n)$.
* **Space Complexity:** $O(n)$ — `children` adjacency list plus recursion stack or BFS queue.

---

## 7. Common Mistakes to Avoid
* **Summing all `informTime[i]` across the company:** Subordinates are notified in parallel, not sequentially one by one.
* **Adding `informTime[sub]` before reaching `sub`:** `informTime[u]` is how long `u` takes to inform `u`'s subordinates, not how long `u` takes to be informed.

---

## 8. Follow-Up Questions
1. **What if a manager can only inform *at most `k` subordinates per minute* (bandwidth cap)?** You would sort or schedule subordinates by remaining subtree completion time (`LPT` / greedy scheduling) rather than notifying all `k` simultaneously in 1 unit.
2. **What if the org chart had cycles (invalid hierarchy)?** Track a `visited` set and check before recursing.
