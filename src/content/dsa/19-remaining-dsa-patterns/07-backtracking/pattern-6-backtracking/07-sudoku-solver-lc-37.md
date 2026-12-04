---
title: Sudoku Solver – LeetCode 37 (Hard)
order: 8
subsection: DSA
---

# Sudoku Solver – LeetCode 37 (Hard)

* **LeetCode Link:** [LeetCode 37 – Sudoku Solver](https://leetcode.com/problems/sudoku-solver/)
* **Section & Pattern:** Pattern 6 – Backtracking | Constraint-Checked Cell Filling (`9x9` Grid)
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Write a program to **solve a Sudoku puzzle by filling the empty cells** (`'.'`).

A sudoku solution must satisfy **all of the following rules**:
1. Each of the digits `'1'-'9'` must occur **once** in each **row**.
2. Each of the digits `'1'-'9'` must occur **once** in each **column**.
3. Each of the digits `'1'-'9'` must occur **once** in each of the **nine `3 x 3` sub-boxes** of the grid.

The `'.'` character indicates empty cells. It is **guaranteed that the input board has only one solution**.

---

## 2. Key Intuition: Scan for Next `'.'`, Try Digits `'1'..'9'`, Backtrack on Dead End

Scan cell by cell (`r = 0 .. 8`, `c = 0 .. 8`) for the next empty cell `board[r][c] == '.'`:
* If no `'.'` remains anywhere on the board, the puzzle is **solved** $\to$ return `true`!
* At the first empty cell `(r, c)`:
  * Its `3 x 3` box index is `boxIdx = (r / 3) * 3 + (c / 3)`.
  * Try each digit `d` in `0 .. 8` (representing `'1' + d`):
    * If `!rowUsed[r][d] && !colUsed[c][d] && !boxUsed[boxIdx][d]`:
      * Place `'1' + d` and mark `rowUsed`, `colUsed`, `boxUsed` as `true`.
      * Recurse: if `solve(...)` returns `true`, **return `true` immediately** (do **not** undo the solved board!).
      * Otherwise, undo (`'.'` and mark `false`) and try the next digit.
  * If no digit `'1'..'9'` works in `(r, c)`, return `false` so the previous cell backtracks.

---

## 3. Detailed Step-by-Step Walkthrough

1. Pre-populate `rowUsed[9][9]`, `colUsed[9][9]`, and `boxUsed[9][9]` from existing non-`'.'` digits on `board`.
2. Locate the first `'.'` cell `(r, c)`.
3. Test candidate digits `'1'..'9'`; whenever one fits all three constraints, lock it in and advance to the next empty cell.
4. If a downstream cell has no valid digits, unwind back to `(r, c)` and try the next candidate digit.

---

## 4. C++ Solution ($O(9^E)$ Worst-Case Time Where $E$ Is Empty Cells, $O(1)$ Auxiliary Space)

```cpp
#include <vector>
using namespace std;

class Solution {
private:
    bool solve(vector<vector<char>>& board,
               bool rowUsed[9][9],
               bool colUsed[9][9],
               bool boxUsed[9][9]) {
        for (int r = 0; r < 9; ++r) {
            for (int c = 0; c < 9; ++c) {
                if (board[r][c] != '.') {
                    continue;
                }

                int boxIdx = (r / 3) * 3 + (c / 3);
                for (int d = 0; d < 9; ++d) {
                    if (rowUsed[r][d] || colUsed[c][d] || boxUsed[boxIdx][d]) {
                        continue;
                    }

                    char ch = static_cast<char>('1' + d);
                    board[r][c] = ch;
                    rowUsed[r][d] = colUsed[c][d] = boxUsed[boxIdx][d] = true;

                    if (solve(board, rowUsed, colUsed, boxUsed)) {
                        return true;
                    }

                    board[r][c] = '.';
                    rowUsed[r][d] = colUsed[c][d] = boxUsed[boxIdx][d] = false;
                }

                // No valid digit found for `(r, c)`: trigger backtracking
                return false;
            }
        }

        return true; // All cells filled validly
    }

public:
    void solveSudoku(vector<vector<char>>& board) {
        bool rowUsed[9][9] = {};
        bool colUsed[9][9] = {};
        bool boxUsed[9][9] = {};

        for (int r = 0; r < 9; ++r) {
            for (int c = 0; c < 9; ++c) {
                if (board[r][c] != '.') {
                    int d = board[r][c] - '1';
                    int boxIdx = (r / 3) * 3 + (c / 3);
                    rowUsed[r][d] = colUsed[c][d] = boxUsed[boxIdx][d] = true;
                }
            }
        }

        solve(board, rowUsed, colUsed, boxUsed);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** Bounded above by $O(9^E)$ where $E \le 81$ is the number of empty cells, though constraint pruning and early return make actual runtime orders of magnitude faster.

**Space Complexity:** $O(1)$ auxiliary space (9x9 constraint tables and at most 81 recursion frames).

## 6. Common Mistakes to Avoid

Undoing board[r][c] = '.' even when solve(...) returns true: Wipes out the solved board on the way back up the recursion stack.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you speed up backtracking further in an interview discussion?

**A:** Pick the empty cell with Minimum Remaining Values (MRV) (fewest valid candidate digits '1'..'9') at each step to fail dead ends as early as possible.
---
