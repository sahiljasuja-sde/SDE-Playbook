---
title: Serialize and Deserialize Binary Tree
order: 43
subsection: Construction, Serialization, and Encodings
difficulty: Hard
leetcode: https://leetcode.com/problems/serialize-and-deserialize-binary-tree/
tags: [dsa, cpp, trees, dfs, design, string]
---

# LeetCode 297 — Serialize and Deserialize Binary Tree

**LeetCode:** [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/)

## Problem

Design an algorithm to serialize a binary tree into a string and deserialize that string back to the original tree structure.

**Example:**
```text
Input:  root = [1, 2, 3, null, null, 4, 5]
Output: [1, 2, 3, null, null, 4, 5]
Explanation: Preorder encoding "1,2,#,#,3,4,#,#,5,#,#," uniquely reconstructs the exact tree with null sentinels.
```

---

## Optimal Approach: Preorder DFS Encoding with `'#'` Null Sentinels & Cursor Parsing

### 1. Core Intuition

A single preorder traversal **with explicit null markers (`'#'`)** uniquely determines any binary tree without needing an inorder traversal:
- **Serialize (`Root -> Left -> Right`):** Append `to_string(node->val) + ","` for non-null nodes and `"#,"` for `nullptr`.
- **Deserialize:** Advance a single string index `size_t pos = 0`:
  - Extract the next comma-delimited token up to `data.find(',', pos)`.
  - If token is `"#"`, return `nullptr`.
  - Otherwise allocate `new TreeNode(stoi(token))`, recursively deserialize `root->left`, and recursively deserialize `root->right` (because `pos` is passed by reference, `left` consumes its entire subtree before `right` begins!).

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Codec {
    void serializeDFS(TreeNode* node, string& out) {
        if (!node) {
            out += "#,";
            return;
        }
        out += to_string(node->val);
        out.push_back(',');
        serializeDFS(node->left, out);
        serializeDFS(node->right, out);
    }

    TreeNode* deserializeDFS(const string& data, size_t& pos) {
        size_t comma = data.find(',', pos);
        string token = data.substr(pos, comma - pos);
        pos = comma + 1;

        if (token == "#") {
            return nullptr;
        }

        TreeNode* root = new TreeNode(stoi(token));
        root->left = deserializeDFS(data, pos);
        root->right = deserializeDFS(data, pos);
        return root;
    }

public:
    string serialize(TreeNode* root) {
        string out;
        serializeDFS(root, out);
        return out;
    }

    TreeNode* deserialize(string data) {
        size_t pos = 0;
        return deserializeDFS(data, pos);
    }
};
```

### 3. Detailed Dry Run

**Input:** `root = [1, 2, 3, null, null, 4, 5]`

1. `serialize(root)` produces `"1,2,#,#,3,4,#,#,5,#,#,"`.
2. `deserialize`:
   - Reads `"1"` $\rightarrow$ creates `1`:
     - `1->left`: reads `"2"`, then `"#"` (left), `"#"` (right) $\rightarrow$ returns leaf `2`.
     - `1->right`: reads `"3"`:
       - `3->left`: reads `"4"`, `"#"`, `"#"` $\rightarrow$ leaf `4`.
       - `3->right`: reads `"5"`, `"#"`, `"#"` $\rightarrow$ leaf `5`.

**Final Output:** `[1, 2, 3, null, null, 4, 5]`

### 4. Why This Works

Explicit `'#'` markers remove structural ambiguity in $O(1)$ amortized characters per node, and passing `size_t& pos` by reference parses in strict $O(n)$ time without allocating an array of split tokens.

### 5. Important Edge Cases

- **Empty tree (`nullptr`):** Serializes to `"#,"`, and `deserialize("#,")` immediately sees `"#"` and returns `nullptr`.
- **Negative values (`-1000`):** `stoi("-1000")` parses negative integers cleanly because `','` is the sole delimiter.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both `serialize` and `deserialize` process $2n + 1$ tokens in a single pass. |
| **Space** | $O(n)$ | Serialized string holds $2n + 1$ tokens plus $O(H)$ recursion stack. |

> **Interview Pattern:** Preorder + Null Sentinel (`"#,"`) + Reference Cursor `pos`. Simplest $O(n)$ general tree codec with zero extra queues or token arrays.
