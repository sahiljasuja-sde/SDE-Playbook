---
title: "Network Delay Time – LeetCode 743 (Medium)"
order: 2545
difficulty: Medium
subsection: "Shortest Path Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap, shortest-path]
companies: [Amazon, Google, Meta, Microsoft]
---

# Network Delay Time – LeetCode 743 (Medium)

* **LeetCode Link:** [LeetCode 743 – Network Delay Time](https://leetcode.com/problems/network-delay-time/)
* **Priority:** **P1 – Must Do** *(Core weighted shortest-path pattern)*
* **Topic & Difficulty:** Dijkstra's Algorithm — **Medium**
* **Companies:** Amazon, Google, Meta, Microsoft

---

## 1. Topic Explanation: Dijkstra's Algorithm

For a graph with non-negative edge weights, Dijkstra's algorithm repeatedly finalizes the currently closest unprocessed node. A min-priority queue provides the next smallest tentative distance.

## 2. Problem Explanation

Directed weighted edges are given as `(u, v, time)`. A signal starts at node `k`. Return the time until every node has received it, or `-1` if some node is unreachable. The answer is the largest shortest-path distance from `k`.

## 3. Example & Walkthrough

```text
times = [[2,1,1], [2,3,1], [3,4,1]], n = 4, k = 2
```

The shortest arrival times are `dist[2]=0`, `dist[1]=1`, `dist[3]=1`, and `dist[4]=2`. The last arrival is at time `2`, so return `2`.

## 4. C++ Code Solution

```cpp
#include <algorithm>
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<vector<pair<int, int>>> graph(n + 1);
        for (const auto& edge : times) {
            graph[edge[0]].push_back({edge[1], edge[2]});
        }

        const int infinity = numeric_limits<int>::max();
        vector<int> distance(n + 1, infinity);
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pending;
        distance[k] = 0;
        pending.push({0, k});

        while (!pending.empty()) {
            auto [time, node] = pending.top();
            pending.pop();
            if (time != distance[node]) continue;

            for (const auto& [neighbor, weight] : graph[node]) {
                if (time + weight < distance[neighbor]) {
                    distance[neighbor] = time + weight;
                    pending.push({distance[neighbor], neighbor});
                }
            }
        }

        int delay = 0;
        for (int node = 1; node <= n; ++node) {
            if (distance[node] == infinity) return -1;
            delay = max(delay, distance[node]);
        }
        return delay;
    }
};
```

## 5. Code Explanation

The adjacency list stores each directed edge and its travel time. When a better route to a neighbor is found, the algorithm updates its distance and pushes the new candidate. Older candidates are discarded when popped if they no longer match the best-known distance.

## 6. Key Intuition & Complexity

The network's completion time is determined by the farthest node's shortest arrival time, not by the sum of all route times.

* **Time:** `O((V + E) log V)`.
* **Space:** `O(V + E)`.

## 7. Common Mistakes to Avoid

* Using Dijkstra when negative edge weights are allowed.
* Returning the sum of distances instead of their maximum.
* Forgetting to return `-1` if any node is unreachable.

## 8. Follow-Up Questions

1. How would Bellman-Ford change the solution if negative edges were allowed?
2. What would change if the network were undirected?
