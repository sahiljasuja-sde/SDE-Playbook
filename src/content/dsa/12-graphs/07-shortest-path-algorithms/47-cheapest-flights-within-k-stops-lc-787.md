---
title: "Cheapest Flights Within K Stops – LeetCode 787 (Medium)"
order: 2547
difficulty: Medium
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Airbnb, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/cheapest-flights-within-k-stops/
---
# Cheapest Flights Within K Stops – LeetCode 787 (Medium)

* **LeetCode Link:** [LeetCode 787 – Cheapest Flights Within K Stops](https://leetcode.com/problems/cheapest-flights-within-k-stops/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Shortest Path with Hop/Stop Constraint (Bellman-Ford / Level-Bounded BFS) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Airbnb, Bloomberg, Uber

---

## 1. Topic Explanation: Shortest Path with At Most `K` Intermediate Stops
If there were **no limit on stops**, Dijkstra's algorithm would find the cheapest flight from `src` to `dst`. However, a path with **at most `K` intermediate stops** uses **at most `K + 1` edges (flights)**!

Why can naive Dijkstra fail here? A path with **fewer stops** might have a **higher cost** right now, yet reach `dst` within `K` stops, whereas a cheaper path might use `K + 2` edges and be invalid!

**Bellman-Ford for `K + 1` Iterations** solves this cleanly:
* In iteration `i` (`1` to `K + 1`), we relax edges using a **copy `prevDist`** of the previous iteration's distances (`dist[v] = min(dist[v], prevDist[u] + price)`).
* Copying `prevDist` at the start of each round prevents a single iteration from chaining multiple new edges in the same step, so round `i` represents **minimum cost using at most `i` flights** (`i - 1` stops).

---

## 2. Problem Explanation
There are `n` cities connected by some number of flights. You are given an array `flights` where `flights[i] = [fromi, toi, pricei]` indicates that there is a flight from city `fromi` to city `toi` with cost `pricei`.

You are also given three integers `src`, `dst`, and `k`, return the **cheapest price** from `src` to `dst` with **at most `k` stops**. If there is no such route, return `-1`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 4, flights = [[0,1,100],[1,2,100],[2,0,100],[1,3,600],[2,3,200]]
src = 0, dst = 3, k = 1
```
* At most `k = 1` stop means **at most `2` flights** (`0 -> X -> 3` or `0 -> 3`):
  * `0 -> 1 -> 3` uses `1` stop (`1` and `2` flights): cost `100 + 600 = 700`.
  * `0 -> 1 -> 2 -> 3` costs `100 + 100 + 200 = 400`, which is cheaper, **but uses `2` stops** (`3` flights) $> k$, so it is invalid!
* Cheapest valid route within `1` stop = **`700`**.

---

## 4. C++ Code Solutions

### Approach 1: Bellman-Ford Bounded to `K + 1` Flights
```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
        const int INF = 1e9;
        vector<int> dist(n, INF);
        dist[src] = 0;

        for (int stops = 0; stops <= k; ++stops) {
            vector<int> prevDist = dist;
            for (const auto& f : flights) {
                int u = f[0];
                int v = f[1];
                int price = f[2];
                if (prevDist[u] != INF && prevDist[u] + price < dist[v]) {
                    dist[v] = prevDist[u] + price;
                }
            }
        }

        return (dist[dst] == INF) ? -1 : dist[dst];
    }
};
```

### Approach 2: Stop-Constrained Queue / BFS with Pruning
```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class SolutionBFS {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
        vector<vector<pair<int, int>>> adj(n);
        for (const auto& f : flights) {
            adj[f[0]].push_back({f[1], f[2]});
        }

        const int INF = 1e9;
        vector<int> minCost(n, INF);
        minCost[src] = 0;

        queue<pair<int, int>> q; // {city, currentCost}
        q.push({src, 0});
        int stopsUsed = 0;

        while (!q.empty() && stopsUsed <= k) {
            int sz = static_cast<int>(q.size());
            while (sz-- > 0) {
                auto [u, cost] = q.front();
                q.pop();

                for (const auto& [v, price] : adj[u]) {
                    if (cost + price < minCost[v]) {
                        minCost[v] = cost + price;
                        q.push({v, minCost[v]});
                    }
                }
            }
            ++stopsUsed;
        }

        return (minCost[dst] == INF) ? -1 : minCost[dst];
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`for (int stops = 0; stops <= k; ++stops)`:** Runs `k + 1` relaxation rounds—allowing `0` intermediate stops (`1` flight), up to `k` intermediate stops (`k + 1` flights).
* **`vector<int> prevDist = dist;`:** Reading from `prevDist[u]` and writing to `dist[v]` ensures each round adds at most **one** edge to paths found in earlier rounds.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Limiting intermediate stops to `k` restricts paths to **at most `k + 1` edges**, which matches `k + 1` rounds of Bellman-Ford edge relaxation.

### Complexity Analysis
* **Time Complexity:** $O(K \cdot E)$ where $K$ is `k` and $E = \text{flights.size()}$.
* **Space Complexity:** $O(N)$ for `dist` and `prevDist`.

---

## 7. Common Mistakes to Avoid
* **Relaxing `dist[u]` instead of `prevDist[u]` inside the `flights` loop:** Allows multi-edge chains in a single step, exceeding `k` stops.
* **Using `INT_MAX` without overflow guard (`prevDist[u] + price`):** Use `1e9` (or `long long`) so `INF + price` never overflows `int`.

---

## 8. Follow-Up Questions
1. **How can you solve this with Dijkstra's algorithm?** Track `stops` alongside `{cost, node, stops}` and track `minStops[node]` (or allow pushing a node again if it arrives with **fewer stops** than previously seen).
