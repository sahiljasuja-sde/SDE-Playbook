---
title: "Possible Bipartition – LeetCode 886 (Medium)"
order: 2228
difficulty: Medium
subsection: "Cycle Detection and Bipartite Graphs"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Goldman Sachs, Apple]
leetcode: https://leetcode.com/problems/possible-bipartition/
---
# Possible Bipartition – LeetCode 886 (Medium)

* **LeetCode Link:** [LeetCode 886 – Possible Bipartition](https://leetcode.com/problems/possible-bipartition/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Bipartite Graph Detection on Edge Lists (2-Coloring via BFS / DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Goldman Sachs, Apple

---

## 1. Topic Explanation: Modeling Conflict Pairs as an Undirected Graph
A dislike pair `[a, b]` means person `a` and person `b` **cannot be placed in the same group**. Placing `a` and `b` in **opposite groups** (`Group 0` vs `Group 1`) is identical to **2-coloring an undirected graph** where:
* Each person `1 .. n` is a **vertex**.
* Each dislike pair `[a, b]` is an **undirected edge** between `a` and `b`.

If we can color all `n` people using two colors such that no edge connects two people of the same color, a valid partition exists (`true`); otherwise (`false`).

---

## 2. Problem Explanation
We want to split a group of `n` people (labeled `1` to `n`) into **two groups of any size**. Each person may dislike some other people, and they should **not** go into the same group.

Given the integer `n` and the array `dislikes` where each element `dislikes[i] = [ai, bi]` indicates that the person labeled `ai` does not like the person labeled `bi`, return `true` if it is possible to split everyone into two groups in this way.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, dislikes = [[1,2],[1,3],[2,4]]
```
* Person `1` is in Group `0` $\rightarrow$ dislikes `2` and `3`, so `2` and `3` go into Group `1`.
* Person `2` is in Group `1` $\rightarrow$ dislikes `4`, so `4` goes into Group `0`.
* Groups: `{1, 4}` and `{2, 3}` $\rightarrow$ valid, return **`true`**.

### Example 2 (Odd Conflict Cycle)
```text
n = 3, dislikes = [[1,2],[1,3],[2,3]]
```
* `1, 2, 3` mutually dislike each other (a 3-cycle) $\rightarrow$ impossible to split into two conflict-free groups, return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: BFS 2-Coloring
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool possibleBipartition(int n, vector<vector<int>>& dislikes) {
        vector<vector<int>> adj(n + 1);
        for (const auto& d : dislikes) {
            int u = d[0], v = d[1];
            adj[u].push_back(v);
            adj[v].push_back(u);
        }

        vector<int> color(n + 1, -1); // 1-indexed people: 1..n

        for (int start = 1; start <= n; ++start) {
            if (color[start] != -1) continue;

            queue<int> q;
            color[start] = 0;
            q.push(start);

            while (!q.empty()) {
                int u = q.front();
                q.pop();

                for (int v : adj[u]) {
                    if (color[v] == -1) {
                        color[v] = 1 - color[u];
                        q.push(v);
                    } else if (color[v] == color[u]) {
                        return false;
                    }
                }
            }
        }

        return true;
    }
};
```

### Approach 2: DFS 2-Coloring
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    bool dfs(int u, int c, const vector<vector<int>>& adj, vector<int>& color) {
        color[u] = c;
        for (int v : adj[u]) {
            if (color[v] == -1) {
                if (!dfs(v, 1 - c, adj, color)) return false;
            } else if (color[v] == color[u]) {
                return false;
            }
        }
        return true;
    }

    bool possibleBipartition(int n, vector<vector<int>>& dislikes) {
        vector<vector<int>> adj(n + 1);
        for (const auto& d : dislikes) {
            adj[d[0]].push_back(d[1]);
            adj[d[1]].push_back(d[0]);
        }

        vector<int> color(n + 1, -1);
        for (int i = 1; i <= n; ++i) {
            if (color[i] == -1 && !dfs(i, 0, adj, color)) {
                return false;
            }
        }
        return true;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **1-indexed nodes (`1 .. n`):** People are numbered `1` through `n`, so we allocate `adj(n + 1)` and `color(n + 1, -1)` and iterate `start` from `1` to `n`.
* **Undirected dislike edges:** Dislike is mutual for grouping purposes (`u` and `v` can't share a group), so both `adj[u]` and `adj[v]` get the edge.

---

## 6. Key Intuition & Complexity

### Key Intuition
* "Can we divide items into two sets with no conflicting pairs inside a set?" is **literally** the definition of a **bipartite graph**.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ where $V = n$ and $E = \text{dislikes.size()}$.
* **Space Complexity:** $O(V + E)$ for the adjacency list, `color` array, and BFS queue / DFS stack.

---

## 7. Common Mistakes to Avoid
* **Using `0 .. n - 1` instead of `1 .. n`:** Misses person `n` and accesses out-of-bounds if `n` is used as an index!
* **Adding only one direction `adj[u].push_back(v)`:** If `v` is encountered as a component starter before `u`, missing `adj[v]` would fail to propagate color to `u`.

---

## 8. Follow-Up Questions
1. **What if we need to split into *3* conflict-free groups instead of 2?** Graph 3-coloring is NP-complete in general graphs, though solvable via backtracking/SAT for small graphs.
