---
title: "Clone Graph – LeetCode 133 (Medium)"
order: 1908
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Meta, Amazon, Microsoft, Bloomberg, Uber, Apple]
leetcode: https://leetcode.com/problems/clone-graph/
---
# Clone Graph – LeetCode 133 (Medium)

* **LeetCode Link:** [LeetCode 133 – Clone Graph](https://leetcode.com/problems/clone-graph/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Fundamentals (DFS / BFS + Hash Map Node Mapping) — **Medium**
* **Companies:** Google, Meta, Amazon, Microsoft, Bloomberg, Uber, Apple

---

## 1. Topic Explanation: Deep Copying Cyclic Graphs with an Original-to-Clone Map
When deep-copying a graph that may contain **cycles** and **shared neighbors**, simply calling `new Node(curr->val)` recursively without memory causes **infinite recursion** on cycles and creates **duplicate copies** of shared nodes.

The standard pattern uses a hash map:
`unordered_map<Node*, Node*> cloned;`
* **Key:** Pointer to the original `Node*`.
* **Value:** Pointer to its single cloned `Node*`.
* **Dual role:** `cloned` both prevents infinite loops on cycles (acting as `visited`) and returns the exact cloned pointer whenever a neighbor is referenced again.

---

## 2. Problem Explanation
Given a reference of a node in a **connected undirected graph**, return a **deep copy (clone)** of the graph.

Each node in the graph contains an integer `val` (`1`-indexed, unique per node) and a `vector<Node*> neighbors`. If `node == nullptr`, return `nullptr`.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
adjList = [[2,4],[1,3],[2,4],[1,3]]
```
Nodes `1, 2, 3, 4` form a 4-cycle (`1-2-3-4-1`):
1. `dfs(1)`: `1` not in `cloned` $\rightarrow$ create `copy1 = new Node(1)`, store `cloned[1] = copy1`.
2. Explore neighbor `2`: `2` not in `cloned` $\rightarrow$ create `copy2 = new Node(2)`, store `cloned[2] = copy2`.
3. Explore neighbor `1` of `2`: `1` **is already in `cloned`** $\rightarrow$ immediately return `cloned[1]` (`copy1`) and push into `copy2->neighbors`.
4. Explore neighbor `3` of `2` $\rightarrow$ create `copy3`, explore `4` $\rightarrow$ create `copy4`, which links back to `cloned[1]` and `cloned[3]`.
5. Return `copy1`. Every node pointer is distinct from the original graph while preserving identical structure.

---

## 4. C++ Code Solutions

### Approach 1: DFS with Hash Map
```cpp
#include <vector>
#include <unordered_map>
using namespace std;

/*
class Node {
public:
    int val;
    vector<Node*> neighbors;
    Node() : val(0), neighbors(vector<Node*>()) {}
    Node(int _val) : val(_val), neighbors(vector<Node*>()) {}
    Node(int _val, vector<Node*> _neighbors) : val(_val), neighbors(_neighbors) {}
};
*/

class Solution {
public:
    unordered_map<Node*, Node*> cloned;

    Node* cloneGraph(Node* node) {
        if (node == nullptr) return nullptr;

        if (cloned.count(node)) {
            return cloned[node];
        }

        Node* copy = new Node(node->val);
        cloned[node] = copy;

        for (Node* neighbour : node->neighbors) {
            copy->neighbors.push_back(cloneGraph(neighbour));
        }

        return copy;
    }
};
```

### Approach 2: BFS with Hash Map
```cpp
#include <vector>
#include <queue>
#include <unordered_map>
using namespace std;

class SolutionBFS {
public:
    Node* cloneGraph(Node* node) {
        if (node == nullptr) return nullptr;

        unordered_map<Node*, Node*> cloned;
        cloned[node] = new Node(node->val);

        queue<Node*> q;
        q.push(node);

        while (!q.empty()) {
            Node* curr = q.front();
            q.pop();

            for (Node* neighbour : curr->neighbors) {
                if (!cloned.count(neighbour)) {
                    cloned[neighbour] = new Node(neighbour->val);
                    q.push(neighbour);
                }
                cloned[curr]->neighbors.push_back(cloned[neighbour]);
            }
        }

        return cloned[node];
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (node == nullptr) return nullptr;`:** Handles the empty graph edge case (`adjList = []`).
* **`cloned[node] = copy;` BEFORE recursing on neighbors:** Critical! Storing `cloned[node]` *before* looping through `node->neighbors` ensures that any back-edge or cycle pointing back to `node` finds `cloned[node]` immediately and terminates recursion cleanly.
* **`cloned[curr]->neighbors.push_back(cloned[neighbour]);` (BFS):** Whether `neighbour` was just created or already existed in `cloned`, `cloned[neighbour]` is guaranteed to exist at this line, so we wire the cloned edge immediately.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Separate **node creation** from **edge wiring** via an `original -> clone` lookup table so every vertex is allocated **once** and every edge is copied **once**.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ — each vertex is created once and each neighbor pointer is traversed once.
* **Space Complexity:** $O(V)$ for the `cloned` hash map plus the recursion stack / BFS queue.

---

## 7. Common Mistakes to Avoid
* **Inserting `cloned[node] = copy` *after* the neighbor loop in DFS:** Causes infinite recursion on any cycle (`1 -> 2 -> 1`).
* **Pushing original `neighbour` pointers into `copy->neighbors`:** Creates a shallow copy pointing back to the original graph instead of a deep copy.
* **Forgetting `node == nullptr`:** Causes null-pointer dereference on empty input.

---

## 8. Follow-Up Questions
1. **What if the graph is *disconnected* and you are given `vector<Node*> nodes`?** Run the exact same `cloneGraph` helper over every node in `nodes` while sharing a single `cloned` map.
2. **How is this related to *Copy List with Random Pointer* (LeetCode 138)?** It is the exact same `original -> clone` hash-map pattern applied to a graph of out-degree $\le 2$ (`next` and `random`).
