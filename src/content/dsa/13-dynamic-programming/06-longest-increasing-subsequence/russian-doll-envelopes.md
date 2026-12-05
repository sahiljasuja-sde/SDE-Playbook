---
title: Russian Doll Envelopes
order: 1049
difficulty: Hard
leetcode: https://leetcode.com/problems/russian-doll-envelopes/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, lis, binary-search, sorting]
subsection: "Dynamic Programming - Longest Increasing Subsequence"
---

# LeetCode 354 — Russian Doll Envelopes

**LeetCode:** [Russian Doll Envelopes](https://leetcode.com/problems/russian-doll-envelopes/)

## Problem

You are given a 2D array of integers `envelopes` where `envelopes[i] = [w_i, h_i]` represents the width and the height of an envelope. One envelope can fit into another if and only if **both** the width and height of one envelope are **strictly greater** than the other envelope's width and height. Return *the maximum number of envelopes you can Russian doll* (put one inside the other). **Note:** You cannot rotate an envelope.

**Example:**
```text
Input:  envelopes = {{5, 4}, {6, 4}, {6, 7}, {2, 3}}
Output: 3
Explanation: Maximum nested chain is {2, 3} -> {5, 4} -> {6, 7} (length 3).
```

---

## Optimal Approach: Width-ASC / Height-DESC Sort + 1D Patience LIS ($O(n \log n)$)

### 1. Core Intuition

Sorting by `(width ASC, height ASC)` fails because two envelopes with the **same width** (e.g., `[6, 4]` and `[6, 7]`) would have increasing heights and falsely nest inside each other!

The fix: sort by **`width` ascending**, and when widths tie, sort **`height` descending**:
```cpp
if (a[0] != b[0]) return a[0] < b[0];
return a[1] > b[1];
```
Now `[6, 7]` appears *before* `[6, 4]`—so no strictly increasing subsequence of heights can ever select two envelopes of equal width! Running standard $O(n \log n)$ `lower_bound` LIS on the heights alone solves the 2D nesting problem exactly.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxEnvelopes(vector<vector<int>>& envelopes) {
        sort(envelopes.begin(), envelopes.end(), [](const vector<int>& a, const vector<int>& b) {
            if (a[0] != b[0]) {
                return a[0] < b[0];
            }
            return a[1] > b[1];
        });

        vector<int> tails;
        tails.reserve(envelopes.size());

        for (const auto& env : envelopes) {
            int h = env[1];
            auto it = lower_bound(tails.begin(), tails.end(), h);
            if (it == tails.end()) {
                tails.push_back(h);
            } else {
                *it = h;
            }
        }

        return static_cast<int>(tails.size());
    }
};
```

### 3. Detailed Dry Run

**Input:** `envelopes = {{5, 4}, {6, 4}, {6, 7}, {2, 3}}`

- Sorted `(w ASC, h DESC)`: `{{2, 3}, {5, 4}, {6, 7}, {6, 4}}`.
- Heights stream: `{3, 4, 7, 4}`.
- `h = 3`: `tails = {3}`.
- `h = 4`: `tails = {3, 4}`.
- `h = 7`: `tails = {3, 4, 7}`.
- `h = 4`: `lower_bound(4)` replaces `4` $\rightarrow$ `tails = {3, 4, 7}`.
- `tails.size()` = `3`.

**Final Output:** `3`

### 4. Why This Works

Any strictly increasing subsequence of heights in `(w ASC, h DESC)` order must have strictly increasing widths (since equal widths have strictly decreasing heights), guaranteeing `w_1 < w_2 < ... < w_k` and `h_1 < h_2 < ... < h_k`.

### 5. Important Edge Cases & Follow-Ups

- **All identical widths (`{{4, 1}, {4, 2}, {4, 3}}`):** Sorted heights `{3, 2, 1}` produce `tails = {1}` (length `1`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | $O(n \log n)$ custom sort followed by $O(n \log n)$ binary-search LIS. |
| **Space** | $O(n)$ | Stores the `tails` height vector of size at most `n`. |

> **Interview Pattern:** 2D-to-1D LIS Dimensionality Reduction (`sort dim1 ASC, dim2 DESC` $\implies$ run 1D `lower_bound` LIS on `dim2`).
