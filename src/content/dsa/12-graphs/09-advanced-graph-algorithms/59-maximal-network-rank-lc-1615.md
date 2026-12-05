---
title: "Maximal Network Rank – LeetCode 1615 (Medium)"
order: 2759
difficulty: Medium
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/maximal-network-rank/
---
# Maximal Network Rank – LeetCode 1615 (Medium)

* **LeetCode Link:** [LeetCode 1615 – Maximal Network Rank](https://leetcode.com/problems/maximal-network-rank/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Graph Degree Counting & Pair Enumeration — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Pairwise Degree Sum Minus Shared Edge
In an undirected graph of `n` cities (`0 .. n - 1`) and `roads`, the **degree** `deg[i]` of city `i` is the number of roads incident to `i`.

For any pair of distinct cities `(i, j)` (`0 <= i < j < n`):
* The **network rank** of pair `(i, j)` is the **total number of roads directly connected to either `i` or `j`**.
* Summing `deg[i] + deg[j]` counts every road touching `i` and every road touching `j`—which **double-counts** the road between `i` and `j` **if and only if** a direct road exists between `i` and `j`!
* Therefore:
  `rank(i, j) = deg[i] + deg[j] - (hasDirectRoad[i][j] ? 1 : 0)`.

Because `n <= 100`, checking all $\binom{n}{2}$ pairs `(i, j)` in $O(n^2)$ time is fast and exact.

---

## 2. Problem Explanation
There is an infrastructure of `n` cities with some number of `roads` connecting these cities. Each `roads[i] = [ai, bi]` indicates that there is a bidirectional road between cities `ai` and `bi`.

The **network rank** of two different cities is defined as the **total number of directly connected roads to either city**. If a road is directly connected to both cities, it is only counted **once**.

The **maximal network rank** of the infrastructure is the **maximum network rank** of all pairs of different cities. Return the maximal network rank.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, roads = [[0,1],[0,3],[1,2],[1,3]]
```
* Degrees: `deg[0] = 2`, `deg[1] = 3`, `deg[2] = 1`, `deg[3] = 2`.
* Pair `(0, 1)`: `2 + 3 - 1` (direct road `[0, 1]`) = `4`.
* Pair `(1, 3)`: `3 + 2 - 1` (direct road `[1, 3]`) = `4`.
* Pair `(0, 2)`: `2 + 1 - 0` = `3`.
* Maximal network rank = **`4`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int maximalNetworkRank(int n, vector<vector<int>>& roads) {
        vector<int> deg(n, 0);
        vector<vector<bool>> connected(n, vector<bool>(n, false));

        for (const auto& r : roads) {
            int u = r[0];
            int v = r[1];
            ++deg[u];
            ++deg[v];
            connected[u][v] = true;
            connected[v][u] = true;
        }

        int maxRank = 0;
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                int rank = deg[i] + deg[j] - (connected[i][j] ? 1 : 0);
                maxRank = max(maxRank, rank);
            }
        }

        return maxRank;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`++deg[u]; ++deg[v];`:** Counts every road incident to `u` and every road incident to `v`.
* **`connected[u][v] = connected[v][u] = true;`:** Records whether a direct edge exists between `u` and `v`.
* **`deg[i] + deg[j] - (connected[i][j] ? 1 : 0)`:** Subtracting `1` when `connected[i][j]` is true corrects the double-counted edge `(i, j)`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* The number of roads incident to *either* `i` or `j` is `deg[i] + deg[j]` minus `1` if edge `(i, j)` exists.

### Complexity Analysis
* **Time Complexity:** $O(E + n^2)$ where $E = \text{roads.size()}$ and $n$ is the number of cities.
* **Space Complexity:** $O(n^2)$ for the `connected` matrix and $O(n)$ for `deg`.

---

## 7. Common Mistakes to Avoid
* **Forgetting to subtract `1` when `(i, j)` has a direct road:** Overcounts the shared edge by 1.
* **Picking the top two highest-degree nodes greedily without checking `connected[i][j]`:** If the top two nodes are connected, another pair with slightly lower degrees might tie or beat them (e.g., if a third node also has high degree). Checking all pairs `(i, j)` avoids that trap.

---

## 8. Follow-Up Questions
1. **Can you optimize from $O(n^2)$ to $O(n + E)$ using only the top degree and second-highest degree?** Yes—by analyzing cases where the top-degree vertices have a non-adjacent partner vs. all top-degree vertices are mutually connected, though for $n \le 100$ the $O(n^2)$ pair loop is crystal-clear and bug-free.
