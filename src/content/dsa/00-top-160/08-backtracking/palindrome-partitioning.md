---
title: Palindrome Partitioning
order: 84
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/palindrome-partitioning/
tags: [dsa, cpp, faang-160, backtracking, dynamic-programming, string]
---

# LeetCode 131 — Palindrome Partitioning

**LeetCode:** [Palindrome Partitioning](https://leetcode.com/problems/palindrome-partitioning/)

## Problem

Given a string `s`, partition `s` such that every substring of the partition is a **palindrome**. Return all possible palindrome partitioning of `s`.

**Example:**
```text
Input:  s = "aab"
Output: {{"a", "a", "b"}, {"aa", "b"}}
Explanation: Precomputing an O(n^2) palindrome DP table makes every substring check inside backtracking O(1).
```

---

## Optimal Approach: $O(n^2)$ Palindrome DP Precomputation + Cut-Point Backtracking

### 1. Core Intuition

A string of length $n$ has $n - 1$ potential cut points between adjacent characters, yielding $2^{n - 1}$ possible partitions:
1. **Precompute `isPal[l][r]` in $O(n^2)$:** Substring `s[l..r]` is a palindrome iff `s[l] == s[r]` and either `r - l <= 2` or `isPal[l + 1][r - 1]` is `true`.
2. **Backtrack `dfs(start)`:**
   - Base case: When `start == n`, all characters have been validly partitioned—push `path` into `res`.
   - Cut loop: For every end index `end` from `start` to `n - 1`:
     - If `isPal[start][end]` is `true`, push `s.substr(start, end - start + 1)` onto `path`, recurse `dfs(end + 1)`, and `path.pop_back()`.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
    void dfs(const string& s, int start, const vector<vector<bool>>& isPal,
             vector<string>& path, vector<vector<string>>& res) {
        int n = static_cast<int>(s.size());
        if (start == n) {
            res.push_back(path);
            return;
        }

        for (int end = start; end < n; ++end) {
            if (isPal[start][end]) {
                path.push_back(s.substr(start, end - start + 1));
                dfs(s, end + 1, isPal, path, res);
                path.pop_back();
            }
        }
    }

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

        vector<vector<string>> res;
        vector<string> path;
        dfs(s, 0, isPal, path, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aab"` (`n = 3`)

- `isPal` table marks `isPal[0][0]`, `isPal[1][1]`, `isPal[2][2]`, and `isPal[0][1]` (`"aa"`) as `true`.
- `dfs(0, path={})`:
  - `end = 0` (`"a"` is pal): `dfs(1, {"a"})`
    - `end = 1` (`"a"` is pal): `dfs(2, {"a", "a"})`
      - `end = 2` (`"b"` is pal): `dfs(3, {"a", "a", "b"})` $\rightarrow$ records `{"a", "a", "b"}`!
    - `end = 2` (`"ab"` is not pal) $\rightarrow$ skipped.
  - `end = 1` (`"aa"` is pal): `dfs(2, {"aa"})`
    - `end = 2` (`"b"` is pal): `dfs(3, {"aa", "b"})` $\rightarrow$ records `{"aa", "b"}`!
  - `end = 2` (`"aab"` is not pal) $\rightarrow$ skipped.

**Final Output:** `{{"a", "a", "b"}, {"aa", "b"}}`

### 4. Why This Works

Filling `isPal[l][r]` with `l` descending from `n - 1` down to `0` guarantees `isPal[l + 1][r - 1]` is always finalized before `isPal[l][r]` is evaluated, replacing repeated $O(n)$ two-pointer scans during backtracking with $O(1)$ table lookups.

### 5. Important Edge Cases & Follow-Ups

- **Single-character string (`s = "a"`):** Returns `{{"a"}}`.
- **Follow-up — Minimum cuts for palindrome partitioning (Palindrome Partitioning II, LC 132):** Use 1D DP `minCuts[r] = min(minCuts[r], (l == 0 ? 0 : minCuts[l - 1] + 1))` over the same `isPal[l][r]` table in $O(n^2)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 2^n)$ | $O(n^2)$ DP table build plus up to $2^{n - 1}$ partitions taking $O(n)$ substring slice work each. |
| **Space** | $O(n^2)$ auxiliary | Stores the $n \times n$ `isPal` boolean DP table and $O(n)$ recursion stack. |

> **Interview Pattern:** DP-Memoized Predicate + Prefix Cut Backtracking (`for (int end = start; end < n; ++end) if (isPal[start][end]) dfs(end + 1)`).
