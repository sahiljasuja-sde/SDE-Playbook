---
title: "Jump Game III – LeetCode 1306 (Medium)"
order: 2016
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple]
leetcode: https://leetcode.com/problems/jump-game-iii/
---
# Jump Game III – LeetCode 1306 (Medium)

* **LeetCode Link:** [LeetCode 1306 – Jump Game III](https://leetcode.com/problems/jump-game-iii/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Graph Traversal (BFS / DFS on 1D Index Graph) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple

---

## 1. Topic Explanation: Turning a 1D Array Into a Directed Graph
At index `idx` with `arr[idx] = jump`, you can move to at most two indices:
* Forward: `next1 = idx + jump` (if `next1 < n`)
* Backward: `next2 = idx - jump` (if `next2 >= 0`)

This defines a **directed graph on indices `0 .. n - 1`** where each index has at most 2 outgoing edges. Because jumps can go both left and right, cycles can form (e.g., jumping back and forth between two indices), so we must track `visited` indices to avoid infinite loops.

---

## 2. Problem Explanation
Given an array of non-negative integers `arr` and a starting index `start`, you are initially positioned at `start`. When you are at index `i`, you can jump to `i + arr[i]` or `i - arr[i]`, check if you can reach **any index with value `0`**.

Notice that you **cannot** jump outside of the array at any time. Return `true` if you can reach any index with `arr[idx] == 0`, or `false` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
arr = [4, 2, 3, 0, 3, 1, 2], start = 5
```
* Start at index `5` (`val = 1`): can go to `5 + 1 = 6` (`val = 2`) or `5 - 1 = 4` (`val = 3`).
* From index `4` (`val = 3`): `4 - 3 = 1` (`val = 2`) or `4 + 3 = 7` (out of bounds).
* From index `1` (`val = 2`): `1 + 2 = 3` (`arr[3] == 0`!) $\rightarrow$ return **`true`**.

### Example 2
```text
arr = [3, 0, 2, 1, 2], start = 2
```
* Start at `2` (`val = 2`): can jump to `0` (`val = 3`) or `4` (`val = 2`).
* From `0` (`val = 3`): `0 + 3 = 3` (`val = 1`). From `3` (`val = 1`): `2` (visited) or `4` (visited).
* Index `1` (where `arr[1] == 0`) is never reachable $\rightarrow$ return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: BFS
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool canReach(vector<int>& arr, int start) {
        int n = static_cast<int>(arr.size());
        vector<bool> visited(n, false);
        queue<int> q;

        visited[start] = true;
        q.push(start);

        while (!q.empty()) {
            int idx = q.front();
            q.pop();

            if (arr[idx] == 0) {
                return true;
            }

            int jump = arr[idx];
            int forward = idx + jump;
            int backward = idx - jump;

            if (forward < n && !visited[forward]) {
                visited[forward] = true;
                q.push(forward);
            }
            if (backward >= 0 && !visited[backward]) {
                visited[backward] = true;
                q.push(backward);
            }
        }

        return false;
    }
};
```

### Approach 2: DFS
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    bool dfs(int idx, const vector<int>& arr, vector<bool>& visited) {
        int n = static_cast<int>(arr.size());
        if (idx < 0 || idx >= n || visited[idx]) {
            return false;
        }
        if (arr[idx] == 0) {
            return true;
        }

        visited[idx] = true;
        return dfs(idx + arr[idx], arr, visited) || dfs(idx - arr[idx], arr, visited);
    }

    bool canReach(vector<int>& arr, int start) {
        vector<bool> visited(arr.size(), false);
        return dfs(start, arr, visited);
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Bounds & `visited` checks:** `forward < n && !visited[forward]` and `backward >= 0 && !visited[backward]` keep jumps inside `[0, n - 1]` and ensure each index is explored at most once.
* **Target check (`arr[idx] == 0`):** Any index holding `0` satisfies the goal (note that if you reach an index with `0`, `0 + idx` and `idx - 0` would just loop on `idx`, so checking `arr[idx] == 0` immediately succeeds).

---

## 6. Key Intuition & Complexity

### Key Intuition
* Even though the input is a 1D integer array rather than a 2D matrix or adjacency list, reachability with `idx ± arr[idx]` is a **graph traversal problem** where `visited` prevents cycles.

### Complexity Analysis
* **Time Complexity:** $O(n)$ — each index `0 .. n - 1` is visited at most once.
* **Space Complexity:** $O(n)$ for `visited` and the queue / recursion stack.

---

## 7. Common Mistakes to Avoid
* **Forgetting `visited`:** Jumping back and forth between two indices causes infinite loops / TLE.
* **Out-of-bounds array access:** Not checking `forward < n` and `backward >= 0` before indexing `visited`.

---

## 8. Follow-Up Questions
1. **What if you also need the *minimum number of jumps* to reach any `0`?** Standard BFS already explores by jump count; track `steps` per level (`int sz = q.size(); ++steps;`) and return `steps` when `arr[idx] == 0`.
2. **What if jumps are restricted to *only* forward (`idx + arr[idx]`)?** That's *Jump Game II* (LC 45), which can be solved greedily in $O(n)$ without a graph traversal.
