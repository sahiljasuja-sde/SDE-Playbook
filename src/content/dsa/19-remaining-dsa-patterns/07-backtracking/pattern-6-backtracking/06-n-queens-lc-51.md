---
title: N-Queens – LeetCode 51 (Hard)
order: 7
subsection: DSA
---

# N-Queens – LeetCode 51 (Hard)

* **LeetCode Link:** [LeetCode 51 – N-Queens](https://leetcode.com/problems/n-queens/)
* **Section & Pattern:** Pattern 6 – Backtracking | Row-by-Row Constraint Pruning
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
The **n-queens puzzle** is the problem of placing `n` queens on an `n x n` chessboard such that **no two queens attack each other** (no two queens share the same **row**, **column**, or **diagonal**—either main diagonal `r - c` or anti-diagonal `r + c`).

Given an integer `n`, **return all distinct solutions to the n-queens puzzle**. You may return the answer in **any order**.

Each solution contains a distinct board configuration of the n-queens' placement, where `'Q'` and `'.'` both indicate a queen and an empty space, respectively.

### Examples
* **Example 1:** `n = 4` $\rightarrow$ **`2`** distinct board configurations.
* **Example 2:** `n = 1` $\rightarrow$ **`[[ "Q" ]]`** (`1` solution).

---

## 2. Key Intuition: Place One Queen per Row + $O(1)$ Attack Checks via Diagonal Keys

Because there are `n` rows and **exactly one queen per row** (`row = 0 .. n - 1`):
* A candidate cell `(row, col)` is safe from attack if and only if:
  1. Column `col` is not in `usedCols`.
  2. Main diagonal key `mainDiag = row - col + (n - 1)` (shifted into `[0, 2*n - 2]`) is not in `usedMainDiag`.
  3. Anti-diagonal key `antiDiag = row + col` (in `[0, 2*n - 2]`) is not in `usedAntiDiag`.

Using boolean arrays of size `n` and `2 * n - 1` checks safety in **$O(1)$** time per candidate column!

---

## 3. Detailed Step-by-Step Walkthrough

For `n = 4`:
* `row = 0`: try `col = 1` $\to$ mark `col=1`, `main=(0-1+3)=2`, `anti=(0+1)=1`.
* `row = 1`: `col = 0` attacked (`anti = 1`), `col = 1` attacked (`col = 1`), `col = 2` attacked (`main = 2`), try `col = 3` $\to$ mark `col=3`, `main=(1-3+3)=1`, `anti=(1+3)=4`.
* Continue row by row to `row == n` (`4`), recording the board, then backtrack by clearing `usedCols`, `usedMainDiag`, and `usedAntiDiag`.

---

## 4. C++ Solution ($O(N!)$ Upper-Bound Time, $O(N)$ Auxiliary Space)

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
private:
    void backtrack(int row, int n,
                   vector<string>& board,
                   vector<bool>& cols,
                   vector<bool>& mainDiag,
                   vector<bool>& antiDiag,
                   vector<vector<string>>& solutions) {
        if (row == n) {
            solutions.push_back(board);
            return;
        }

        for (int col = 0; col < n; ++col) {
            int mIdx = row - col + (n - 1);
            int aIdx = row + col;

            if (cols[col] || mainDiag[mIdx] || antiDiag[aIdx]) {
                continue;
            }

            board[row][col] = 'Q';
            cols[col] = mainDiag[mIdx] = antiDiag[aIdx] = true;

            backtrack(row + 1, n, board, cols, mainDiag, antiDiag, solutions);

            cols[col] = mainDiag[mIdx] = antiDiag[aIdx] = false;
            board[row][col] = '.';
        }
    }

public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> solutions;
        vector<string> board(n, string(n, '.'));
        vector<bool> cols(n, false);
        vector<bool> mainDiag(2 * n - 1, false);
        vector<bool> antiDiag(2 * n - 1, false);

        backtrack(0, n, board, cols, mainDiag, antiDiag, solutions);
        return solutions;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** Bounded above by $O(N!)$ — row 0 has N choices, row 1 has at most N - 1 non-column choices, and diagonal pruning prunes most branches early.

**Space Complexity:** $O(N)$ for cols, mainDiag, antiDiag, and recursion depth (excluding output).

## 6. Common Mistakes to Avoid

Using row - col directly as a vector index without shifting by +(n - 1): row - col can be negative (down to -(n - 1)), which causes out-of-bounds indexing in a vector<bool>.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you also represent cols, mainDiag, and antiDiag using bitmasks for n <= 32?

**A:** Store available/occupied bits in three uint32_t bitmasks and use (avail & -avail) to iterate directly over open columns in each row.
---
