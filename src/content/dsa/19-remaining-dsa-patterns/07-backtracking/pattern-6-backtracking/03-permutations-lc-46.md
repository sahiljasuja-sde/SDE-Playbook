---
title: Permutations – LeetCode 46 (Medium)
order: 4
subsection: DSA
---

# Permutations – LeetCode 46 (Medium)

* **LeetCode Link:** [LeetCode 46 – Permutations](https://leetcode.com/problems/permutations/)
* **Section & Pattern:** Pattern 6 – Backtracking | Ordered Permutation Search (`used` Vector)
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, LinkedIn

---

## 1. Problem Statement
Given an array `nums` of **distinct** integers, **return all possible permutations**.

You can return the answer in **any order**.

### Examples
* **Example 1:** `nums = [1, 2, 3]` $\rightarrow$ Output: `[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]` ($3! = 6$ permutations).
* **Example 2:** `nums = [0, 1]` $\rightarrow$ Output: `[[0,1],[1,0]]` ($2! = 2$).
* **Example 3:** `nums = [1]` $\rightarrow$ Output: `[[1]]` ($1! = 1$).

---

## 2. Key Intuition: Pick Any Unused Element at Each Slot Using `used[i]`

Unlike subsets (where order does not matter and we only look forward from `start`), a **permutation** is an **ordered arrangement** of all `n` elements:
1. Maintain `vector<bool> used(n, false)` and `vector<int> path`.
2. When `static_cast<int>(path.size()) == n`, push `path` into `ans` and return.
3. For each index `i = 0 .. n - 1`:
   * If `used[i]` is `true`, `continue`.
   * **Choose:** `used[i] = true; path.push_back(nums[i]);`
   * **Explore:** `dfs(nums, used, path, ans);`
   * **Unchoose:** `path.pop_back(); used[i] = false;`

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2]`:
* Slot 0 picks `1` (`used = [T, F]`, `path = [1]`):
  * Slot 1 picks `2` (`used = [T, T]`, `path = [1, 2]`) $\to$ record `[1, 2]`, unchoose `2`.
  * Unchoose `1` (`used = [F, F]`, `path = []`).
* Slot 0 picks `2` (`used = [F, T]`, `path = [2]`):
  * Slot 1 picks `1` (`used = [T, T]`, `path = [2, 1]`) $\to$ record `[2, 1]`, unchoose `1`.
  * Unchoose `2`.

---

## 4. C++ Solution ($O(N \cdot N!)$ Time, $O(N)$ Auxiliary Space)

```cpp
#include <vector>
using namespace std;

class Solution {
private:
    void dfs(const vector<int>& nums, vector<bool>& used,
             vector<int>& path, vector<vector<int>>& ans) {
        if (path.size() == nums.size()) {
            ans.push_back(path);
            return;
        }

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            if (used[i]) {
                continue;
            }
            used[i] = true;
            path.push_back(nums[i]);

            dfs(nums, used, path, ans);

            path.pop_back();
            used[i] = false;
        }
    }

public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> ans;
        vector<bool> used(nums.size(), false);
        vector<int> path;
        path.reserve(nums.size());

        dfs(nums, used, path, ans);
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \cdot N!)$ — there are $N!$ permutations and copying each permutation of length $N$ takes $O(N)$.

**Space Complexity:** $O(N)$ for used, path, and recursion call stack (excluding output).

## 6. Common Mistakes to Avoid

Starting the inner loop at i = start instead of i = 0: Restricts orderings and fails to generate permutations like [2, 1] when 1 appeared earlier.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you handle duplicate numbers in nums (Permutations II, LeetCode 47)?

**A:** Sort nums first and skip duplicate unused elements at the same slot with if (used[i] || (i > 0 && nums[i] == nums[i - 1] && !used[i - 1])) continue;.
---
