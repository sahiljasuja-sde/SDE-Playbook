---
title: Network Delay Time
order: 102
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/network-delay-time/
tags: [dsa, cpp, faang-160, graphs, dijkstra, shortest-path, heap]
---

# LeetCode 743 — Network Delay Time

**LeetCode:** [Network Delay Time](https://leetcode.com/problems/network-delay-time/)

## Problem

You are given a network of `n` nodes, labeled from `1` to `n`, and a list of directed travel times `times[i] = (u_i, v_i, w_i)` where `u_i` is the source node, `v_i` is the target node, and `w_i >= 0` is the time it takes for a signal to travel from source to target. Send a signal from a given node `k`. Return the **minimum time** it takes for all the `n` nodes to receive the signal, or `-1` if it is impossible for all `n` nodes to receive the signal.

**Example:**
```text
Input:  times = {{2, 1, 1}, {2, 3, 1}, {3, 4, 1}}, n = 4, k = 2
Output: 2
Explanation: Shortest arrival times from source 2 are {1: 1, 2: 0, 3: 1, 4: 2}; max arrival time is 2.
```

---

## Optimal Approach: Dijkstra's Single-Source Shortest Path with Lazy-Deletion Min-Heap

### 1. Core Intuition

All edge weights `w_i` are non-negative (`w_i >= 0`), so **Dijkstra's algorithm** computes the exact earliest signal arrival time `dist[v]` for every node `v` from source `k`:
1. Build directed weighted adjacency lists `adj[u].emplace_back(v, w)` for 1-indexed nodes `1 .. n`.
2. Initialize `vector<int> dist(n + 1, INT_MAX)` with `dist[k] = 0`, and push `{0, k}` into a Min-Heap `priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> pq`.
3. While `!pq.empty()`:
   - Pop `{d, u}`.
   - **Stale entry skip:** `if (d > dist[u]) continue;` (since we push updated distances lazily rather than implementing decrease-key).
   - Relax each outgoing edge `(v, w)` from `u`: if `dist[u] + w < dist[v]`, update `dist[v] = dist[u] + w` and push `{dist[v], v}`.
4. Take `ans = *max_element(dist.begin() + 1, dist.end())`; return `ans == INT_MAX ? -1 : ans`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<vector<pair<int, int>>> adj(n + 1);
        for (const auto& t : times) {
            adj[t[0]].emplace_back(t[1], t[2]);
        }

        vector<int> dist(n + 1, INT_MAX);
        dist[k] = 0;

        using State = pair<int, int>; // {distance, node}
        priority_queue<State, vector<State>, greater<State>> pq;
        pq.emplace(0, k);

        while (!pq.empty()) {
            auto [d, u] = pq.top();
            pq.pop();

            if (d > dist[u]) continue;

            for (auto [v, w] : adj[u]) {
                if (d + w < dist[v]) {
                    dist[v] = d + w;
                    pq.emplace(dist[v], v);
                }
            }
        }

        int maxWait = *max_element(dist.begin() + 1, dist.end());
        return (maxWait == INT_MAX) ? -1 : maxWait;
    }
};
```

### 3. Detailed Dry Run

**Input:** `times = {{2, 1, 1}, {2, 3, 1}, {3, 4, 1}}`, `n = 4`, `k = 2`

- Init: `dist = [INF, INF, 0, INF, INF]`, `pq = {{0, 2}}`.
- Pop `{0, 2}`: relaxes `1` (`dist[1] = 1`) and `3` (`dist[3] = 1`) $\rightarrow$ `pq = {{1, 1}, {1, 3}}`.
- Pop `{1, 1}`: no outgoing edges.
- Pop `{1, 3}`: relaxes `4` (`dist[4] = 2`) $\rightarrow$ `pq = {{2, 4}}`.
- Pop `{2, 4}`: no outgoing edges.
- `max_element(dist[1..4]) = max({1, 0, 1, 2}) = 2`.

**Final Output:** `2`

### 4. Why This Works

With non-negative edge weights, popping `{d, u}` with `d == dist[u]` guarantees no future path can reach `u` faster, so `dist[u]` is permanently finalized upon first pop.

### 5. Important Edge Cases & Follow-Ups

- **Disconnected node (`dist[v] == INT_MAX`):** `max_element` returns `INT_MAX`, triggering `-1`.
- **Zero-weight edges (`w_i == 0`):** Handled accurately because relaxation checks strict inequality `d + w < dist[v]`, avoiding zero-cycle infinite loops.
- **Follow-up — Negative edge weights or at most `K` stops (LC 787):** Switch from Dijkstra to **Bellman-Ford / SPFA** ($O(K \cdot E)$) since negative weights invalidate Dijkstra's greedy finalization invariant.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O((V + E) \log V)$ | At most $E$ heap insertions and pops of cost $O(\log E) = O(\log V)$ each. |
| **Space** | $O(V + E)$ | Adjacency list stores $E$ edges; `dist` and `pq` store $O(V + E)$ states. |

> **Interview Pattern:** Lazy-Deletion Dijkstra (`if (d > dist[u]) continue;` + `{dist, node}` Min-Heap). Memorize this exact template for all non-negative weighted shortest-path problems.
