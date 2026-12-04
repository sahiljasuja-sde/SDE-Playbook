---
title: Word Search – LeetCode 79 (Medium)
order: 6
subsection: DSA
---

# Word Search – LeetCode 79 (Medium)

* **LeetCode Link:** [LeetCode 79 – Word Search](https://leetcode.com/problems/word-search/)
* **Section & Pattern:** Pattern 6 – Backtracking | 2D Grid DFS with Temporary Cell Marking
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Given an `m x n` grid of characters `board` and a string `word`, **return `true` if `word` exists in the grid**.

The word can be constructed from letters of **sequentially adjacent cells**, where adjacent cells are **horizontally or vertically neighboring** (`4`-directional; diagonal moves are **not** allowed). The **same letter cell may not be used more than once** in a single path.

### Examples
* **Example 1:**
  ```text
  board = [
    ["A","B","C","E"],
    ["S","F","C","S"],
    ["A","D","E","E"]
  ], word = "ABCCED"
  ```

Output: true.

Example 2: word = "ABCB" (reuses 'B' at (0, 1)) $\rightarrow$ Output: false.

## 2. Key Intuition: 4-Directional DFS + Mark Visited In-Place and Restore

From every starting cell (r, c) where board[r][c] == word[0], launch dfs(r, c, idx = 0):

If idx == static_cast<int>(word.size()) - 1, we matched the entire word $\to$ return true!

Temporarily mark board[r][c] as visited (char saved = board[r][c]; board[r][c] = '#';) so no path cycles back onto (r, c).

Explore all 4 neighbors (nr, nc) that are in bounds and satisfy board[nr][nc] == word[idx + 1]:

If dfs(nr, nc, idx + 1) returns true, restore board[r][c] = saved; and return true.

Restore board[r][c] = saved; (unchoose/backtrack) before returning false.

## 3. Detailed Step-by-Step Walkthrough

For word = "ABCCED":

Match 'A' at (0, 0) (idx = 0), mark '#'.

Step right to 'B' at (0, 1) (idx = 1), mark '#'.

Step right to 'C' at (0, 2) (idx = 2), mark '#'.

Step down to 'C' at (1, 2) (idx = 3), mark '#'.

Step down to 'E' at (2, 2) (idx = 4), mark '#'.

Step left to 'D' at (2, 1) (idx = 5 == word.size() - 1) $\to$ returns true!

## 4. C++ Solution ($O(M \cdot N \cdot 4^L)$ Worst-Case Time, $O(L)$ Stack Space)

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
private:
    static constexpr int dr[4] = {-1, 1, 0, 0};
    static constexpr int dc[4] = {0, 0, -1, 1};

    bool dfs(vector<vector<char>>& board, const string& word,
             int r, int c, int idx) {
        if (board[r][c] != word[idx]) {
            return false;
        }
        if (idx == static_cast<int>(word.size()) - 1) {
            return true;
        }

        char saved = board[r][c];
        board[r][c] = '#';

        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());

        for (int d = 0; d < 4; ++d) {
            int nr = r + dr[d];
            int nc = c + dc[d];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] != '#') {
                if (dfs(board, word, nr, nc, idx + 1)) {
                    board[r][c] = saved;
                    return true;
                }
            }
        }

        board[r][c] = saved;
        return false;
    }

public:
    bool exist(vector<vector<char>>& board, string word) {
        if (board.empty() || board[0].empty() || word.empty()) {
            return false;
        }

        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());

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

## 5. Complexity Analysis

**Time Complexity:** $O(M \cdot N \cdot 4^L)$ in the worst case where $L = \text{word.size()}$ (at most 3 non-backtracking directions after the first step, bounded by $4^L$).

**Space Complexity:** $O(L)$ recursion call stack depth (in-place marking uses $O(1)$ extra grid memory).

## 6. Common Mistakes to Avoid

Forgetting to restore board[r][c] = saved; when a branch returns false: Leaves '#' markers on the board and blocks other starting paths from using those cells.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you optimize if you have to search many words against the same board (Word Search II, LeetCode 212)?

**A:** Insert all target words into a Trie and run a single combined DFS over the board, pruning branches that do not correspond to any Trie prefix and removing matched words from the Trie once found.
---
