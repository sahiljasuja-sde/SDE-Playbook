---
title: "Course Schedule (Topological Sort & Cycle Detection) – LeetCode 207 (Medium)"
order: 2333
difficulty: Medium
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Airbnb]
leetcode: https://leetcode.com/problems/course-schedule/
---
# Course Schedule (Topological Sort & Cycle Detection) – LeetCode 207 (Medium)

* **LeetCode Link:** [LeetCode 207 – Course Schedule](https://leetcode.com/problems/course-schedule/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Topological Sorting (Kahn's Algorithm / DAG Cycle Check) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Airbnb

---

## 1. Topic Explanation: Dependency Resolution & Kahn's Algorithm
*(Included in Section 5 as the canonical entry point for topological sorting on dependency graphs.)*

When task `a` depends on prerequisite `b` (`[a, b]`), `b` must come before `a` (`b -> a`). **Topological sorting** orders vertices of a Directed Acyclic Graph (DAG) so every prerequisite precedes its dependents. If a cycle exists, Kahn's algorithm processes strictly fewer than `numCourses` vertices (`completed < numCourses`), proving all courses cannot be finished.

---

## 2. Problem Explanation
Given `numCourses` (`0` to `numCourses - 1`) and `prerequisites` where `[ai, bi]` means `bi` must be taken before `ai`, return `true` if all courses can be finished, or `false` if a dependency cycle makes completion impossible.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
numCourses = 2, prerequisites = [[1, 0]]
```
* Edge `0 -> 1`. `indegree[0] = 0`, `indegree[1] = 1`.
* `0` has no prerequisites $\rightarrow$ take `0`, unlock `1`, take `1` $\rightarrow$ `2` courses completed $\rightarrow$ **`true`**.

---

## 4. C++ Code Solution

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
            adj[prereq].push_back(course);
            ++indegree[course];
        }

        queue<int> q;
        for (int i = 0; i < numCourses; ++i) {
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        int processed = 0;
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            ++processed;

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        return processed == numCourses;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`adj[prereq].push_back(course)` & `++indegree[course]`:** Models `prereq -> course` so `indegree[course]` equals the count of unfinished prerequisites for `course`.
* **Queue initialization with `indegree == 0`:** Only courses with zero remaining prerequisites can be taken immediately.
* **`processed == numCourses`:** True iff every course eventually had all its prerequisites satisfied (i.e., the graph is a DAG).

---

## 6. Key Intuition & Complexity

### Key Intuition
* A dependency graph allows completing every task **if and only if** topological peeling visits all `V` vertices without getting stuck in a cycle.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ where $V = \text{numCourses}$ and $E = \text{prerequisites.size()}$.
* **Space Complexity:** $O(V + E)$ for `adj`, `indegree`, and `q`.

---

## 7. Common Mistakes to Avoid
* **Swapping `course` and `prereq` when building `adj` and `indegree`:** In `[ai, bi]`, `bi` is the prerequisite and `ai` is the dependent course.

---

## 8. Follow-Up Questions
1. **How do you output the actual schedule order?** Append `u` to a `vector<int> order` when popped and return `order` if `order.size() == numCourses`.
