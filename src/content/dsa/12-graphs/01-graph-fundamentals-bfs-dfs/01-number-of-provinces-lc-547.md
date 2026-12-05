---
title: "Number of Provinces – LeetCode 547 (Medium)"
order: 1901
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Goldman Sachs, Atlassian, Salesforce]
---

# Number of Provinces – LeetCode 547 (Medium)

* **LeetCode Link:** [LeetCode 547 – Number of Provinces](https://leetcode.com/problems/number-of-provinces/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Fundamentals (Connected Components / DFS / BFS / DSU) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Goldman Sachs, Atlassian, Salesforce

---

## 1. Topic Explanation: Connected Components & Graph Traversal

A **connected component** of an undirected graph is a maximal group of vertices where every pair is connected by some path.

* `isConnected` is an `n × n` adjacency matrix: `isConnected[i][j] == 1` means cities `i` and `j` share an edge. It is symmetric.
* DFS and BFS both find components by starting a traversal at each still-unvisited vertex.
* Because the input is a matrix, scanning all possible neighbors costs `O(n²)` overall, even if few edges exist.

## 2. Problem Explanation

You are given an `n × n` matrix `isConnected`. Return the number of provinces, where cities belong to the same province if they are directly or indirectly connected.

For example, if city `0` connects to `1` and `1` connects to `2`, all three form one province even if `0` and `2` have no direct edge.

## 3. Examples & Step-by-Step Walkthrough

```text
isConnected = [
  [1, 1, 0, 0, 0],
  [1, 1, 1, 0, 0],
  [0, 1, 1, 0, 0],
  [0, 0, 0, 1, 1],
  [0, 0, 0, 1, 1]
]
```

* Starting at city `0` visits `{0, 1, 2}`: one province.
* The next unvisited city is `3`; traversing from it visits `{3, 4}`: a second province.
* All cities are visited, so the answer is `2`.

If every city is isolated, each unvisited city starts a new traversal and the answer is `n`. If the graph is one connected chain, the answer is `1`.

## 4. C++ Code Solutions

### Approach 1: Depth-First Search

```cpp
#include <vector>
using namespace std;

class Solution {
    void dfs(int node, const vector<vector<int>>& graph, vector<bool>& visited) {
        visited[node] = true;
        for (int neighbor = 0; neighbor < static_cast<int>(graph.size()); ++neighbor) {
            if (graph[node][neighbor] == 1 && !visited[neighbor]) {
                dfs(neighbor, graph, visited);
            }
        }
    }

public:
    int findCircleNum(vector<vector<int>>& isConnected) {
        int n = static_cast<int>(isConnected.size());
        vector<bool> visited(n, false);
        int provinces = 0;

        for (int city = 0; city < n; ++city) {
            if (!visited[city]) {
                ++provinces;
                dfs(city, isConnected, visited);
            }
        }
        return provinces;
    }
};
```

### Approach 2: Breadth-First Search

```cpp
#include <queue>
#include <vector>
using namespace std;

class Solution {
public:
    int findCircleNum(vector<vector<int>>& isConnected) {
        int n = static_cast<int>(isConnected.size());
        vector<bool> visited(n, false);
        int provinces = 0;

        for (int start = 0; start < n; ++start) {
            if (visited[start]) continue;
            ++provinces;
            queue<int> pending;
            pending.push(start);
            visited[start] = true;

            while (!pending.empty()) {
                int node = pending.front();
                pending.pop();
                for (int neighbor = 0; neighbor < n; ++neighbor) {
                    if (isConnected[node][neighbor] == 1 && !visited[neighbor]) {
                        visited[neighbor] = true;
                        pending.push(neighbor);
                    }
                }
            }
        }
        return provinces;
    }
};
```

## 5. Code Explanation

* The outer loop finds the next city not reached by an earlier traversal.
* Increment the count once per fresh start, not once per visited city.
* Mark a neighbor visited when enqueuing it in BFS; this prevents duplicate queue entries.
* DFS marks a node before exploring its neighbors, which prevents cycling indefinitely.

## 6. Key Intuition & Complexity

Each fresh DFS or BFS floods exactly one connected component. Once it finishes, every city in that province is marked and cannot start another traversal.

* **Time:** `O(n²)` due to scanning matrix rows.
* **Space:** `O(n)` for `visited` and the recursion stack or BFS queue.

## 7. Common Mistakes to Avoid

* Starting only from city `0`, which misses disconnected components.
* Counting each city rather than counting fresh traversal starts.
* Marking a BFS node visited only after removing it from the queue.

## 8. Follow-Up Questions

1. **How can DSU solve this?** Union each connected pair, then count distinct roots.
2. **How does an adjacency list change the complexity?** Traversal becomes `O(V + E)` for a graph represented by its vertices and edges.
3. **What if edges are directed?** The meaning of a group must be clarified; strongly connected components may be needed instead of undirected connected components.
