---
title: Subsets – LeetCode 78 (Medium)
order: 2
subsection: DSA
---

# Subsets – LeetCode 78 (Medium)

* **LeetCode Link:** [LeetCode 78 – Subsets](https://leetcode.com/problems/subsets/)
* **Section & Pattern:** Pattern 6 – Backtracking | Power Set DFS
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Given an integer array `nums` of **unique** elements, **return all possible subsets** (the **power set**).

The solution set **must not contain duplicate subsets**. Return the solution in **any order**.

### Examples
* **Example 1:** `nums = [1, 2, 3]` $\rightarrow$ Output: `[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]`.
* **Example 2:** `nums = [0]` $\rightarrow$ Output: `[[],[0]]`.

---

## 2. Key Intuition: Record `path` at Every DFS Node, Branch Over `i = start .. n - 1`

At every call `dfs(start)`:
1. `path` already represents a valid subset—push a copy of `path` into `ans`.
2. For each index `i` from `start` to `n - 1`:
   * **Choose:** `path.push_back(nums[i]);`
   * **Explore:** `dfs(i + 1);` (advance to `i + 1` so elements appear in increasing index order without repeats)
   * **Unchoose:** `path.pop_back();`

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2]`:
* `dfs(0)`: `ans.push_back({})`
  * `i = 0` (`1`): `path = {1}`
    * `dfs(1)`: `ans.push_back({1})`
      * `i = 1` (`2`): `path = {1, 2}` $\to$ `dfs(2)` pushes `{1, 2}`, pops `2`.
    * `path.pop_back()` $\to$ `path = {}`
  * `i = 1` (`2`): `path = {2}` $\to$ `dfs(2)` pushes `{2}`, pops `2`.
* Total: `{}, {1}, {1, 2}, {2}`.

---

## 4. C++ Solution ($O(N \cdot 2^N)$ Time, $O(N)$ Recursion Stack Space)

```cpp
#include <vector>
using namespace std;

class Solution {
private:
    void dfs(const vector<int>& nums, int start,
             vector<int>& path, vector<vector<int>>& ans) {
        ans.push_back(path);

        for (int i = start; i < static_cast<int>(nums.size()); ++i) {
            path.push_back(nums[i]);
            dfs(nums, i + 1, path, ans);
            path.pop_back();
        }
    }

public:
    vector<vector<int>> subsets(vector<int>& nums) {
        vector<vector<int>> ans;
        vector<int> path;
        dfs(nums, 0, path, ans);
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \cdot 2^N)$ — there are $2^N$ subsets and copying each subset of size up to $N$ takes $O(N)$.

**Space Complexity:** $O(N)$ auxiliary recursion depth and path buffer (excluding $O(N \cdot 2^N)$ output storage).

## 6. Common Mistakes to Avoid

Passing i instead of i + 1 to dfs: Reuses the same element multiple times inside one subset.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this differ from an include/exclude binary decision tree (dfs(idx) taking nums[idx] or skipping nums[idx])?

**A:** Both visit all $2^N$ leaves/nodes; the for (i = start .. n - 1) loop naturally groups subsets by prefix and generalizes directly to Subsets II and Combination Sum.
---
