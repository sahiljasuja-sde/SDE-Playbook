---
title: "Shortest Path with Alternating Colors – LeetCode 1129 (Medium)"
order: 2017
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/shortest-path-with-alternating-colors/
---
# Shortest Path with Alternating Colors – LeetCode 1129 (Medium)

* **LeetCode Link:** [LeetCode 1129 – Shortest Path with Alternating Colors](https://leetcode.com/problems/shortest-path-with-alternating-colors/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** State-Based BFS / Shortest Path with Edge Constraints — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: State-Based BFS (`(node, lastColor)`)
In an ordinary shortest-path BFS, a node `u` only needs to be visited once because any second visit to `u` takes at least as many edges as the first visit.

Here, edges have **two colors** (`RED` = `0`, `BLUE` = `1`), and consecutive edges along a path **must alternate colors**. Reaching node `u` via a **RED** edge vs. reaching node `u` via a **BLUE** edge gives you **different next-edge options** (`BLUE` next vs. `RED` next)! Therefore, a graph state is the pair **`(node, colorOfIncomingEdge)`**, and we maintain a `2 x n` `visited[node][color]` matrix.

---

## 2. Problem Explanation
You are given an integer `n`, the number of nodes in a directed graph where the nodes are labeled from `0` to `n - 1`. Each edge is red or blue in this graph, and there could be self-edges or parallel edges.

You are given two arrays `redEdges` and `blueEdges`:
* `redEdges[i] = [ai, bi]` indicates that there is a directed red edge from `ai` to `bi`.
* `blueEdges[j] = [uj, vj]` indicates that there is a directed blue edge from `uj` to `vj`.

Return an array `answer` of length `n`, where each `answer[x]` is the **length of the shortest path** from node `0` to node `x` such that the edge colors alternate along the path, or `-1` if such a path does not exist.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 3, redEdges = [[0,1],[1,2]], blueEdges = []
```
* Node `0`: distance `0`.
* Node `1`: reachable via red edge `0 -> 1` (dist `1`, last color `RED`).
* Node `2`: needs a `BLUE` edge from `1`, which does not exist (`redEdges` has `1 -> 2`, so two consecutive reds would be required) $\rightarrow$ `answer[2] = -1`.
* Result: **`[0, 1, -1]`**.

### Example 2
```text
n = 3, redEdges = [[0,1]], blueEdges = [[2,1]]
```
* `0 -> 1` (red, dist `1`), `1 -> 2`? No, `blueEdges` has `2 -> 1`. So `answer = [0, 1, -1]`.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<int> shortestAlternatingPaths(int n, vector<vector<int>>& redEdges, vector<vector<int>>& blueEdges) {
        // adj[color][u] -> list of neighbors v reachable via an edge of `color` (0 = red, 1 = blue)
        vector<vector<vector<int>>> adj(2, vector<vector<int>>(n));
        for (const auto& e : redEdges) {
            adj[0][e[0]].push_back(e[1]);
        }
        for (const auto& e : blueEdges) {
            adj[1][e[0]].push_back(e[1]);
        }

        // visited[node][lastColorUsed]
        vector<vector<bool>> visited(n, vector<bool>(2, false));
        vector<int> answer(n, -1);

        // {node, lastColor, dist} where lastColor = 0 (red), 1 (blue), -1 (none yet)
        queue<tuple<int, int, int>> q;
        q.push({0, -1, 0});
        visited[0][0] = true;
        visited[0][1] = true;
        answer[0] = 0;

        while (!q.empty()) {
            auto [u, lastColor, dist] = q.front();
            q.pop();

            if (answer[u] == -1) {
                answer[u] = dist;
            }

            // Determine which edge colors we are allowed to take next
            for (int nextColor = 0; nextColor <= 1; ++nextColor) {
                if (nextColor == lastColor) continue; // Must alternate

                for (int v : adj[nextColor][u]) {
                    if (!visited[v][nextColor]) {
                        visited[v][nextColor] = true;
                        q.push({v, nextColor, dist + 1});
                    }
                }
            }
        }

        return answer;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`adj[2][n]`:** Index `0` holds red adjacency lists; index `1` holds blue adjacency lists.
* **Starting state `{0, -1, 0}`:** At node `0`, `lastColor = -1` allows taking **either** a red edge (`nextColor = 0`) or a blue edge (`nextColor = 1`) as the first step, and `answer[0] = 0`.
* **`if (nextColor == lastColor) continue;`:** Enforces strict color alternation on every step after the first.
* **Updating `answer[u]` on first visit to `u`:** Because BFS processes states in non-decreasing `dist` order, the first time node `u` is reached (by either color), `dist` is the shortest alternating path length to `u`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Expand the vertex space from `n` nodes to `2 * n` `(node, lastColor)` states so `visited` doesn't block a valid alternating path that arrives at `u` via the *other* edge color.

### Complexity Analysis
* **Time Complexity:** $O(V + E_r + E_b)$ — at most $2n$ states are enqueued, and each edge is examined at most once per state color.
* **Space Complexity:** $O(V + E_r + E_b)$ for adjacency lists, `visited[n][2]`, and the BFS queue.

---

## 7. Common Mistakes to Avoid
* **Using a 1D `visited[n]` array instead of `visited[n][2]`:** Blocks reaching `u` via a blue edge after already reaching `u` via a red edge (which might be the only way to continue on a red edge!).
* **Forgetting `answer[0] = 0`:** Node `0` always has shortest path `0` to itself.

---

## 8. Follow-Up Questions
1. **What if edge colors must follow a 3-cycle pattern (`Red -> Blue -> Green -> Red...`)?** Expand state to `(node, stepMod3)` and track `visited[n][3]`.
