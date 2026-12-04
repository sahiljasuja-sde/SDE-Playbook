---
title: Pattern 6: Backtracking — Concept Guide
order: 1
subsection: DSA
---

# Pattern 6: Backtracking — Concept Guide

* **Section:** Pattern 6 – Backtracking
* **Priority:** **P1 – Must Do** (8 High-Yield Questions from Cheat Sheet)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, Airbnb
* **Key Technique:** Depth-First Search over Decision Trees with **Choose -> Explore -> Unchoose** and Pruning

---

## 1. Core Concept & Intuition

**Backtracking** systematically explores candidate solutions in a **depth-first search (DFS)** over a decision tree and **undoes ("backtracks")** the most recent choice once a branch finishes or violates a validity/bound constraint:

1. **Choose -> Explore -> Unchoose:**
   * Append a candidate to `path` (or mark state), recurse into the next subproblem, and pop `path` (or restore state) upon return.
2. **Duplicate Skipping in Sorted Inputs:**
   * When input has duplicates (`Subsets II`, `Combination Sum II`), sort `nums` first and at depth `start` skip repeated sibling choices:
     `if (i > start && nums[i] == nums[i - 1]) continue;`
3. **Reuse vs. Advance Index:**
   * **Reuse element (unlimited supply):** Recurse with index `i` (`Combination Sum`).
   * **Advance index (each element used at most once):** Recurse with `i + 1` (`Subsets`, `Subsets II`).

---

## 2. Standard C++ Template (Subsets / Combinations with Duplicate Guard)
```cpp
#include <vector>
#include <algorithm>
using namespace std;

void backtrackSubsets(const vector<int>& nums, int start,
                      vector<int>& path, vector<vector<int>>& ans) {
    ans.push_back(path);
    for (int i = start; i < static_cast<int>(nums.size()); ++i) {
        if (i > start && nums[i] == nums[i - 1]) {
            continue;
        }
        path.push_back(nums[i]);
        backtrackSubsets(nums, i + 1, path, ans);
        path.pop_back();
    }
}

```

## 3. Master Problem Checklist (Pattern 6: Backtracking)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Subsets | LC 78 | Medium | Power set DFS (start + 1) over distinct elements |
| 2 | Subsets II | LC 90 | Medium | Sort + if (i > start && nums[i] == nums[i - 1]) continue; |
| 3 | Permutations | LC 46 | Medium | Ordered arrangements via used boolean mask or swap-in-place |
| 4 | Combination Sum | LC 39 | Medium | Unbounded element reuse (recurse with i) + target pruning |
| 5 | Word Search | LC 79 | Medium | 2D grid 4-way DFS with temporary cell marking '#' and restoration |
| 6 | N-Queens | LC 51 | Hard | Row-by-row placement tracking columns, r - c, and r + c diagonals |
| 7 | Sudoku Solver | LC 37 | Hard | Constraint-checked digit placement ('1'..'9') across row, col, and 3x3 box |
| 8 | Restore IP Addresses | LC 93 | Medium | Partition string into 4 segments (0..255, no leading zero except "0") |

## 4. Common Pitfalls & Interview Tips

- **Forgetting to undo (pop_back() / unmark visited) after recursion:** Leaks choices from one branch into sibling branches
- **Confusing i > start with i > 0 in duplicate skipping:** i > 0 blocks picking the same value at the next recursion depth (which is valid when a number appears twice, e.g., [1, 2, 2]); i > start only blocks picking the same value twice at the same decision slot

---
