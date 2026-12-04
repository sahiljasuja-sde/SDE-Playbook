---
title: Combination Sum – LeetCode 39 (Medium)
order: 5
subsection: DSA
---

# Combination Sum – LeetCode 39 (Medium)

* **LeetCode Link:** [LeetCode 39 – Combination Sum](https://leetcode.com/problems/combination-sum/)
* **Section & Pattern:** Pattern 6 – Backtracking | Unbounded Reuse DFS with Target Pruning
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Airbnb

---

## 1. Problem Statement
Given an array of **distinct** integers `candidates` and a target integer `target`, **return a list of all unique combinations of `candidates` where the chosen numbers sum to `target`**. You may return the combinations in **any order**.

The **same number may be chosen from `candidates` an unlimited number of times**. Two combinations are unique if the **frequency of at least one of the chosen numbers is different**.

### Examples
* **Example 1:** `candidates = [2, 3, 6, 7], target = 7` $\rightarrow$ Output: **`[[2, 2, 3], [7]]`**.
* **Example 2:** `candidates = [2, 3, 5], target = 8` $\rightarrow$ Output: **`[[2, 2, 2, 2], [2, 3, 3], [3, 5]]`**.

---

## 2. Key Intuition: Pass `i` (Not `i + 1`) for Reuse + Stop When `remaining == 0` or `< 0`

Because each candidate can be picked **multiple times** while combinations must not differ only by ordering:
1. Sort `candidates` ascending so we can **prune early** (`if (candidates[i] > remaining) break;`).
2. In `dfs(start, remaining)`:
   * If `remaining == 0`: `ans.push_back(path); return;`.
   * For `i = start .. n - 1`:
     * If `candidates[i] > remaining`, **`break`** (since `candidates` is sorted, all later elements are even larger).
     * **Choose:** `path.push_back(candidates[i]);`
     * **Explore (reusing `i`):** `dfs(i, remaining - candidates[i]);`
     * **Unchoose:** `path.pop_back();`

---

## 3. Detailed Step-by-Step Walkthrough

Consider `candidates = [2, 3, 6, 7], target = 7`:
* Pick `2` (`rem = 5`) $\to$ pick `2` (`rem = 3`) $\to$ pick `2` (`rem = 1`, pruned) / pick `3` (`rem = 0`) $\to$ record **`[2, 2, 3]`**.
* Skip `6` (`6 > 7`), pick `7` (`rem = 0`) $\to$ record **`[7]`**.

---

## 4. C++ Solution ($O(N^{T / M})$ Upper-Bound Time, $O(T / M)$ Stack Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
private:
    void dfs(const vector<int>& candidates, int start, int remaining,
             vector<int>& path, vector<vector<int>>& ans) {
        if (remaining == 0) {
            ans.push_back(path);
            return;
        }

        for (int i = start; i < static_cast<int>(candidates.size()); ++i) {
            if (candidates[i] > remaining) {
                break; // Prune remaining larger candidates in sorted array
            }
            path.push_back(candidates[i]);
            dfs(candidates, i, remaining - candidates[i], path, ans); // Reuse `i`
            path.pop_back();
        }
    }

public:
    vector<vector<int>> combinationSum(vector<int>& candidates, int target) {
        sort(candidates.begin(), candidates.end());
        vector<vector<int>> ans;
        vector<int> path;
        dfs(candidates, 0, target, path, ans);
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** Bounded above by $O(N^{T / M})$ where $N = \text{candidates.size()}$, $T = \text{target}$, and $M = \min(\text{candidates})$, since recursion depth is at most $T / M$.

**Space Complexity:** $O(T / M)$ for path and recursion call stack (excluding output).

## 6. Common Mistakes to Avoid

Passing i + 1 instead of i into dfs: Disallows reusing the same candidate multiple times in one combination.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this change if each number in candidates can be used at most once (Combination Sum II, LeetCode 40)?

**A:** Pass i + 1 instead of i, and add if (i > start && candidates[i] == candidates[i - 1]) continue; to skip duplicate combinations when candidates contains duplicates.
---

Reply **`next`** for **Batch 8** (completing **Pattern 6: Backtracking** with **#5 Word Search (LC 79)**, **#6 N-Queens (LC 51)**, **#7 Sudoku Solver (LC 37)**, and **#8 Restore IP Addresses (LC 93)**)!
