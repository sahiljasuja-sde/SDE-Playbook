---
title: Subsets II – LeetCode 90 (Medium)
order: 3
subsection: DSA
---

# Subsets II – LeetCode 90 (Medium)

* **LeetCode Link:** [LeetCode 90 – Subsets II](https://leetcode.com/problems/subsets-ii/)
* **Section & Pattern:** Pattern 6 – Backtracking | Duplicate Pruning on Sorted Input
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
Given an integer array `nums` that **may contain duplicates**, **return all possible subsets** (the **power set**).

The solution set **must not contain duplicate subsets**. Return the solution in **any order**.

### Examples
* **Example 1:** `nums = [1, 2, 2]` $\rightarrow$ Output: `[[],[1],[1,2],[1,2,2],[2],[2,2]]`.
* **Example 2:** `nums = [0]` $\rightarrow$ Output: `[[],[0]]`.

---

## 2. Key Intuition: Sort `nums` First + Skip Duplicate Siblings (`i > start && nums[i] == nums[i - 1]`)

If `nums` is sorted (`[1, 2, 2]`):
* At decision depth `start`, the **first** `2` (`i = 1`) explores subsets containing one `2` (`{2}`, `{1, 2}`) and two `2`s (`{2, 2}`, `{1, 2, 2}`).
* When the loop moves to the **second** `2` (`i = 2 > start`) at the **same** depth `start`, picking `nums[2]` (`2`) would duplicate branches already explored when `nums[1]` (`2`) was skipped at this depth—so `if (i > start && nums[i] == nums[i - 1]) continue;` skips it cleanly!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2, 2]` (already sorted):
* `dfs(0)` (`path = {}`):
  * `i = 0` (`1`): `path = {1}` $\to$ `dfs(1)` adds `{1}`, then `i = 1` (`2`) gives `{1, 2}` $\to$ `dfs(2)` adds `{1, 2}`, then `i = 2` (`2`) gives `{1, 2, 2}`. Back at `dfs(1)`, `i = 2` has `2 > 1 && nums[2] == nums[1]` $\to$ skipped!
  * Back at `dfs(0)`, `i = 1` (`2`): `path = {2}` $\to$ `dfs(2)` adds `{2}`, then `i = 2` (`2`) gives `{2, 2}`.
  * Back at `dfs(0)`, `i = 2` (`2`): `2 > 0 && nums[2] == nums[1]` $\to$ skipped!

---

## 4. C++ Solution ($O(N \cdot 2^N)$ Worst-Case Time, $O(N)$ Auxiliary Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
private:
    void dfs(const vector<int>& nums, int start,
             vector<int>& path, vector<vector<int>>& ans) {
        ans.push_back(path);

        for (int i = start; i < static_cast<int>(nums.size()); ++i) {
            if (i > start && nums[i] == nums[i - 1]) {
                continue;
            }
            path.push_back(nums[i]);
            dfs(nums, i + 1, path, ans);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> subsetsWithDup(vector<int>& nums) {
        sort(nums.begin(), nums.end());
        vector<vector<int>> ans;
        vector<int> path;
        dfs(nums, 0, path, ans);
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log N + N \cdot 2^N)$ — sorting takes $O(N \log N)$ and there are at most $2^N$ subsets to copy.

**Space Complexity:** $O(N)$ auxiliary recursion depth (excluding output).

## 6. Common Mistakes to Avoid

Forgetting to sort(nums) before running backtracking: Duplicate elements must be adjacent for nums[i] == nums[i - 1] to detect them.

## 7. Interview Follow-Ups & Q&A

**Q:** Why does i > start allow [2, 2] while preventing duplicate [2] branches at depth 0?

**A:** When path already has {2} (from i = 1) and enters dfs(2), start is 2, so at i = 2, i > start (2 > 2) is false—allowing the second 2 to be appended into {2, 2}.
---
