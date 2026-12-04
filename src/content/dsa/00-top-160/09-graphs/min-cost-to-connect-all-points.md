---
title: Min Cost to Connect All Points
order: 101
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/min-cost-to-connect-all-points/
tags: [dsa, cpp, faang-160, graphs, mst, prims, greedy]
---

# LeetCode 1584 — Min Cost to Connect All Points

**LeetCode:** [Min Cost to Connect All Points](https://leetcode.com/problems/min-cost-to-connect-all-points/)

## Problem

You are given an array `points` representing integer coordinates of some points on a 2D-plane, where `points[i] = [x_i, y_i]`. The cost of connecting two points `[x_i, y_i]` and `[x_j, y_j]` is the **Manhattan distance** $|x_i - x_j| + |y_i - y_j|$. Return the **minimum cost** to make all points connected (with exactly one simple path between any two points).

**Example:**
```text
Input:  points = {{0, 0}, {2, 2}, {3, 10}, {5, 2}, {7, 0}}
Output: 20
Explanation: Because the complete graph is dense (E = V^2 / 2), O(V^2) array-based Prim's MST beats O(V^2 log V) heap-based Prim's/Kruskal's.
```

---

## Optimal Approach: $O(V^2)$ Array-Based Prim's Minimum Spanning Tree (Dense Graph)

### 1. Core Intuition

An $n$-point complete graph has $E = \frac{n(n - 1)}{2} = \Theta(n^2)$ edges. On dense graphs, **array-based Prim's algorithm** runs in $O(V^2)$ time and $O(V)$ space—faster and far leaner than materializing all $O(V^2)$ edges for Kruskal's ($O(V^2 \log V)$ time, $O(V^2)$ space):
1. Maintain `vector<int> minDist(n, INT_MAX)` (cheapest edge connecting each unvisited node `v` to the current MST) and `vector<bool> inMST(n, false)`.
2. Seed `minDist[0] = 0` and `int totalCost = 0`.
3. Repeat `n` iterations:
   - Scan `0 .. n - 1` to pick the unvisited vertex `u` with minimum `minDist[u]`.
   - Add `u` to the MST (`inMST[u] = true`, `totalCost += minDist[u]`).
   - Relax all unvisited neighbors `v`: compute Manhattan distance `d = abs(points[u][0] - points[v][0]) + abs(points[u][1] - points[v][1])` and update `minDist[v] = min(minDist[v], d)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = static_cast<int>(points.size());
        vector<int> minDist(n, INT_MAX);
        vector<bool> inMST(n, false);
        minDist[0] = 0;

        int totalCost = 0;

        for (int step = 0; step < n; ++step) {
            int u = -1;
            for (int i = 0; i < n; ++i) {
                if (!inMST[i] && (u == -1 || minDist[i] < minDist[u])) {
                    u = i;
                }
            }

            inMST[u] = true;
            totalCost += minDist[u];

            for (int v = 0; v < n; ++v) {
                if (!inMST[v]) {
                    int dist = abs(points[u][0] - points[v][0]) +
                               abs(points[u][1] - points[v][1]);
                    if (dist < minDist[v]) {
                        minDist[v] = dist;
                    }
                }
            }
        }

        return totalCost;
    }
};
```

### 3. Detailed Dry Run

**Input:** `points = {{0, 0}, {2, 2}, {3, 10}, {5, 2}, {7, 0}}`

- Step 0: picks `0` (`cost += 0`), relaxes `minDist = {0, 4, 13, 7, 7}`.
- Step 1: picks `1` (`cost += 4`), relaxes `minDist[3] = min(7, 3) = 3`, `minDist[2] = min(13, 9) = 9`.
- Step 2: picks `3` (`cost += 3`), relaxes `minDist[4] = min(7, 4) = 4`.
- Step 3: picks `4` (`cost += 4`).
- Step 4: picks `2` (`cost += 9`).
- Total cost: `0 + 4 + 3 + 4 + 9 = 20`.

**Final Output:** `20`

### 4. Why This Works

Choosing the minimum-weight edge crossing the cut `(MST, V \ MST)` at each step satisfies the MST cut property, while avoiding a binary heap eliminates the $\log V$ factor on dense $E = \Theta(V^2)$ graphs.

### 5. Important Edge Cases & Follow-Ups

- **Single point (`points = {{0, 0}}`):** Step 0 picks `0` with `minDist[0] = 0`, returning `0`.
- **Sparse vs. Dense MST rule of thumb:** Use **$O(V^2)$ array Prim's** when $E \approx V^2$ (complete coordinate graphs); use **Kruskal's + DSU** ($O(E \log E)$) when $E \ll V^2$ (explicit sparse edge lists).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(V^2)$ | Executes $V$ outer steps, each scanning $V$ vertices twice without heap overhead. |
| **Space** | $O(V)$ | Uses only `minDist` and `inMST` arrays of length $V$ (zero edge-list allocation). |

> **Interview Pattern:** Dense-Graph Prim's MST ($O(V^2)$ time, $O(V)$ space). Always explain why $O(V^2)$ array Prim's outperforms $O(V^2 \log V)$ Kruskal's on complete graphs.
