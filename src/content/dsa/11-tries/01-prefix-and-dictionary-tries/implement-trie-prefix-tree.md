---
title: Implement Trie (Prefix Tree)
order: 72
subsection: Prefix and Dictionary Tries
difficulty: Medium
leetcode: https://leetcode.com/problems/implement-trie-prefix-tree/
tags: [dsa, cpp, trees, trie, design, string]
---

# LeetCode 208 — Implement Trie (Prefix Tree)

**LeetCode:** [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/)

## Problem Overview

Implement a **Trie (Prefix Tree)** supporting lowercase English words (`'a'`–`'z'`) with three operations:
- `insert(word)`: Inserts `word` into the prefix tree.
- `search(word)`: Returns `true` iff `word` was explicitly inserted.
- `startsWith(prefix)`: Returns `true` iff any previously inserted word begins with `prefix`.

**Example:**
```text
Input:  insert("apple"), search("apple"), search("app"), startsWith("app"), insert("app"), search("app")
Output: true, false, true, true
```

---

## Optimal Approach: Fixed 26-Way Child Array Trie (`TrieNode`)

### 1. Core Intuition

Each `TrieNode` represents one character transition along a prefix path:
- Store `array<TrieNode*, 26> children{}` initialized to `nullptr` and `bool isEnd = false`.
- **`insert(word)`:** Walk from `root`, allocating `new TrieNode()` whenever `curr->children[c - 'a'] == nullptr`, then mark `curr->isEnd = true` on the terminal node.
- **Shared helper `findNode(str)`:** Walk `curr = curr->children[c - 'a']`, returning `nullptr` immediately on any missing edge.
  - `search(word)` returns `node != nullptr && node->isEnd`.
  - `startsWith(prefix)` returns `node != nullptr`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class Trie {
    struct TrieNode {
        array<TrieNode*, 26> children{};
        bool isEnd = false;
    };

    TrieNode* root;

    TrieNode* findNode(const string& str) const {
        TrieNode* curr = root;
        for (char ch : str) {
            int idx = ch - 'a';
            if (!curr->children[idx]) {
                return nullptr;
            }
            curr = curr->children[idx];
        }
        return curr;
    }

public:
    Trie() : root(new TrieNode()) {}

    void insert(const string& word) {
        TrieNode* curr = root;
        for (char ch : word) {
            int idx = ch - 'a';
            if (!curr->children[idx]) {
                curr->children[idx] = new TrieNode();
            }
            curr = curr->children[idx];
        }
        curr->isEnd = true;
    }

    bool search(const string& word) const {
        TrieNode* node = findNode(word);
        return node != nullptr && node->isEnd;
    }

    bool startsWith(const string& prefix) const {
        return findNode(prefix) != nullptr;
    }
};
```

### 3. Detailed Dry Run

- `insert("apple")`: creates nodes `'a' -> 'p' -> 'p' -> 'l' -> 'e'` and marks `'e'.isEnd = true`.
- `search("app")`: `findNode("app")` returns second `'p'`, whose `isEnd == false` $\rightarrow$ `false`.
- `startsWith("app")`: `findNode("app") != nullptr` $\rightarrow$ `true`.
- `insert("app")`: marks second `'p'.isEnd = true`; subsequent `search("app")` returns `true`.

### 4. Why This Works

Direct `ch - 'a'` array indexing provides $O(1)$ deterministic transition time with zero hash collisions, making lookup runtime strictly proportional to query length $L$.

### 5. Important Edge Cases

- **Prefix inserted after longer word (`"apple"` then `"app"`):** Setting `curr->isEnd = true` on an existing internal node leaves downstream children intact.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L)$ per operation | Walks at most $L$ characters where $L$ is word/prefix length. |
| **Space** | $O(N \cdot L \cdot 26)$ worst-case | Up to 26 child pointers per allocated Trie node across $N$ inserted words. |

> **Interview Pattern:** Shared `findNode(prefix)` Trie Core. Unifies `search` (`node && node->isEnd`) and `startsWith` (`node != nullptr`) into one traversal helper.
