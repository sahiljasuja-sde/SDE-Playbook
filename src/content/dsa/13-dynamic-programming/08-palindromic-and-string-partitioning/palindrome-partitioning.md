---
title: Palindrome Partitioning
order: 1069
difficulty: Medium
leetcode: https://leetcode.com/problems/palindrome-partitioning/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, backtracking, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 131 — Palindrome Partitioning

**LeetCode:** [Palindrome Partitioning](https://leetcode.com/problems/palindrome-partitioning/)

## Problem

Given a string `s`, partition `s` such that every substring of the partition is a **palindrome**. Return *all possible palindrome partitioning of `s`*.

**Example:**
```text
Input:  s = "aab"
Output: {{"a", "a", "b"}, {"aa", "b"}}
```

---

## Optimal Approach: 2D Palindrome DP Table + Prefix-Cut Backtracking ($O(n \cdot 2^n)$)

### 1. Core Intuition

When enumerating all valid partitions via backtracking, re-checking whether `s[start .. end]` is a palindrome on every recursive branch wastes repeated $O(n)$ work. Instead, pair **2D Interval DP** with **DFS backtracking**:
1. **Precompute `isPal[l][r]` in $O(n^2)$:** Iterating `l` from `n - 1` down to `0` and `r` from `l` to `n - 1`:
   $$\text{isPal}[l][r] = (s[l] == s[r]) \;\land\; \big(r - l \le 2 \;\lor\; \text{isPal}[l + 1][r - 1]\big)$$
2. **Backtrack `dfs(start)`:** Try every cut `end` in `[start, n - 1]` where `isPal[start][end]` is `true`, push `s.substr(start, end - start + 1)`, recurse on `end + 1`, and pop on return.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<string>> partition(string s) {
        int n = static_cast<int>(s.size());
        vector<vector<bool>> isPal(n, vector<bool>(n, false));

        for (int l = n - 1; l >= 0; --l) {
            for (int r = l; r < n; ++r) {
                if (s[l] == s[r] && (r - l <= 2 || isPal[l + 1][r - 1])) {
                    isPal[l][r] = true;
                }
            }
        }

        vector<vector<string>> result;
        vector<string> current;

        auto dfs = [&](auto& self, int start) -> void {
            if (start == n) {
                result.push_back(current);
                return;
            }
            for (int end = start; end < n; ++end) {
                if (isPal[start][end]) {
                    current.push_back(s.substr(start, end - start + 1));
                    self(self, end + 1);
                    current.pop_back();
                }
            }
        };

        dfs(dfs, 0);
        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aab"` (`n = 3`)

- Precomputed `isPal`: `[0][0]=T, [0][1]=T ("aa"), [1][1]=T, [2][2]=T`.
- `dfs(0)`:
  - `end = 0 ("a")` $\rightarrow$ `dfs(1)` $\rightarrow$ `end = 1 ("a")` $\rightarrow$ `dfs(2)` $\rightarrow$ `end = 2 ("b")` $\rightarrow$ `dfs(3)` records `{"a", "a", "b"}`.
  - `end = 1 ("aa")` $\rightarrow$ `dfs(2)` $\rightarrow$ `end = 2 ("b")` $\rightarrow$ `dfs(3)` records `{"aa", "b"}`.

**Final Output:** `{{"a", "a", "b"}, {"aa", "b"}}`

### 4. Why This Works

`r - l <= 2` cleanly covers lengths `1` (`r == l`), `2` (`r == l + 1`), and `3` (`r == l + 2`) without touching `isPal[l + 1][r - 1]` when `l + 1 > r - 1`.

### 5. Important Edge Cases & Follow-Ups

- **Single character (`s = "a"`):** Returns `{{"a"}}`.
- **Worst-case exponential output (`s = "aaaa..."`):** All $2^{n-1}$ partitions are valid palindromes, matching the $O(n \cdot 2^n)$ output size lower bound ($n \le 16$).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | $O(n^2)$ DP precomputation plus up to $2^{n-1}$ valid partitions each copying $O(n)$ characters. |
| **Space** | $O(n^2)$ | Stores the `n x n` boolean lookup table `isPal` and $O(n)$ recursion stack (excluding output). |

> **Interview Pattern:** 2D Interval Palindrome Oracle + Prefix-Cut Backtracking (`isPal[l][r]` precomputed in $O(n^2)$ $\implies$ $O(1)$ palindrome pruning during DFS).
