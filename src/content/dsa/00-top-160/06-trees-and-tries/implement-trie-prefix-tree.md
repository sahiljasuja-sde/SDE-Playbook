---
title: Implement Trie (Prefix Tree)
order: 68
subsection: "Trees & Tries"
difficulty: Medium
leetcode: https://leetcode.com/problems/implement-trie-prefix-tree/
tags: [dsa, cpp, faang-160, trie, trees, design, string]
---

# LeetCode 208 — Implement Trie (Prefix Tree)

**LeetCode:** [Implement Trie (Prefix Tree)](https://leetcode.com/problems/implement-trie-prefix-tree/)

## Problem

A **trie** (prefix tree) is a tree data structure used to efficiently store and retrieve keys in a dataset of lowercase English strings. Implement the `Trie` class:
- `Trie()` Initializes the trie object.
- `void insert(String word)` Inserts the string `word` into the trie.
- `boolean search(String word)` Returns `true` if the string `word` is in the trie (inserted before), and `false` otherwise.
- `boolean startsWith(String prefix)` Returns `true` if there is a previously inserted string `word` that has the prefix `prefix`, and `false` otherwise.

**Example:**
```text
Input:  insert("apple"), search("apple"), search("app"), startsWith("app"), insert("app"), search("app")
Output: true, false, true, true
Explanation: Each node holds a 26-way child pointer table and an isEnd terminal flag.
```

---

## Optimal Approach: 26-Way Fixed-Alphabet Prefix Tree

### 1. Core Intuition

Factor out common string prefixes into shared root-to-node paths where each edge corresponds to one character `'a'..'z'`:
1. Each `TrieNode` stores `TrieNode* children[26]{}` (zero-initialized to `nullptr`) and `bool isEnd = false`.
2. **`insert(word)`:** Walk `curr` character by character, allocating `new TrieNode()` whenever `curr->children[c - 'a'] == nullptr`; mark `curr->isEnd = true` at the final node.
3. **`findNode(str)` helper:** Walk `curr` along `str`, returning `nullptr` as soon as any edge is missing.
4. **`search(word)`** returns `node != nullptr && node->isEnd`, while **`startsWith(prefix)`** returns `node != nullptr`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Trie {
    struct TrieNode {
        TrieNode* children[26]{};
        bool isEnd = false;
    };

    TrieNode* root;

    TrieNode* findNode(const string& s) const {
        TrieNode* curr = root;
        for (char ch : s) {
            int idx = ch - 'a';
            if (curr->children[idx] == nullptr) {
                return nullptr;
            }
            curr = curr->children[idx];
        }
        return curr;
    }

public:
    Trie() : root(new TrieNode()) {}

    void insert(string word) {
        TrieNode* curr = root;
        for (char ch : word) {
            int idx = ch - 'a';
            if (curr->children[idx] == nullptr) {
                curr->children[idx] = new TrieNode();
            }
            curr = curr->children[idx];
        }
        curr->isEnd = true;
    }

    bool search(string word) {
        TrieNode* node = findNode(word);
        return node != nullptr && node->isEnd;
    }

    bool startsWith(string prefix) {
        return findNode(prefix) != nullptr;
    }
};
```

### 3. Detailed Dry Run

- `insert("apple")`: creates path `root -> 'a' -> 'p' -> 'p' -> 'l' -> 'e'` and marks `'e'.isEnd = true`.
- `search("apple")`: `findNode("apple")` reaches `'e'` with `isEnd == true` $\rightarrow$ `true`.
- `search("app")`: `findNode("app")` reaches the second `'p'`, where `isEnd == false` $\rightarrow$ `false`.
- `startsWith("app")`: `findNode("app") != nullptr` $\rightarrow$ `true`.
- `insert("app")`: traverses existing `'a' -> 'p' -> 'p'` and marks `'p'.isEnd = true`.
- `search("app")`: now `isEnd == true` $\rightarrow$ `true`.

### 4. Why This Works

Sharing `findNode(const string&)` between `search` and `startsWith` eliminates duplicate traversal logic while delivering $O(L)$ prefix queries independent of how many words are stored in the dictionary.

### 5. Important Edge Cases & Follow-Ups

- **Prefix of an existing word (`insert("apple")`, then `insert("app")`):** Only toggles `isEnd = true` on the existing `'p'` node without overwriting its `'l'` child pointer.
- **Follow-up — Wildcard `.` search (LC 211) or 2D Grid Word Search II (LC 212):** Branch across all non-null `children[0..25]` when encountering `'.'`, and prune matched leaf nodes in LC 212 to avoid redundant DFS branches.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L)$ per operation | Traverses at most $L$ character edges ($L = \text{word/prefix length}$) with $O(1)$ array indexing. |
| **Space** | $O(\Sigma L_i)$ | Worst-case nodes equals total characters across all inserted words when no prefixes overlap. |

> **Interview Pattern:** Shared `findNode` Helper + Terminal `isEnd` Flag. Foundation for Autocomplete Systems, LC 211 (Add and Search Words), and LC 212 (Word Search II).
