---
title: "Maximum Total Importance of Roads – LeetCode 2285 (Medium)"
order: 2761
difficulty: Medium
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft]
leetcode: https://leetcode.com/problems/maximum-total-importance-of-roads/
---
# Maximum Total Importance of Roads – LeetCode 2285 (Medium)

* **LeetCode Link:** [LeetCode 2285 – Maximum Total Importance of Roads](https://leetcode.com/problems/maximum-total-importance-of-roads/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Greedy Degree Assignment on Undirected Graph — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft

---

## 1. Topic Explanation: Maximizing Dot Product via Rearrangement Inequality
Each road `[u, v]` contributes `value[u] + value[v]` to the total importance. Across all roads in the graph, a city `i` with degree `deg[i]` appears as an endpoint in **`deg[i]` roads**!

Therefore, total road importance is:
$$\text{Total Importance} = \sum_{i=0}^{n-1} \text{deg}[i] \cdot \text{value}[i]$$

where `value[0..n-1]` is a permutation of `{1, 2, ..., n}`. By the **rearrangement inequality**, to **maximize** $\sum \text{deg}[i] \cdot \text{value}[i]$, we pair the **largest degrees** with the **largest values**:
* Sort `deg` in ascending order (`deg[0] <= deg[1] <= ... <= deg[n - 1]`).
* Assign value `k` (`1 .. n`) to `deg[k - 1]` (`ans += static_cast<long long>(deg[k - 1]) * k`).

---

## 2. Problem Explanation
You are given an integer `n` denoting the number of cities in a country. The cities are numbered from `0` to `n - 1`.

You are also given a 2D integer array `roads` where `roads[i] = [ai, bi]` denotes that there exists a **bidirectional** road connecting cities `ai` and `bi`.

You need to assign each city with an integer value from `1` to `n`, where each value can only be used **once**. The **importance of a road** is then defined as the **sum of the values of the two cities** it connects.

Return the **maximum total importance** of all roads possible after assigning the values optimally.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 5, roads = [[0,1],[1,2],[2,3],[0,2],[1,3],[2,4]]
```
* Degrees:
  * City `2`: `4` roads (`0, 1, 3, 4`)
  * City `1`: `3` roads (`0, 2, 3`)
  * City `0`: `2` roads (`1, 2`)
  * City `3`: `2` roads (`1, 2`)
  * City `4`: `1` road (`2`)
* Sorted degrees: `[1, 2, 2, 3, 4]`.
* Multiply by values `[1, 2, 3, 4, 5]`:
  `1*1 + 2*2 + 2*3 + 3*4 + 4*5 = 1 + 4 + 6 + 12 + 20` = **`43`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    long long maximumImportance(int n, vector<vector<int>>& roads) {
        vector<long long> deg(n, 0);
        for (const auto& r : roads) {
            ++deg[r[0]];
            ++deg[r[1]];
        }

        sort(deg.begin(), deg.end());

        long long totalImportance = 0;
        for (int i = 0; i < n; ++i) {
            totalImportance += deg[i] * (i + 1);
        }

        return totalImportance;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`vector<long long> deg(n, 0);`:** Using `long long` prevents integer overflow since `n` can be up to $5 \times 10^4$ and `deg[i]` can also be up to $\sim 5 \times 10^4$, making `deg[i] * (i + 1)` up to $\sim 2.5 \times 10^9$ (and sum up to $\sim 10^{14}$).
* **`totalImportance += deg[i] * (i + 1);`:** After sorting `deg` ascending, the `i`-th smallest degree (`0`-indexed) receives value `i + 1` (`1`-indexed), contributing `deg[i] * (i + 1)` across all roads incident to that city.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Each road `[u, v]` adds `val[u] + val[v]` to the sum, so city `u`'s chosen value is added `deg[u]` times; greedily assigning `1..n` to sorted degrees maximizes the total sum.

### Complexity Analysis
* **Time Complexity:** $O(E + n \log n)$ where $E = \text{roads.size()}$ and $n$ is the number of cities.
* **Space Complexity:** $O(n)$ for the `deg` array.

---

## 7. Common Mistakes to Avoid
* **Using `int` instead of `long long` for `totalImportance` and `deg[i] * (i + 1)`:** Overflows 32-bit signed `int` on large inputs.
* **Assigning `1..n` to city indices `0..n-1` instead of sorting by degree first:** Suboptimal whenever high-degree cities have lower indices.

---

## 8. Follow-Up Questions
1. **Why doesn't the answer depend on *which* specific city gets value `k` as long as two cities with equal degree can swap values?** Because the final sum only multiplies each city's degree by its assigned value—only the mapping from *degree rank* to *value* matters.
