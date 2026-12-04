---
title: N-Queens
order: 86
subsection: "Backtracking"
difficulty: Hard
leetcode: https://leetcode.com/problems/n-queens/
tags: [dsa, cpp, faang-160, backtracking, matrix]
---

# LeetCode 51 — N-Queens

**LeetCode:** [N-Queens](https://leetcode.com/problems/n-queens/)

## Problem

The **n-queens** puzzle is the problem of placing `n` queens on an `n x n` chessboard such that no two queens attack each other (no two share the same row, column, or diagonal). Given an integer `n`, return all **distinct solutions** to the n-queens puzzle, where `'Q'` and `'.'` indicate a queen and an empty space respectively.

**Example:**
```text
Input:  n = 4
Output: {{".Q..", "...Q", "Q...", "..Q."}, {"..Q.", "Q...", "...Q", ".Q.."}}
Explanation: Placing one queen per row with O(1) column and diagonal boolean trackers prunes invalid placements immediately.
```

---

## Optimal Approach: Row-by-Row Backtracking with $O(1)$ Column & Diagonal Conflict Arrays

### 1. Core Intuition

Since each of the `n` rows must contain **exactly one** queen, recurse one row at a time (`row = 0 .. n - 1`) and test candidate columns `col = 0 .. n - 1`:
- **Same column:** `colUsed[col]`
- **Main diagonal (`\`):** Every cell along a top-left to bottom-right diagonal shares a constant difference `row - col` in `[-(n - 1), n - 1]`. Shifting by `n - 1` maps it cleanly to index `row - col + n - 1` in `[0, 2n - 2]`.
- **Anti-diagonal (`/`):** Every cell along a top-right to bottom-left diagonal shares a constant sum `row + col` in `[0, 2n - 2]`.

Testing and updating three boolean arrays checks queen safety in **$O(1)$ time** instead of scanning previous board rows in $O(n)$.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
    void dfs(int row, int n, vector<string>& board,
             vector<bool>& colUsed, vector<bool>& diag1Used, vector<bool>& diag2Used,
             vector<vector<string>>& res) {
        if (row == n) {
            res.push_back(board);
            return;
        }

        for (int col = 0; col < n; ++col) {
            int d1 = row - col + n - 1; // Main diagonal (\)
            int d2 = row + col;         // Anti-diagonal (/)

            if (colUsed[col] || diag1Used[d1] || diag2Used[d2]) {
                continue;
            }

            board[row][col] = 'Q';
            colUsed[col] = diag1Used[d1] = diag2Used[d2] = true;

            dfs(row + 1, n, board, colUsed, diag1Used, diag2Used, res);

            colUsed[col] = diag1Used[d1] = diag2Used[d2] = false;
            board[row][col] = '.';
        }
    }

public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> res;
        vector<string> board(n, string(n, '.'));
        vector<bool> colUsed(n, false);
        vector<bool> diag1Used(2 * n - 1, false);
        vector<bool> diag2Used(2 * n - 1, false);

        dfs(0, n, board, colUsed, diag1Used, diag2Used, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 4`

- `row = 0, col = 0`: places `'Q'` at `(0, 0)` $\rightarrow$ `row = 1` tries `col = 2` `(1, 2)` $\rightarrow$ `row = 2` has no safe column $\rightarrow$ backtracks!
- `row = 0, col = 1`: places `'Q'` at `(0, 1)` $\rightarrow$ `row = 1, col = 3` `(1, 3)` $\rightarrow$ `row = 2, col = 0` `(2, 0)` $\rightarrow$ `row = 3, col = 2` `(3, 2)` $\rightarrow$ `row == 4` records `{".Q..", "...Q", "Q...", "..Q."}`!
- Symmetric mirror starting at `row = 0, col = 2` records `{"..Q.", "Q...", "...Q", ".Q.."}`.

**Final Output:** `{{".Q..", "...Q", "Q...", "..Q."}, {"..Q.", "Q...", "...Q", ".Q.."}}`

### 4. Why This Works

Mapping diagonal invariants `row - col + n - 1` and `row + col` to flat boolean arrays turns conflict detection into three $O(1)$ array reads and writes per branch.

### 5. Important Edge Cases & Follow-Ups

- **`n = 1`:** Returns `{{"Q"}}`.
- **`n = 2` or `n = 3`:** No valid placements exist; returns `{}`.
- **Follow-up — N-Queens II (LC 52, count solutions only):** Replace `vector<string> board` with integer bitmasks (`int cols, int diag1, int diag2`) and use `int available = ((1 << n) - 1) & ~(cols | diag1 | diag2)` with `int bit = available & -available` to iterate only valid columns in nanoseconds.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n!)$ | Row `0` has $\le n$ choices, row `1` has $\le n - 1$, etc., heavily pruned by diagonal constraints. |
| **Space** | $O(n^2)$ auxiliary | Stores the `n x n` character board alongside $O(n)$ conflict arrays and recursion stack. |

> **Interview Pattern:** Row-by-Row Constraint Satisfaction + Diagonal Invariants (`row - col + n - 1` and `row + col`). Mention bitmask column extraction (`avail & -avail`) for N-Queens II (LC 52).
