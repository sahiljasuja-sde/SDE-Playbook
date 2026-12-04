---
title: Word Search II
order: 74
subsection: Prefix and Dictionary Tries
difficulty: Hard
leetcode: https://leetcode.com/problems/word-search-ii/
tags: [dsa, cpp, trees, trie, backtracking, matrix]
---

# LeetCode 212 — Word Search II

**LeetCode:** [Word Search II](https://leetcode.com/problems/word-search-ii/)

## Problem Overview

Given an $m \times n$ grid of lowercase characters `board` and a list of target `words`, return **all words** from the list that can be formed by sequentially adjacent (horizontal/vertical) grid cells without reusing any cell within the same word.

**Example:**
```text
Input:  board = {{'o','a','a','n'},{'e','t','a','e'},{'i','h','k','r'},{'i','f','l','v'}}, words = {"oath","pea","eat","rain"}
Output: {"oath", "eat"}
Explanation: Simultaneous Trie backtracking discovers both "oath" and "eat" in a single pass over the board.
```

---

## Optimal Approach: Trie-Guided Grid Backtracking with Reference-Counted Leaf Pruning

### 1. Core Intuition

Running single-word DFS separately for each word repeats identical prefix searches across the board. Instead, pack all `words` into a **Trie** and search the board **once**:
1. Store `string word` directly on terminal Trie nodes and maintain `int passCount` (number of active unfound words passing through each node).
2. During grid DFS at `(r, c)` with parent Trie node `curr`:
   - Look up `TrieNode* next = curr->children[ch - 'a']`. If `!next || next->passCount == 0`, prune immediately!
   - If `!next->word.empty()`, record `res.push_back(next->word)`, clear `next->word.clear()` (preventing duplicate hits), and increment `++found`.
   - Temporarily mark `board[r][c] = '#'`, explore all 4 neighbors accumulating `found`, restore `board[r][c] = ch`, and decrement `next->passCount -= found` so exhausted branches are **never entered again**!

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
#include <vector>
using namespace std;

class Solution {
    struct TrieNode {
        array<TrieNode*, 26> children{};
        string word;
        int passCount = 0;
    };

    void insertWord(TrieNode* root, const string& w) {
        TrieNode* curr = root;
        for (char ch : w) {
            int idx = ch - 'a';
            if (!curr->children[idx]) {
                curr->children[idx] = new TrieNode();
            }
            curr = curr->children[idx];
            ++curr->passCount;
        }
        curr->word = w;
    }

    int dfs(vector<vector<char>>& board, int r, int c,
            TrieNode* parent, vector<string>& res) {
        char ch = board[r][c];
        TrieNode* curr = parent->children[ch - 'a'];
        if (!curr || curr->passCount == 0) {
            return 0;
        }

        int found = 0;
        if (!curr->word.empty()) {
            res.push_back(std::move(curr->word));
            curr->word.clear();
            ++found;
        }

        board[r][c] = '#';
        static constexpr int dr[4] = {-1, 1, 0, 0};
        static constexpr int dc[4] = {0, 0, -1, 1};

        int m = static_cast<int>(board.size());
        int n = static_cast<int>(board[0].size());

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < m && nc >= 0 && nc < n &&
                board[nr][nc] != '#') {
                found += dfs(board, nr, nc, curr, res);
            }
        }

        board[r][c] = ch;
        curr->passCount -= found;
        return found;
    }

public:
    vector<string> findWords(vector<vector<char>>& board,
                             vector<string>& words) {
        TrieNode* root = new TrieNode();
        for (const string& w : words) {
            insertWord(root, w);
        }

        vector<string> res;
        int m = static_cast<int>(board.size());
        int n = static_cast<int>(board[0].size());

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                dfs(board, r, c, root, res);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `board` above, `words = {"oath", "pea", "eat", "rain"}`

- Starting at `(0, 0)` (`'o'`): follows `'o' -> 'a' -> 't' -> 'h'`, collects `"oath"`, clears `word`, and decrements `passCount` along `'o' -> 'a' -> 't' -> 'h'` to `0`.
- Any future cell starting with `'o'` sees `passCount == 0` and prunes in $O(1)$.
- Starting at `(1, 3)` (`'e'`): follows `'e' -> 'a' -> 't'`, collects `"eat"`.

**Final Output:** `{"oath", "eat"}`

### 4. Why This Works

Decrementing `curr->passCount -= found` dynamically prunes matched words from the Trie as the search progresses, preventing worst-case exponential re-exploration on dense boards.

### 5. Important Edge Cases

- **Same word reachable via multiple paths on `board`:** Clearing `curr->word.clear()` upon first match guarantees each word appears at most once in `res`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N \cdot 3^{L - 1} + \sum |w|)$ | Each cell branches into at most 3 unvisited neighbors up to max word length $L$, pruned dynamically as words are found. |
| **Space** | $O(\sum |w|)$ | Trie storage for all characters across `words` plus $O(L)$ recursion stack. |

> **Interview Pattern:** Multi-Target Trie Backtracking + `passCount` Dynamic Pruning. Always clear terminal strings and decrement path reference counts upon match to eliminate duplicate work.
