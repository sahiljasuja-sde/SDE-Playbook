---
title: Find Duplicate Subtrees
order: 48
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/find-duplicate-subtrees/
tags: [dsa, cpp, trees, dfs, hashing, hash-map]
---

# LeetCode 652 — Find Duplicate Subtrees

**LeetCode:** [Find Duplicate Subtrees](https://leetcode.com/problems/find-duplicate-subtrees/)

## Problem

Given the `root` of a binary tree, return **all duplicate subtrees**. For each kind of duplicate subtree, return the root node of **any one** of them. Two trees are duplicate if they have the **same structure with the same node values**.

**Example:**
```text
Input:  root = [1, 2, 3, 4, null, 2, 4, null, null, 4]
Output: {{2, 4}, {4}}
Explanation: Subtree [2, 4] appears twice and leaf [4] appears three times.
```

---

## Optimal Approach: $O(n)$ Post-Order Subtree ID Compression (Merkle Triplet Hashing)

### 1. Core Intuition

Serializing full subtree strings (`to_string(val) + "," + leftStr + "," + rightStr`) takes $O(n^2)$ time and space because string lengths double up the tree!

Instead, assign every structurally unique subtree a compact **integer ID (`1, 2, 3, ...`)** in $O(1)$ per node:
1. Map `nullptr` to ID `0`.
2. Recursively obtain `int leftId = dfs(node->left)` and `int rightId = dfs(node->right)`.
3. Pack the 3-tuple `(node->val, leftId, rightId)` into a single 64-bit integer key:
   $$\text{signature} = \left(\text{uint64\_t}(\text{node}\rightarrow\text{val} + 256) \ll 32\right) \mid \left(\text{uint64\_t}(\text{leftId}) \ll 16\right) \mid \text{uint64\_t}(\text{rightId})$$
4. Look up `signature` in `unordered_map<uint64_t, int> sigToId` (assigning `nextId++` if unseen).
5. Increment `int freq = ++idCount[id]`; when **`freq == 2`**, push `node` into `res` (ensuring each duplicate structure is reported **exactly once** even if it appears 3+ times!).

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    int nextId = 1;
    unordered_map<uint64_t, int> sigToId;
    unordered_map<int, int> idCount;
    vector<TreeNode*> duplicates;

    int getSubtreeId(TreeNode* node) {
        if (!node) return 0;

        int leftId = getSubtreeId(node->left);
        int rightId = getSubtreeId(node->right);

        uint64_t sig = (static_cast<uint64_t>(node->val + 256) << 32) |
                       (static_cast<uint64_t>(leftId) << 16) |
                       static_cast<uint64_t>(rightId);

        auto [it, inserted] = sigToId.emplace(sig, nextId);
        if (inserted) {
            ++nextId;
        }

        int id = it->second;
        if (++idCount[id] == 2) {
            duplicates.push_back(node);
        }

        return id;
    }

public:
    vector<TreeNode*> findDuplicateSubtrees(TreeNode* root) {
        nextId = 1;
        sigToId.clear();
        idCount.clear();
        duplicates.clear();

        getSubtreeId(root);
        return duplicates;
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, 4, null, 2, 4, null, null, 4]`

- Leaf `4` (under left `2`): `sig = (260, 0, 0)` $\rightarrow$ assigned `id = 1`, `idCount[1] = 1`.
- Left `2`: `sig = (258, 1, 0)` $\rightarrow$ assigned `id = 2`, `idCount[2] = 1`.
- Leaf `4` (under middle `2`): `sig = (260, 0, 0)` $\rightarrow$ matches `id = 1`, `idCount[1] == 2` $\rightarrow$ `duplicates.push_back(4)`.
- Middle `2`: `sig = (258, 1, 0)` $\rightarrow$ matches `id = 2`, `idCount[2] == 2` $\rightarrow$ `duplicates.push_back(2)`.
- Rightmost leaf `4` (under `3`): `sig = (260, 0, 0)` $\rightarrow$ matches `id = 1`, `idCount[1] == 3` (`!= 2`, not pushed again).

**Final Output:** `{{4}, {2, 4}}`

### 4. Why This Works

Replacing variable-length subtree strings with fixed-width `(val, leftId, rightId)` integer IDs eliminates quadratic string copying and yields genuine linear $O(n)$ time and space.

### 5. Important Edge Cases

- **Subtree repeated 3 or more times:** Triggering strictly on `++idCount[id] == 2` guarantees each duplicate subtree is added once and only once.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ average | Constant-time 64-bit hash operations per node across $n$ nodes. |
| **Space** | $O(n)$ | `sigToId` and `idCount` store at most $n$ distinct subtree IDs. |

> **Interview Pattern:** Bottom-Up Subtree ID Interning (`(val, leftId, rightId) -> int id`). Always intern structural tuples into sequential integer IDs to avoid $O(n^2)$ string-serialization blowup.
That completes Batch 3 (Files 33–48: Patterns 5 & 6 — BST Properties & Tree Construction/Serialization) of Trees_Master_Guide.pdf (06-trees/). Say next to generate Batch 4 (Files 49–64: Patterns 7 & 8 — Tree DP & Distance K / Burning Tree / Graph Mapping).
