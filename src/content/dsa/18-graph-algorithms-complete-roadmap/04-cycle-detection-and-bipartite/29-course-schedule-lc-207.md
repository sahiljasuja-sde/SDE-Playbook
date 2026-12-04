---
title: "Course Schedule – LeetCode 207 (Medium)"
order: 2229
difficulty: Medium
subsection: "Cycle Detection and Bipartite Graphs"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Airbnb]
leetcode: https://leetcode.com/problems/course-schedule/
---
# Course Schedule – LeetCode 207 (Medium)

* **LeetCode Link:** [LeetCode 207 – Course Schedule](https://leetcode.com/problems/course-schedule/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Cycle Detection in Directed Graph / Topological Sort (Kahn's Algorithm & 3-Color DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Airbnb

---

## 1. Topic Explanation: Cycle Detection in a Directed Prerequisite Graph
A prerequisite pair `[a, b]` means: to take course `a`, you must **first** complete course `b` (`b -> a` in execution order).

* **Execution Order = DAG:** You can finish all courses **if and only if** the directed dependency graph has **no cycles** (i.e., it is a **DAG — Directed Acyclic Graph**). If there is a cycle (`0 -> 1 -> 0`), neither course can ever be completed first.
* **Kahn's Algorithm (BFS Topological Sort):**
  * Compute `indegree[c]` = number of prerequisites `c` is waiting on.
  * Push all courses with `indegree == 0` into a queue.
  * Pop a course `u`, increment `completedCount`, and for each course `v` that depends on `u`, decrement `indegree[v]`. When `indegree[v] == 0`, push `v`.
  * If `completedCount == numCourses`, **no cycle exists** (`return true`); otherwise at least one cycle trapped remaining courses (`return false`).

---

## 2. Problem Explanation
There are a total of `numCourses` courses you have to take, labeled from `0` to `numCourses - 1`. You are given an array `prerequisites` where `prerequisites[i] = [ai, bi]` indicates that you **must take course `bi` first** if you want to take course `ai`.

Return `true` if you can **finish all courses**. Otherwise, return `false`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (Possible)
```text
numCourses = 2, prerequisites = [[1, 0]]
```
* To take `1`, take `0` first (`0 -> 1`).
* `indegree`: `0 -> 0`, `1 -> 1`.
* Queue starts with `[0]`. Pop `0` (`completed = 1`), decrement `indegree[1]` to `0`, push `1`. Pop `1` (`completed = 2`).
* `completed == 2` $\rightarrow$ return **`true`**.

### Example 2 (Cycle / Impossible)
```text
numCourses = 2, prerequisites = [[1, 0], [0, 1]]
```
* `0 -> 1` and `1 -> 0` form a cycle.
* `indegree`: `0 -> 1`, `1 -> 1`. No course has `indegree == 0` initially!
* `completed = 0 != 2` $\rightarrow$ return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: Kahn's Algorithm (BFS + Indegree)
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        vector<int> indegree(numCourses, 0);

        for (const auto& pre : prerequisites) {
            int course = pre[0];
            int prereq = pre[1];
            adj[prereq].push_back(course); // prereq must come before course
            ++indegree[course];
        }

        queue<int> q;
        for (int i = 0; i < numCourses; ++i) {
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        int completed = 0;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            ++completed;

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        return completed == numCourses;
    }
};
```

### Approach 2: 3-Color DFS Cycle Detection
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    // state: 0 = unvisited, 1 = visiting (on current recursion stack), 2 = visited (safe / no cycle from here)
    bool hasCycle(int u, const vector<vector<int>>& adj, vector<int>& state) {
        state[u] = 1;
        for (int v : adj[u]) {
            if (state[v] == 1) return true;
            if (state[v] == 0 && hasCycle(v, adj, state)) return true;
        }
        state[u] = 2;
        return false;
    }

    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        for (const auto& pre : prerequisites) {
            adj[pre[1]].push_back(pre[0]);
        }

        vector<int> state(numCourses, 0);
        for (int i = 0; i < numCourses; ++i) {
            if (state[i] == 0 && hasCycle(i, adj, state)) {
                return false;
            }
        }
        return true;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`adj[prereq].push_back(course); ++indegree[course];`:** `[a, b]` means `b` is a prerequisite for `a`, so the directed edge is `b -> a` and `a`'s in-degree increases by `1`.
* **`if (--indegree[v] == 0) q.push(v);`:** Course `v` becomes unlocked only once *all* of its prerequisites have been completed.
* **3-Color DFS (`state`):** `state[v] == 1` detects a back-edge to an ancestor currently on the recursion stack (a cycle).

---

## 6. Key Intuition & Complexity

### Key Intuition
* Completing all prerequisite-constrained courses is equivalent to testing whether a directed graph is **acyclic** (a DAG).

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ where $V = \text{numCourses}$ and $E = \text{prerequisites.size()}$.
* **Space Complexity:** $O(V + E)$ for `adj`, `indegree` / `state`, and the queue / recursion stack.

---

## 7. Common Mistakes to Avoid
* **Reversing edge direction (`adj[pre[0]].push_back(pre[1])`):** Still detects cycles (`A -> B` has a cycle iff `B -> A` has a cycle), but produces the **reverse** topological order—so be careful when moving to *Course Schedule II*!
* **Using a 2-state boolean `visited` in DFS:** In directed graphs, a node already completely explored (`state == 2`) without cycles is **not** a cycle when reached again from another branch.

---

## 8. Follow-Up Questions
1. **How do you return an actual valid ordering of courses to take?** See *Course Schedule II* (LeetCode 210)—append `u` to an `order` vector when popped in Kahn's algorithm.
2. **What if each course takes `time[i]` months and independent courses can be taken in parallel?** Track earliest completion time `dp[v] = max(dp[v], dp[u] + time[u])` during Kahn's topological traversal (*Parallel Courses III*, LC 2050).
