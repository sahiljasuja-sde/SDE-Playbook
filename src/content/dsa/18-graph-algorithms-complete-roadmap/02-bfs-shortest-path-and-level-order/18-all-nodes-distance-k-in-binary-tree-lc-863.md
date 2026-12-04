---
title: "All Nodes Distance K in Binary Tree – LeetCode 863 (Medium)"
order: 2018
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree/
---
# All Nodes Distance K in Binary Tree – LeetCode 863 (Medium)

* **LeetCode Link:** [LeetCode 863 – All Nodes Distance K in Binary Tree](https://leetcode.com/problems/all-nodes-distance-k-in-binary-tree/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Tree-to-Undirected-Graph Conversion + BFS — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Uber

---

## 1. Topic Explanation: Moving Upward in a Tree via Parent Pointers
In a binary tree, each node has `left` and `right` child pointers, but **no `parent` pointer**. A node at distance `k` from `target` might lie:
* Downward in `target`'s `left` or `right` subtree, **or**
* **Upward** through `target`'s ancestors and then down into *other* subtrees.

By doing a quick DFS/BFS once to map `parent[child] = parentNode`, the binary tree becomes an **undirected graph** (neighbors of `x` are `x->left`, `x->right`, and `parent[x]`). A standard **BFS starting from `target`** for `k` levels then collects all nodes at exact distance `k` in $O(N)$ time!

---

## 2. Problem Explanation
Given the `root` of a binary tree, the value of a `target` node in the tree, and an integer `k`, return an array of the **values of all nodes that have a distance `k` from the `target` node**.

You can return the answer in **any order**. The distance between two nodes is the number of edges on the shortest path between them.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
        3
       / \
      5   1
     / \ / \
    6  2 0  8
      / \
     7   4
target = 5, k = 2
```
* Distance `0` from `5`: `[5]`
* Distance `1` from `5`: `[6, 2, 3]` (`3` is parent of `5`)
* Distance `2` from `5`: `[7, 4, 1]` (`7, 4` are children of `2`; `1` is reached via `5 -> 3 -> 1`)
* Answer: **`[7, 4, 1]`** (in any order).

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
#include <unordered_map>
#include <unordered_set>
using namespace std;

/*
struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};
*/

class Solution {
public:
    void mapParents(TreeNode* node, TreeNode* par, unordered_map<TreeNode*, TreeNode*>& parentMap) {
        if (!node) return;
        if (par) parentMap[node] = par;
        mapParents(node->left, node, parentMap);
        mapParents(node->right, node, parentMap);
    }

    vector<int> distanceK(TreeNode* root, TreeNode* target, int k) {
        if (k == 0) {
            return target ? vector<int>{target->val} : vector<int>{};
        }

        unordered_map<TreeNode*, TreeNode*> parentMap;
        mapParents(root, nullptr, parentMap);

        queue<TreeNode*> q;
        unordered_set<TreeNode*> visited;

        q.push(target);
        visited.insert(target);
        int currentDist = 0;

        while (!q.empty()) {
            int sz = static_cast<int>(q.size());
            if (currentDist == k) {
                vector<int> result;
                result.reserve(sz);
                for (int i = 0; i < sz; ++i) {
                    TreeNode* curr = q.front();
                    q.pop();
                    result.push_back(curr->val);
                }
                return result;
            }

            for (int i = 0; i < sz; ++i) {
                TreeNode* curr = q.front();
                q.pop();

                TreeNode* neighbours[3] = {
                    curr->left,
                    curr->right,
                    parentMap.count(curr) ? parentMap[curr] : nullptr
                };

                for (TreeNode* nxt : neighbours) {
                    if (nxt && !visited.count(nxt)) {
                        visited.insert(nxt);
                        q.push(nxt);
                    }
                }
            }
            ++currentDist;
        }

        return {};
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`mapParents` DFS:** Populates `parentMap[child] = par` for every non-root node so we can treat `parentMap[curr]` as a third neighbor alongside `curr->left` and `curr->right`.
* **Level-by-level BFS (`currentDist`):** Once `currentDist == k`, every node currently sitting in `q` is at exact distance `k` from `target`, so we drain `q` into `result` and return immediately.
* **`visited` set:** Essential because moving from `5` to parent `3` and then back to child `5` would otherwise cycle forever.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Adding parent links turns a rooted binary tree into an **unweighted undirected graph**, making distance-$k$ search a straightforward level-order BFS from `target`.

### Complexity Analysis
* **Time Complexity:** $O(N)$ — mapping parents visits all $N$ nodes once, and BFS visits each node at most once.
* **Space Complexity:** $O(N)$ — `parentMap`, `visited`, BFS queue, and DFS recursion stack each hold up to $O(N)$ nodes.

---

## 7. Common Mistakes to Avoid
* **Forgetting `visited`:** Traversing `5 -> 3 -> 5` revisits `5` at distance `2` if `visited` isn't tracked!
* **Handling `k == 0` improperly:** When `k == 0`, only `target` itself has distance `0`.
* **Using node values (`int`) instead of `TreeNode*` pointers in `visited`/`parentMap`:** Only safe if all node values are guaranteed unique; using `TreeNode*` pointers is always exact.

---

## 8. Follow-Up Questions
1. **What if you need all nodes at distance $\le k$?** Collect nodes into `result` at every level up to `currentDist <= k`.
2. **What if the tree is given as an adjacency list instead of binary tree pointers?** You already have undirected edges—just run BFS from `target` for `k` levels.
