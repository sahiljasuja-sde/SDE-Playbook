---
title: "Course Schedule II – LeetCode 210 (Medium)"
order: 2230
difficulty: Medium
subsection: "Cycle Detection and Bipartite Graphs"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, DoorDash]
leetcode: https://leetcode.com/problems/course-schedule-ii/
---
# Course Schedule II – LeetCode 210 (Medium)

* **LeetCode Link:** [LeetCode 210 – Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Topological Sorting (Kahn's Algorithm & Post-Order DFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, DoorDash

---

## 1. Topic Explanation: Constructing a Topological Ordering
A **topological sort** of a Directed Acyclic Graph (DAG) is a linear ordering of its vertices such that for **every directed edge `u -> v`**, vertex `u` appears **before** vertex `v` in the ordering.

* **Via Kahn's Algorithm (BFS):** Every time we pop a zero-indegree course `u`, all its prerequisites have already been satisfied, so pushing `u` into `order` builds a valid topological order directly from left to right. If `order.size() == numCourses`, return `order`; otherwise a cycle exists and we return `{}` (an empty array).

---

## 2. Problem Explanation
There are a total of `numCourses` courses you have to take, labeled from `0` to `numCourses - 1`. You are given an array `prerequisites` where `prerequisites[i] = [ai, bi]` indicates that you **must take course `bi` first** if you want to take course `ai`.

Return the **ordering of courses** you should take to finish all courses. If there are many valid answers, return **any** of them. If it is **impossible** to finish all courses, return an **empty array**.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
numCourses = 4, prerequisites = [[1,0],[2,0],[3,1],[3,2]]
```
* Dependencies: `0 -> 1`, `0 -> 2`, `1 -> 3`, `2 -> 3`.
* Kahn's BFS order:
  1. Start with `indegree == 0`: `q = [0]`.
  2. Pop `0` $\rightarrow$ `order = [0]`; `1` and `2` reach `indegree == 0` $\rightarrow$ `q = [1, 2]`.
  3. Pop `1` $\rightarrow$ `order = [0, 1]`; `indegree[3]` drops `2 -> 1`.
  4. Pop `2` $\rightarrow$ `order = [0, 1, 2]`; `indegree[3]` drops `1 -> 0` $\rightarrow$ push `3`.
  5. Pop `3` $\rightarrow$ `order = [0, 1, 2, 3]`.
* `order.size() == 4` $\rightarrow$ return **`[0, 1, 2, 3]`** (or `[0, 2, 1, 3]`).

---

## 4. C++ Code Solutions

### Approach 1: Kahn's Algorithm (BFS)
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        vector<int> indegree(numCourses, 0);

        for (const auto& pre : prerequisites) {
            int course = pre[0];
            int prereq = pre[1];
            adj[prereq].push_back(course);
            ++indegree[course];
        }

        queue<int> q;
        for (int i = 0; i < numCourses; ++i) {
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        vector<int> order;
        order.reserve(numCourses);

        while (!q.empty()) {
            int u = q.front();
            q.pop();
            order.push_back(u);

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        if (static_cast<int>(order.size()) == numCourses) {
            return order;
        }
        return {};
    }
};
```

### Approach 2: 3-Color DFS + Post-Order Reversal
```cpp
#include <vector>
#include <algorithm>
using namespace std;

class SolutionDFS {
public:
    // state: 0 = unvisited, 1 = visiting, 2 = visited
    bool dfs(int u, const vector<vector<int>>& adj, vector<int>& state, vector<int>& postOrder) {
        state[u] = 1;
        for (int v : adj[u]) {
            if (state[v] == 1) return false; // Cycle detected
            if (state[v] == 0 && !dfs(v, adj, state, postOrder)) return false;
        }
        state[u] = 2;
        postOrder.push_back(u); // All dependents v of u added before u
        return true;
    }

    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        for (const auto& pre : prerequisites) {
            adj[pre[1]].push_back(pre[0]);
        }

        vector<int> state(numCourses, 0);
        vector<int> postOrder;
        postOrder.reserve(numCourses);

        for (int i = 0; i < numCourses; ++i) {
            if (state[i] == 0) {
                if (!dfs(i, adj, state, postOrder)) {
                    return {};
                }
            }
        }

        reverse(postOrder.begin(), postOrder.end());
        return postOrder;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Kahn's `order` push:** Each popped vertex `u` has `indegree[u] == 0`, meaning none of its prerequisites remain unfinished.
* **Cycle check at the end:** If `order.size() < numCourses`, a cycle prevented some nodes from ever reaching `indegree == 0`, so we return `{}`.
* **Post-order DFS reversal:** In `dfs(u)`, every `v` with edge `u -> v` finishes and enters `postOrder` *before* `u` enters `postOrder`, so reversing `postOrder` puts `u` before all `v`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Kahn's algorithm naturally emits nodes in topological order as their incoming dependencies clear, while also detecting cycles whenever fewer than `numCourses` nodes are emitted.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ — building adjacency/indegree takes $O(V + E)$ and traversing vertices/edges takes $O(V + E)$.
* **Space Complexity:** $O(V + E)$ for `adj`, `indegree`, `order`, and the queue / recursion stack.

---

## 7. Common Mistakes to Avoid
* **Forgetting to return `{}` when a cycle exists:** Returning a partial `order` violates the problem specification.
* **Forgetting `reverse(postOrder.begin(), postOrder.end())` in the DFS solution:** Produces reverse topological order instead of forward order.

---

## 8. Follow-Up Questions
1. **How would you return the *lexicographically smallest* valid course ordering?** Replace the FIFO `queue<int>` in Kahn's algorithm with a min-heap (`priority_queue<int, vector<int>, greater<int>>`) so the smallest available `indegree == 0` course is always chosen next.
