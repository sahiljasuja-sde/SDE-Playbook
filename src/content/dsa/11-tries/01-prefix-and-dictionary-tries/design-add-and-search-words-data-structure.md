---
title: Design Add and Search Words Data Structure
order: 73
subsection: Prefix and Dictionary Tries
difficulty: Medium
leetcode: https://leetcode.com/problems/design-add-and-search-words-data-structure/
tags: [dsa, cpp, trees, trie, dfs, backtracking]
---

# LeetCode 211 — Design Add and Search Words Data Structure

**LeetCode:** [Design Add and Search Words Data Structure](https://leetcode.com/problems/design-add-and-search-words-data-structure/)

## Problem Overview

Design a dictionary supporting `addWord(word)` and `search(word)` where `word` in `search` may contain wildcard `'.'` characters capable of matching **any single lowercase letter**.

**Example:**
```text
Input:  addWord("bad"), addWord("dad"), addWord("mad"), search("pad"), search("bad"), search(".ad"), search("b..")
Output: false, true, true, true
```

---

## Optimal Approach: Trie + Recursive Wildcard Branching DFS

### 1. Core Intuition

1. **`addWord(word)`:** Standard iterative Trie insertion marking `curr->isEnd = true`.
2. **`search(word)`:** Run `dfsSearch(word, idx, curr)`:
   - **Base case (`idx == word.size()`):** Return `curr->isEnd`.
   - **Wildcard (`word[idx] == '.'`):** Iterate over all 26 children of `curr`; if `child != nullptr && dfsSearch(word, idx + 1, child)`, return `true`. Return `false` if no branch succeeds.
   - **Exact letter (`word[idx] != '.'`):** Follow `TrieNode* next = curr->children[word[idx] - 'a']`; return `next != nullptr && dfsSearch(word, idx + 1, next)`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
using namespace std;

class WordDictionary {
    struct TrieNode {
        array<TrieNode*, 26> children{};
        bool isEnd = false;
    };

    TrieNode* root;

    bool dfsSearch(const string& word, size_t idx, TrieNode* curr) const {
        if (!curr) return false;
        if (idx == word.size()) return curr->isEnd;

        char ch = word[idx];
        if (ch == '.') {
            for (TrieNode* child : curr->children) {
                if (child && dfsSearch(word, idx + 1, child)) {
                    return true;
                }
            }
            return false;
        }

        return dfsSearch(word, idx + 1, curr->children[ch - 'a']);
    }

public:
    WordDictionary() : root(new TrieNode()) {}

    void addWord(const string& word) {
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
        return dfsSearch(word, 0, root);
    }
};
```

### 3. Detailed Dry Run

**Dictionary:** `{"bad", "dad", "mad"}`

- `search(".ad")`:
  - `idx = 0` (`'.'`): tries `'b'` $\rightarrow$ `'a'` $\rightarrow$ `'d'` (`idx = 3`, `isEnd == true`) $\rightarrow$ short-circuits and returns `true`.
- `search("pad")`:
  - `idx = 0` (`'p'`): `root->children['p' - 'a'] == nullptr` $\rightarrow$ immediately returns `false`.

### 4. Why This Works

Filtering words by length and shared prefixes inside a Trie prunes dead wildcard branches immediately instead of scanning every dictionary word linearly.

### 5. Important Edge Cases

- **Query of all dots (`"..."`):** Explores only paths of exact length `3` that end with `isEnd == true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L)$ for `addWord`; $O(26^k \cdot L)$ worst-case for `search` | Proportional to length $L$ for exact queries, branching only at $k$ wildcard `'.'` positions. |
| **Space** | $O(N \cdot L)$ Trie storage + $O(L)$ recursion depth | Recursion stack bounded by query length $L$. |

> **Interview Pattern:** Trie + Wildcard Branching DFS. Whenever pattern queries mix exact characters with `'.'` wildcards, combine $O(1)$ array jumps for fixed letters with child-loop recursion on `'.'`.
