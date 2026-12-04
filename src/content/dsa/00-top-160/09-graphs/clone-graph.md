---
title: Clone Graph
order: 89
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/clone-graph/
tags: [dsa, cpp, faang-160, graphs, dfs, bfs, hash-map]
---

# LeetCode 133 — Clone Graph

**LeetCode:** [Clone Graph](https://leetcode.com/problems/clone-graph/)

## Problem

Given a reference of a node in a **connected undirected graph**, return a **deep copy** (clone) of the graph. Each node in the graph contains a value (`int`) and a list (`vector<Node*>`) of its neighbors.

**Example:**
```text
Input:  adjList = {{2, 4}, {1, 3}, {2, 4}, {1, 3}}
Output: Deep-copied 4-cycle graph with newly allocated Node objects and identical neighbor links.
```

---

## Optimal Approach: Memoized Original-to-Clone Hash Map DFS

### 1. Core Intuition

An undirected graph contains cycles (`1 <-> 2`), so naive recursion without memoization would loop infinitely:
1. Maintain `unordered_map<Node*, Node*> clones` mapping each visited original `Node*` to its newly allocated `Node*`.
2. In `dfs(node)`:
   - If `clones.count(node)` exists, immediately return `clones[node]` (breaking cycles and reusing shared nodes).
   - Otherwise create `Node* copy = new Node(node->val)` and **insert `clones[node] = copy` BEFORE recursing on `node->neighbors`** so back-edges encountering `node` find its clone already registered!
   - Append `dfs(nei)` to `copy->neighbors` for each `nei` in `node->neighbors`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Node {
public:
    int val;
    vector<Node*> neighbors;
    Node() : val(0), neighbors(vector<Node*>()) {}
    Node(int _val) : val(_val), neighbors(vector<Node*>()) {}
    Node(int _val, vector<Node*> _neighbors) : val(_val), neighbors(_neighbors) {}
};

class Solution {
    unordered_map<Node*, Node*> clones;

    Node* dfs(Node* node) {
        auto it = clones.find(node);
        if (it != clones.end()) {
            return it->second;
        }

        Node* copy = new Node(node->val);
        clones[node] = copy;

        copy->neighbors.reserve(node->neighbors.size());
        for (Node* nei : node->neighbors) {
            copy->neighbors.push_back(dfs(nei));
        }

        return copy;
    }

public:
    Node* cloneGraph(Node* node) {
        if (node == nullptr) return nullptr;
        clones.clear();
        return dfs(node);
    }
};
```

### 3. Detailed Dry Run

**Input:** `1 -- 2` (2-node cycle)

- `dfs(1)`: creates `1'`, stores `clones[1] = 1'`, calls `dfs(2)`.
- `dfs(2)`: creates `2'`, stores `clones[2] = 2'`, inspects neighbor `1` $\rightarrow$ `dfs(1)` hits `clones[1]` and immediately returns `1'`. `2'->neighbors = {1'}`. Returns `2'`.
- Back in `dfs(1)`: `1'->neighbors = {2'}`. Returns `1'`.

**Final Output:** `1'` connected to `2'`

### 4. Why This Works

Registering `clones[node] = copy` *prior* to traversing outgoing edges serves simultaneously as a `visited` set and a memoized pointer lookup table.

### 5. Important Edge Cases & Follow-Ups

- **Null input (`node == nullptr`) or isolated single node (`neighbors = {}`):** Handled cleanly, returning `nullptr` or a standalone cloned node.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(V + E)$ | Creates $V$ clone nodes and traverses each undirected edge twice ($2E$). |
| **Space** | $O(V)$ | Hash map stores $V$ pointer pairs plus $O(V)$ recursion stack depth. |

> **Interview Pattern:** Pre-Recursion Memoized Map (`clones[node] = copy` *before* neighbor recursion). Prevents infinite recursion on cyclic pointer graphs.
