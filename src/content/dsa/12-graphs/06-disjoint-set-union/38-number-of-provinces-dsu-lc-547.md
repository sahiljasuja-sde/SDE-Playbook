---
title: "Number of Provinces (Disjoint Set Union / Union-Find) – LeetCode 547 (Medium)"
order: 2438
difficulty: Medium
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Goldman Sachs, Atlassian, Salesforce]
leetcode: https://leetcode.com/problems/number-of-provinces/
---
# Number of Provinces (Disjoint Set Union / Union-Find) – LeetCode 547 (Medium)

* **LeetCode Link:** [LeetCode 547 – Number of Provinces](https://leetcode.com/problems/number-of-provinces/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Disjoint Set Union (Connected Components via Union-Find) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Goldman Sachs, Atlassian, Salesforce

---

## 1. Topic Explanation: Counting Components with Disjoint Set Union (DSU)
*(Included in Section 6 to show how **Union-Find** solves connected-component problems alongside DFS/BFS.)*

In Disjoint Set Union:
* Start with `components = n`, where each city `0 .. n - 1` is its own parent (`parent[i] = i`).
* For every pair of cities `i` and `j` (`j > i`) with `isConnected[i][j] == 1`, call `unite(i, j)`:
  * Find representatives `rootA = find(i)` and `rootB = find(j)` using **path compression**.
  * If `rootA != rootB`, merge them (`parent[rootB] = rootA`) and **decrement `components` by `1`**.
* After scanning the upper triangle of `isConnected`, `components` equals the exact number of provinces.

---

## 2. Problem Explanation
Given an $n \times n$ symmetric binary matrix `isConnected` where `isConnected[i][j] = 1` means cities `i` and `j` are directly connected, return the total number of provinces (connected components).

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
isConnected = {{1,1,0},
               {1,1,0},
               {0,0,1}}
```
* Start: `components = 3`, `parent = [0, 1, 2]`.
* `(0, 1)` has `isConnected[0][1] == 1`: `find(0) != find(1)` $\rightarrow$ unite `0` and `1`, `components` becomes `2`.
* `(0, 2)` and `(1, 2)` are `0` $\rightarrow$ no unions.
* Return `components =` **`2`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <utility>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent); // Path compression
    }

    bool unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        int rootA = find(a, parent);
        int rootB = find(b, parent);
        if (rootA == rootB) return false;

        if (rank[rootA] < rank[rootB]) {
            swap(rootA, rootB);
        }
        parent[rootB] = rootA;
        if (rank[rootA] == rank[rootB]) {
            ++rank[rootA];
        }
        return true;
    }

    int findCircleNum(vector<vector<int>>& isConnected) {
        int n = static_cast<int>(isConnected.size());
        vector<int> parent(n);
        vector<int> rank(n, 0);
        for (int i = 0; i < n; ++i) {
            parent[i] = i;
        }

        int components = n;
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                if (isConnected[i][j] == 1) {
                    if (unite(i, j, parent, rank)) {
                        --components;
                    }
                }
            }
        }

        return components;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Looping `j = i + 1`:** Since `isConnected` is symmetric (`isConnected[i][j] == isConnected[j][i]`) and diagonal entries are self-connections (`i == j`), iterating `j > i` avoids redundant work on identical pairs.
* **`--components` on successful merge:** Every time two previously separate sets merge (`unite` returns `true`), the total number of disjoint components decreases by `1`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Each union between two distinct sets reduces total connected components by `1`; starting at `n` components and subtracting each successful union yields the answer directly.

### Complexity Analysis
* **Time Complexity:** $O(n^2 \cdot \alpha(n)) \approx O(n^2)$ — we inspect $O(n^2)$ matrix entries and each DSU operation takes amortized $O(\alpha(n))$ time.
* **Space Complexity:** $O(n)$ for `parent` and `rank`.

---

## 7. Common Mistakes to Avoid
* **Decrementing `components` even when `rootA == rootB`:** Overcounts merges and produces a wrong component count.
* **Forgetting path compression (`parent[x] = find(...)`):** Can slow down repeated `find` calls.

---

## 8. Follow-Up Questions
1. **When is DSU preferred over DFS/BFS for dynamic connectivity?** Whenever edges arrive incrementally or you need to query whether two nodes are currently connected in near-constant time.
