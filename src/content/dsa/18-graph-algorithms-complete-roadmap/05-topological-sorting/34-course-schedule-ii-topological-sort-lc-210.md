---
title: "Course Schedule II (Topological Sort Ordering) – LeetCode 210 (Medium)"
order: 2334
difficulty: Medium
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, DoorDash]
leetcode: https://leetcode.com/problems/course-schedule-ii/
---
# Course Schedule II (Topological Sort Ordering) – LeetCode 210 (Medium)

* **LeetCode Link:** [LeetCode 210 – Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Topological Sorting (Kahn's BFS Ordering) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, DoorDash

---

## 1. Topic Explanation: Emitting a Valid Topological Order
*(Included in Section 5 to highlight producing the explicit sequence of tasks in topological order.)*

In Kahn's algorithm, a vertex `u` is pushed to the queue **only when `indegree[u]` becomes `0`**, meaning every prerequisite `p` (`p -> u`) has already been popped and placed earlier in `order`. Thus `order` is guaranteed to satisfy every dependency `[a, b]` (`b` appears before `a`).

---

## 2. Problem Explanation
Given `numCourses` (`0` to `numCourses - 1`) and `prerequisites` where `[ai, bi]` means take `bi` before `ai`, return **one valid ordering** of all `numCourses` courses, or an **empty array `{}`** if no valid ordering exists.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
numCourses = 2, prerequisites = [[1, 0]]
```
* Take `0` first, then `1` $\rightarrow$ **`[0, 1]`**.

---

## 4. C++ Code Solution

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

        return (static_cast<int>(order.size()) == numCourses) ? order : vector<int>{};
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`order.push_back(u);`:** Records `u` once all of its incoming prerequisite edges have been cleared.
* **Final size check:** Returns `order` if all `numCourses` courses were ordered; otherwise returns `{}` due to a cycle.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Repeatedly picking a node with `indegree == 0` and removing its outgoing edges produces a valid topological sort in linear time whenever the graph is a DAG.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$.
* **Space Complexity:** $O(V + E)$.

---

## 7. Common Mistakes to Avoid
* **Returning a partial `order` when `order.size() < numCourses`:** Must return `{}` when a cycle exists.

---

## 8. Follow-Up Questions
1. **How do you detect *multiple* valid topological orders vs. a *unique* topological order?** A DAG has a unique topological sort **if and only if** at every step of Kahn's algorithm there is **at most 1** vertex in the queue (`q.size() == 1` whenever non-empty).
