---
title: Surrounded Regions
order: 93
subsection: "Graphs"
difficulty: Medium
leetcode: https://leetcode.com/problems/surrounded-regions/
tags: [dsa, cpp, faang-160, graphs, dfs, bfs, matrix]
---

# LeetCode 130 — Surrounded Regions

**LeetCode:** [Surrounded Regions](https://leetcode.com/problems/surrounded-regions/)

## Problem

You are given an `m x n` matrix `board` containing `'X'` and `'O'`. Capture all regions that are **4-directionally surrounded** by `'X'` by flipping all `'O'`s into `'X'`s in-place. An `'O'` region on the border (or connected to an `'O'` on the border) is **not** surrounded and must remain `'O'`.

**Example:**
```text
Input:  board = {{'X','X','X','X'},
                 {'X','O','O','X'},
                 {'X','X','O','X'},
                 {'X','O','X','X'}}
Output: {{'X','X','X','X'},
         {'X','X','X','X'},
         {'X','X','X','X'},
         {'X','O','X','X'}}
Explanation: Only the border-anchored 'O' at (3, 1) escapes capture; interior 'O's flip to 'X'.
```

---

## Optimal Approach: Border-Anchored Escape DFS + Two-State Cleanup Sweep

### 1. Core Intuition

Instead of testing whether each interior `'O'` component touches a border, find all **unsurrounded** `'O'`s directly from the four perimeter edges:
1. Run `markSafe(r, c)` from every `'O'` on the top row, bottom row, left column, and right column, temporarily mutating all border-connected `'O'` cells to a sentinel `'#'`.
2. Perform a final linear pass over `board`:
   - Any remaining `'O'` had no path to the border $\rightarrow$ flip to `'X'`.
   - Any `'#'` was border-connected $\rightarrow$ restore back to `'O'`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
    void markSafe(vector<vector<char>>& board, int r, int c) {
        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());

        if (r < 0 || r >= rows || c < 0 || c >= cols || board[r][c] != 'O') {
            return;
        }

        board[r][c] = '#';
        markSafe(board, r + 1, c);
        markSafe(board, r - 1, c);
        markSafe(board, r, c + 1);
        markSafe(board, r, c - 1);
    }

public:
    void solve(vector<vector<char>>& board) {
        if (board.empty() || board[0].empty()) return;

        int rows = static_cast<int>(board.size());
        int cols = static_cast<int>(board[0].size());

        for (int r = 0; r < rows; ++r) {
            if (board[r][0] == 'O') markSafe(board, r, 0);
            if (board[r][cols - 1] == 'O') markSafe(board, r, cols - 1);
        }
        for (int c = 0; c < cols; ++c) {
            if (board[0][c] == 'O') markSafe(board, 0, c);
            if (board[rows - 1][c] == 'O') markSafe(board, rows - 1, c);
        }

        for (int r = 0; r < rows; ++r) {
            for (int c = 0; c < cols; ++c) {
                if (board[r][c] == 'O') {
                    board[r][c] = 'X';
                } else if (board[r][c] == '#') {
                    board[r][c] = 'O';
                }
            }
        }
    }
};
```

### 3. Detailed Dry Run

**Input:** `board` from example (`4 x 4`)

- Border scan finds `'O'` at `(3, 1)` $\rightarrow$ `board[3][1] = '#'`.
- Cleanup sweep:
  - `(1, 1), (1, 2), (2, 2)` are `'O'` $\rightarrow$ flipped to `'X'`.
  - `(3, 1)` is `'#'` $\rightarrow$ restored to `'O'`.

**Final Output:** Captured `board` with `(3, 1)` preserved as `'O'`

### 4. Why This Works

Using an in-place sentinel `'#'` separates safe border-connected `'O'`s from trapped interior `'O'`s with $O(1)$ extra grid memory.

### 5. Important Edge Cases & Follow-Ups

- **Grid with `rows <= 2` or `cols <= 2`:** Every cell lies on the perimeter, so all `'O'`s are marked `'#'` and restored to `'O'` unchanged.
- **Follow-up — Number of Enclaves (LC 1020):** Identical border-sink flood fill (`1 -> 0` from all border cells), then count remaining `1`s in the interior.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Border DFS visits each safe cell once, followed by a single $M \cdot N$ cleanup pass. |
| **Space** | $O(M \cdot N)$ | In-place `'#'` marking avoids an auxiliary `visited` grid; recursion stack bounded by $O(M \cdot N)$. |

> **Interview Pattern:** Perimeter-Inward Complementary Marking (`border 'O' -> '#'`, `interior 'O' -> 'X'`, `'#' -> 'O'`). Same pattern solves Number of Enclaves (LC 1020).
