---
title: Counting Bits – LeetCode 338 (Easy)
order: 4
subsection: DSA
---

# Counting Bits – LeetCode 338 (Easy)

* **LeetCode Link:** [LeetCode 338 – Counting Bits](https://leetcode.com/problems/counting-bits/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | Bitwise Dynamic Programming
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
Given an integer `n`, **return an array `ans` of length `n + 1`** such that for each `i` (`0 <= i <= n`), `ans[i]` is the **number of `1`'s in the binary representation of `i`**.

Follow up: Can you do it in **$O(N)$ time** and in a **single pass** without built-in popcount functions?

---

## 2. Key Intuition: Right-Shift DP Recurrence `ans[i] = ans[i >> 1] + (i & 1)`

Every integer `i >= 1` is formed by taking `i >> 1` (which shifts all bits of `i` right by `1`, dropping the least significant bit) and appending `(i & 1)` as the new least significant bit:
$$\text{popcount}(i) = \text{popcount}(i \gg 1) + (i \mathbin{\&} 1)$$

Because `i >> 1 < i`, `ans[i >> 1]` has **already been computed** when we reach `i` in a single forward pass `i = 1 .. n`!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `n = 5`, `ans[0] = 0`:
* `i = 1` (`001`): `ans[0] + (1 & 1) = 0 + 1 = 1`.
* `i = 2` (`010`): `ans[1] + (2 & 1) = 1 + 0 = 1`.
* `i = 3` (`011`): `ans[1] + (3 & 1) = 1 + 1 = 2`.
* `i = 4` (`100`): `ans[2] + (4 & 1) = 1 + 0 = 1`.
* `i = 5` (`101`): `ans[2] + (5 & 1) = 1 + 1 = 2`.
* Output: **`[0, 1, 1, 2, 1, 2]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Auxiliary Space)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> ans(n + 1, 0);
        for (int i = 1; i <= n; ++i) {
            ans[i] = ans[i >> 1] + (i & 1);
        }
        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single linear loop over 1 .. n.

**Space Complexity:** $O(1)$ auxiliary space (excluding the required ans array of size n + 1).

## 6. Common Mistakes to Avoid

Writing ans[i >> 1 + (i & 1)] without parentheses around i >> 1: In C++, + has higher precedence than >>! Always parenthesize (i >> 1) + (i & 1).

## 7. Interview Follow-Ups & Q&A

**Q:** What is the equivalent recurrence using i & (i - 1) instead of i >> 1?

**A:** ans[i] = ans[i & (i - 1)] + 1 for i >= 1, since clearing the lowest set bit reduces the 1-bit count by 1.
---
