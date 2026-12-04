---
title: Serialize and Deserialize Binary Tree
order: 67
subsection: "Trees & Tries"
difficulty: Hard
leetcode: https://leetcode.com/problems/serialize-and-deserialize-binary-tree/
tags: [dsa, cpp, faang-160, trees, binary-tree, dfs, design]
---

# LeetCode 297 — Serialize and Deserialize Binary Tree

**LeetCode:** [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/)

## Problem

Design an algorithm to **serialize** a binary tree into a string and **deserialize** that string back into the exact original tree structure.

**Example:**
```text
Input:  root = [1, 2, 3, null, null, 4, 5]
Output: [1, 2, 3, null, null, 4, 5]
Explanation: Pre-order DFS encoding explicit null sentinels ("#") uniquely determines any binary tree without needing a second traversal.
```

---

## Optimal Approach: Pre-Order DFS Encoding with Explicit Null Markers (`#`)

### 1. Core Intuition

Normally, recovering a binary tree requires *two* traversals (e.g., preorder + inorder). However, recording **explicit null child sentinels (`#`)** in a single pre-order traversal makes the structure **100% unambiguous**:
- **Serialize (`Root -> Left -> Right`):** Append `"#,"` when `node == nullptr`; otherwise append `to_string(node->val) + ","` and recurse on `left` and `right`.
- **Deserialize:** Advance a string cursor `pos` token-by-token separated by `','`:
  - Read the next token up to `','`.
  - If the token is `"#"`, return `nullptr`.
  - Otherwise allocate `TreeNode* node = new TreeNode(stoi(token))`, then recursively reconstruct `node->left` and `node->right` in exact pre-order sequence!

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};

class Codec {
    void serializeDfs(TreeNode* node, string& out) {
        if (node == nullptr) {
            out += "#,";
            return;
        }
        out += to_string(node->val);
        out.push_back(',');
        serializeDfs(node->left, out);
        serializeDfs(node->right, out);
    }

    TreeNode* deserializeDfs(const string& data, size_t& pos) {
        size_t comma = data.find(',', pos);
        string token = data.substr(pos, comma - pos);
        pos = comma + 1;

        if (token == "#") {
            return nullptr;
        }

        TreeNode* node = new TreeNode(stoi(token));
        node->left = deserializeDfs(data, pos);
        node->right = deserializeDfs(data, pos);
        return node;
    }

public:
    string serialize(TreeNode* root) {
        string out;
        serializeDfs(root, out);
        return out;
    }

    TreeNode* deserialize(string data) {
        size_t pos = 0;
        return deserializeDfs(data, pos);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, null, null, 4, 5]`

- `serialize` produces: `"1,2,#,#,3,4,#,#,5,#,#,"`.
- `deserialize`:
  - Reads `"1"` $\rightarrow$ creates `1`; reads `"2"` $\rightarrow$ creates `2`; reads `"#"` (`2->left = nullptr`); reads `"#"` (`2->right = nullptr`).
  - Reads `"3"` $\rightarrow$ creates `3`; reads `"4,#,#"` $\rightarrow$ `3->left = 4`; reads `"5,#,#"` $\rightarrow$ `3->right = 5`.

**Final Output:** Reconstructed `[1, 2, 3, null, null, 4, 5]`

### 4. Why This Works

A binary tree with $n$ nodes has exactly $n + 1$ null child pointers, so the pre-order token stream always contains $2n + 1$ comma-delimited tokens and self-terminates cleanly without needing external length metadata.

### 5. Important Edge Cases & Follow-Ups

- **Empty tree (`root == nullptr`):** Serializes to `"#,"` and deserializes back to `nullptr`.
- **Negative and multi-digit node values (`-1000`):** Comma delimiters separate `-1000` cleanly for `stoi`.
- **Follow-up — Serialize and Deserialize BST (LC 449):** Because BST order uniquely determines splits, omit `#` markers altogether and deserialize using `(minVal, maxVal)` bounds (LC 98) for a more compact payload!

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `serialize` and `deserialize` process $2n + 1$ tokens in linear time. |
| **Space** | $O(n)$ | Output string holds $2n + 1$ tokens and recursion uses $O(h)$ call stack frames. |

> **Interview Pattern:** Null-Augmented Pre-Order Codec (`"val,"` / `"#,"` + `size_t& pos` cursor). Avoid splitting into a `vector<string>` upfront to save an extra $O(n)$ token array allocation.
