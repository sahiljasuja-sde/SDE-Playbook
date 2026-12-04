---
title: Word Search
order: 83
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/word-search/
tags: [dsa, cpp, faang-160, backtracking, dfs, matrix]
---

# LeetCode 79 — Word Search

**LeetCode:** [Word Search](https://leetcode.com/problems/word-search/)

## Problem

Given an `m x n` grid of characters `board` and a string `word`, return `true` if `word` exists in the grid. The word can be constructed from letters of sequentially adjacent cells (horizontally or vertically neighboring), and the **same letter cell may not be used more than once**.

**Example:**
```text
Input:  board = {{'A','B','C','E'}, {'S','F','C','S'}, {'A','D','E','E'}}, word = "ABCCED"
Output: true
Explanation: Path (0,0)->(0,1)->(0,2)->(1,2)->(2,2)->(2,1) spells "ABCCED" without revisiting any cell.
```

---

## Optimal Approach: In-Place Sentinel Grid Backtracking + Endpoint Rarity Pruning

### 1. Core Intuition

1. **Frequency & rarity pre-filter:**
   - If `word.size() > rows * cols`, return `false` immediately.
   - Count character frequencies on `board`; if any character in `word` lacks sufficient supply, return `false` in $O(M \cdot N)$ time before starting DFS.
   - If `boardFreq[word.back()] < boardFreq[word.front()]`, **reverse `word`** so DFS starts from the rarer endpoint—dramatically shrinking the initial branching factor!
2. **In-place sentinel marking:** When visiting `(r, c)` matching `word[idx]`, save `char saved = board[r][c]`, overwrite `board[r][c] = '#'` to block revisits in $O(1)$ space, explore the 4 orthogonal neighbors for `idx + 1`, and restore `board[r][c] = saved` on backtrack.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

class Solution {
    bool dfs(vector<vector<char>>& board, const string& word, int r, int c, int idx) {
        if (idx == static_cast<int>(word.size())) {
            return true;
        }
        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());

        if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] != word[idx]) {
            return false;
        }

        char saved = board[r][c];
        board[r][c] = '#';

        bool found = dfs(board, word, r + 1, c, idx + 1) ||
                     dfs(board, word, r - 1, c, idx + 1) ||
                     dfs(board, word, r, c + 1, idx + 1) ||
                     dfs(board, word, r, c - 1, idx + 1);

        board[r][c] = saved;
        return found;
    }

public:
    bool exist(vector<vector<char>>& board, string word) {
        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());
        if (static_cast<int>(word.size()) > rows * cols) {
            return false;
        }

        array<int, 128> boardFreq{};
        for (const auto& row : board) {
            for (char ch : row) {
                ++boardFreq[static_cast<unsigned char>(ch)];
            }
        }

        array<int, 128> wordFreq{};
        for (char ch : word) {
            unsigned char u = static_cast<unsigned char>(ch);
            if (++wordFreq[u] > boardFreq[u]) {
                return false;
            }
        }

        if (boardFreq[static_cast<unsigned char>(word.back())] <
            boardFreq[static_cast<unsigned char>(word.front())]) {
            reverse(word.begin(), word.end());
        }

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (board[r][c] == word[0] && dfs(board, word, r, c, 0)) {
                    return true;
                }
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `board` from example, `word = "ABCCED"`

- `boardFreq['A'] = 2`, `boardFreq['D'] = 1` $\rightarrow$ `'D'` is rarer than `'A'`, so `word` reverses to `"DECCBA"`.
- Starts only at the single `'D'` at `(2, 1)`:
  - `(2, 1) 'D'` $\rightarrow$ `(2, 2) 'E'` $\rightarrow$ `(1, 2) 'C'` $\rightarrow$ `(0, 2) 'C'` $\rightarrow$ `(0, 1) 'B'` $\rightarrow$ `(0, 0) 'A'` (`idx == 6` $\rightarrow$ returns `true`).

**Final Output:** `true`

### 4. Why This Works

Mutating `board[r][c] = '#'` and restoring `board[r][c] = saved` eliminates a separate $M \times N$ `visited` grid while preserving the caller's input grid intact upon exit.

### 5. Important Edge Cases & Follow-Ups

- **`1 x 1` grid (`board = {{'a'}}, word = "a"`):** Matches at `idx = 0`, recurses to `idx = 1 == word.size()`, and returns `true` before checking out-of-bounds neighbors.
- **Follow-up — Search a dictionary of $W$ words simultaneously (Word Search II, LC 212):** Insert all words into a **Trie** and run a single grid DFS, pruning matched Trie leaves to avoid redundant traversals.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N \cdot 3^L)$ | Up to $M \cdot N$ start cells; each step branches to at most 3 unvisited neighbors up to word length $L$. |
| **Space** | $O(L)$ | In-place `'#'` marking uses only $O(L)$ recursion stack depth. |

> **Interview Pattern:** In-Place Grid Sentinel (`saved = board[r][c]; board[r][c] = '#'; ... board[r][c] = saved;`) + Rarer-Endpoint Reversal Heuristic.
