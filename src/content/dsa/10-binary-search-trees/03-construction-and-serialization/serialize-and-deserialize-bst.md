---
title: Serialize and Deserialize BST
order: 46
subsection: Construction and Serialization
difficulty: Medium
leetcode: https://leetcode.com/problems/serialize-and-deserialize-bst/
tags: [dsa, cpp, trees, bst, dfs, design]
---

# LeetCode 449 — Serialize and Deserialize BST

**LeetCode:** [Serialize and Deserialize BST](https://leetcode.com/problems/serialize-and-deserialize-bst/)

## Problem

Design an algorithm to serialize and deserialize a **Binary Search Tree**. Your encoded string should be **as compact as possible** (no redundant null sentinel characters).

**Example:**
```text
Input:  root = [2, 1, 3]
Output: [2, 1, 3]
Explanation: Compact preorder string "2,1,3," reconstructs the exact BST using (lowerBound, upperBound) constraints.
```

---

## Optimal Approach: Null-Free Preorder Encoding + `(lower, upper)` BST Bound Decoding

### 1. Core Intuition

Because a BST's structure is **uniquely determined by its preorder traversal alone** (without any `'#'` null markers!), we save over 50% of serialized storage:
1. **Serialize:** Emit `to_string(node->val) + ","` in preorder (`Root -> Left -> Right`), skipping `nullptr` completely.
2. **Deserialize:** Parse integers sequentially while passing `(lowerBound, upperBound)`:
   - Peek at the next integer `val` at `pos` without consuming it yet.
   - If `val < lowerBound || val > upperBound`, `val` belongs to an ancestor's right subtree—return `nullptr` without advancing `pos`!
   - Otherwise advance `pos`, create `new TreeNode(val)`, and recurse left with `(lowerBound, val)` and right with `(val, upperBound)`.

### 2. Optimal C++ Solution

```cpp
#include <climits>
#include <string>
using namespace std;

class Codec {
    void serializePreorder(TreeNode* node, string& out) {
        if (!node) return;
        out += to_string(node->val);
        out.push_back(',');
        serializePreorder(node->left, out);
        serializePreorder(node->right, out);
    }

    TreeNode* deserializeBST(const string& data, size_t& pos,
                             int lowerBound, int upperBound) {
        if (pos >= data.size()) return nullptr;

        size_t comma = data.find(',', pos);
        int val = stoi(data.substr(pos, comma - pos));

        if (val < lowerBound || val > upperBound) {
            return nullptr;
        }

        pos = comma + 1;
        TreeNode* root = new TreeNode(val);
        root->left = deserializeBST(data, pos, lowerBound, val);
        root->right = deserializeBST(data, pos, val, upperBound);
        return root;
    }

public:
    string serialize(TreeNode* root) {
        string out;
        serializePreorder(root, out);
        return out;
    }

    TreeNode* deserialize(string data) {
        size_t pos = 0;
        return deserializeBST(data, pos, INT_MIN, INT_MAX);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [2, 1, 3]`

1. `serialize` emits `"2,1,3,"`.
2. `deserialize`:
   - Reads `2` in `[-inf, +inf]` $\rightarrow$ consumes `2`:
     - `2->left` peeks `1` in `[-inf, 2]` $\rightarrow$ consumes `1` (next token `3 > 1` and `3 > 2` return `nullptr`).
     - `2->right` peeks `3` in `[2, +inf]` $\rightarrow$ consumes `3`.

**Final Output:** `[2, 1, 3]`

### 4. Why This Works

Eliminating `'#'` markers shrinks payload size from $2n + 1$ tokens down to $n$ tokens while preserving $O(n)$ serialization and $O(n)$ deserialization.

### 5. Important Edge Cases

- **Empty tree (`nullptr`):** `serialize` returns `""`, and `pos >= data.size()` immediately returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each of the $n$ values is consumed once in preorder. |
| **Space** | $O(n)$ | Compact $n$-token serialized string plus $O(H)$ recursion stack. |

> **Interview Pattern:** Null-Sentinel-Free BST Preorder Codec. Exploit BST value bounds during deserialization to cut encoded size in half compared to LC 297.
