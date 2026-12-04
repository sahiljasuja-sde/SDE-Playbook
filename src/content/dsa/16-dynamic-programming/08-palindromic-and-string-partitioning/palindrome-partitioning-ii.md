---
title: Palindrome Partitioning II
order: 1070
difficulty: Hard
leetcode: https://leetcode.com/problems/palindrome-partitioning-ii/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, palindrome, string]
subsection: "Dynamic Programming - Palindromic and String Partitioning"
---

# LeetCode 132 — Palindrome Partitioning II

**LeetCode:** [Palindrome Partitioning II](https://leetcode.com/problems/palindrome-partitioning-ii/)

## Problem

Given a string `s`, partition `s` such that every substring of the partition is a **palindrome**. Return *the **minimum** cuts needed for a palindrome partitioning of `s`*.

**Example:**
```text
Input:  s = "aab"
Output: 1
Explanation: The palindrome partitioning {"aa", "b"} can be produced using 1 cut.
```

---

## Optimal Approach: Center-Expansion Fused Min-Cuts DP ($O(n)$ Space)

### 1. Core Intuition

Instead of allocating an $O(n^2)$ `isPal` matrix, fuse **palindrome center expansion** directly into the 1D `cuts` DP array (`cuts[i]` = minimum cuts needed for prefix `s[0 .. i]`):
1. Initialize `cuts[i] = i` (at most `i` cuts split `i + 1` characters into singletons).
2. Sweep `center` from `0` to `n - 1` and expand both **odd** `(center, center)` and **even** `(center, center + 1)` palindromes while `l >= 0 && r < n && s[l] == s[r]`:
   - Whenever `s[l .. r]` is confirmed as a palindrome:
     - If `l == 0`, the entire prefix `s[0 .. r]` is already a single palindrome $\rightarrow$ `cuts[r] = 0`.
     - Otherwise, cut right before `l` $\rightarrow$ `cuts[r] = min(cuts[r], cuts[l - 1] + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int minCut(string s) {
        int n = static_cast<int>(s.size());
        vector<int> cuts(n);
        iota(cuts.begin(), cuts.end(), 0); // cuts[i] = i (worst case: cut every character)

        auto expandAndRelax = [&](int l, int r) {
            while (l >= 0 && r < n && s[l] == s[r]) {
                cuts[r] = (l == 0) ? 0 : min(cuts[r], cuts[l - 1] + 1);
                --l;
                ++r;
            }
        };

        for (int center = 0; center < n; ++center) {
            expandAndRelax(center, center);     // Odd-length palindromes
            expandAndRelax(center, center + 1); // Even-length palindromes
        }

        return cuts[n - 1];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "aab"` (`n = 3`)

- Init: `cuts = {0, 1, 2}`.
- `center = 0`:
  - `(0,0)` (`l = 0, r = 0`): `cuts[0] = 0`.
  - `(0,1)` (`l = 0, r = 1`, `"aa"`): `cuts[1] = 0` (`cuts = {0, 0, 2}`).
- `center = 1`:
  - `(1,1)` (`l = 1, r = 1`): `cuts[1] = min(0, cuts[0] + 1) = 0`.
  - `(1,2)` (`'a' != 'b'`): stops.
- `center = 2`:
  - `(2,2)` (`l = 2, r = 2`, `"b"`): `cuts[2] = min(2, cuts[1] + 1) = 0 + 1 = 1`.
- Returns `cuts[2] = 1`.

**Final Output:** `1`

### 4. Why This Works

Any palindrome ending at index `k = l - 1` has midpoint `(start + l - 1) / 2 <= l - 1 < l <= center`, guaranteeing `cuts[l - 1]` has already reached its global minimum before `center` ever reads it.

### 5. Important Edge Cases & Follow-Ups

- **Entire string is a palindrome (`s = "racecar"`):** Expanding from `center = 3` reaches `l = 0, r = 6`, setting `cuts[6] = 0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | At most $O(n)$ center expansions across `2n - 1` centers. |
| **Space** | $O(n)$ | Eliminates the $O(n^2)$ `isPal` matrix, storing only the 1D `cuts` vector of size `n`. |

> **Interview Pattern:** Fused Center-Expansion + Prefix Partition DP (`cuts[r] = (l == 0) ? 0 : min(cuts[r], cuts[l - 1] + 1)`).
