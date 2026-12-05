---
title: "Find the City With the Smallest Number of Neighbors at a Threshold Distance – LeetCode 1334 (Medium)"
order: 2548
difficulty: Medium
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/find-the-city-with-smallest-number-of-neighbors-at-a-threshold-distance/
---
# Find the City With the Smallest Number of Neighbors at a Threshold Distance – LeetCode 1334 (Medium)

* **LeetCode Link:** [LeetCode 1334 – Find the City With the Smallest Number of Neighbors at a Threshold Distance](https://leetcode.com/problems/find-the-city-with-smallest-number-of-neighbors-at-a-threshold-distance/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** All-Pairs Shortest Path (Floyd-Warshall Algorithm) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: All-Pairs Shortest Paths with Floyd-Warshall
Because `n <= 100` and we need shortest-path distances from **every** city `i` (`0 .. n - 1`) to **every** city `j` (`0 .. n - 1`), **Floyd-Warshall** is a natural fit:
* Initialize `dist[i][j] = INF` (`dist[i][i] = 0`), then set `dist[u][v] = dist[v][u] = w` for each undirected weighted edge `[u, v, w]`.
* For each intermediate vertex `k` from `0` to `n - 1`, and every pair `(i, j)`:
  `dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]);`
* For each city `i`, count how many other cities `j != i` satisfy `dist[i][j] <= distanceThreshold`. Pick the city `i` with the **minimum count**, breaking ties by **largest city index `i`**.

---

## 2. Problem Explanation
There are `n` cities numbered from `0` to `n - 1`. Given the array `edges` where `edges[i] = [fromi, toi, weighti]` represents a bidirectional and weighted edge between cities `fromi` and `toi`, and given the integer `distanceThreshold`, return the **city with the smallest number of cities that are reachable through some path and whose distance is at most `distanceThreshold`**.

If there are multiple such cities, return the city with the **greatest number** (largest index). Notice that the distance of a path connecting cities `i` and `j` is the sum of the weights of edges along that path.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, edges = [[0,1,3],[1,2,1],[1,3,4],[2,3,1]], distanceThreshold = 4
```
* Reachable neighbors (`j != i`) with shortest distance `<= 4`:
  * City `0`: `{1 (3), 2 (4)}` $\rightarrow$ `2` neighbors.
  * City `1`: `{0 (3), 2 (1), 3 (4)}` $\rightarrow$ `3` neighbors.
  * City `2`: `{1 (1), 3 (1), 0 (4)}` $\rightarrow$ `3` neighbors.
  * City `3`: `{2 (1), 1 (4)}` $\rightarrow$ `2` neighbors.
* Minimum count is `2` (cities `0` and `3`). Tie broken by greatest city index $\rightarrow$ return **`3`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int findTheCity(int n, vector<vector<int>>& edges, int distanceThreshold) {
        const int INF = 1e9;
        vector<vector<int>> dist(n, vector<int>(n, INF));
        for (int i = 0; i < n; ++i) {
            dist[i][i] = 0;
        }

        for (const auto& e : edges) {
            int u = e[0];
            int v = e[1];
            int w = e[2];
            dist[u][v] = min(dist[u][v], w);
            dist[v][u] = min(dist[v][u], w);
        }

        // Floyd-Warshall: k must be the outermost loop
        for (int k = 0; k < n; ++k) {
            for (int i = 0; i < n; ++i) {
                if (dist[i][k] == INF) continue;
                for (int j = 0; j < n; ++j) {
                    if (dist[k][j] == INF) continue;
                    dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]);
                }
            }
        }

        int bestCity = -1;
        int minReachable = n + 1;

        for (int i = 0; i < n; ++i) {
            int reachable = 0;
            for (int j = 0; j < n; ++j) {
                if (i != j && dist[i][j] <= distanceThreshold) {
                    ++reachable;
                }
            }
            // <= breaks ties in favor of the larger city index i
            if (reachable <= minReachable) {
                minReachable = reachable;
                bestCity = i;
            }
        }

        return bestCity;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Outer loop `k` (`0 .. n - 1`):** Allows paths from `i` to `j` to use intermediate vertices from `{0 .. k}`.
* **`if (reachable <= minReachable)`:** Using `<=` as `i` increases from `0` to `n - 1` naturally keeps the **largest** city index when two cities tie for the minimum neighbor count.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Compute all-pairs shortest distances with Floyd-Warshall, count neighbors within `distanceThreshold` for each city, and break ties toward higher city indices (`<=`).

### Complexity Analysis
* **Time Complexity:** $O(n^3)$ — three nested loops of size `n` for Floyd-Warshall, plus $O(n^2)$ to count reachable cities.
* **Space Complexity:** $O(n^2)$ for the `dist` matrix.

---

## 7. Common Mistakes to Avoid
* **Putting `k` inside the `i` or `j` loops:** Breaks Floyd-Warshall's intermediate-set invariant.
* **Using `<` instead of `<=` on tie-breaking:** Keeps the *smaller* city index instead of the *greatest* city index.
* **Counting `i` itself (`i == j`):** Only other cities `j != i` count as neighbors.

---

## 8. Follow-Up Questions
1. **What if `n` were $10^4$ with sparse edges?** Running Dijkstra from each of the `n` vertices takes $O(n \cdot (V + E) \log V)$, which scales better than $O(n^3)$ on sparse graphs.
