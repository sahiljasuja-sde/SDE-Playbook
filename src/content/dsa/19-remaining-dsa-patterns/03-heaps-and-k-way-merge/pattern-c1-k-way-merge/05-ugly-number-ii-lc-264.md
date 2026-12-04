---
title: Ugly Number II – LeetCode 264 (Medium)
order: 6
subsection: DSA
---

# Ugly Number II – LeetCode 264 (Medium)

* **LeetCode Link:** [LeetCode 264 – Ugly Number II](https://leetcode.com/problems/ugly-number-ii/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – Multi-Stream K-Way Generation
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
An **ugly number** is a positive integer whose prime factors are limited to `2`, `3`, and `5`.

Given an integer `n`, **return the `n`-th ugly number** (`1`-indexed; `1` is typically treated as the 1st ugly number).

### Examples
* **Example 1:** `n = 10` $\rightarrow$ First 10 ugly numbers: `[1, 2, 3, 4, 5, 6, 8, 9, 10, 12]` $\rightarrow$ Output: **`12`**.
* **Example 2:** `n = 1` $\rightarrow$ Output: **`1`**.

---

## 2. Key Intuition: Three Monotonically Increasing Streams (`2x`, `3x`, `5x`)

Every ugly number after `1` is formed by multiplying an **earlier ugly number** in `ugly[0 .. i - 1]` by `2`, `3`, or `5`:
* Stream `2`: `2 * ugly[0], 2 * ugly[1], 2 * ugly[2], ...`
* Stream `3`: `3 * ugly[0], 3 * ugly[1], 3 * ugly[2], ...`
* Stream `5`: `5 * ugly[0], 5 * ugly[1], 5 * ugly[2], ...`

Maintain three index pointers `p2 = 0, p3 = 0, p5 = 0` into `ugly` (`ugly[0] = 1`):
1. The next candidate from each stream is `next2 = ugly[p2] * 2`, `next3 = ugly[p3] * 3`, `next5 = ugly[p5] * 5`.
2. Set `ugly[i] = min({next2, next3, next5})`.
3. **Advance every pointer that matches `ugly[i]`** (`if (ugly[i] == next2) ++p2;`, `if (ugly[i] == next3) ++p3;`, `if (ugly[i] == next5) ++p5;`) so duplicates like `6` (`2 * 3` and `3 * 2`) are generated **only once**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `n = 10`, `ugly[0] = 1`, `p2 = p3 = p5 = 0`:
* `i = 1`: `min(2*1, 3*1, 5*1) = 2` $\to$ `ugly[1] = 2`, `p2` becomes `1`.
* `i = 2`: `min(2*2=4, 3*1=3, 5*1=5) = 3` $\to$ `ugly[2] = 3`, `p3` becomes `1`.
* `i = 3`: `min(4, 9, 5) = 4` $\to$ `ugly[3] = 4`, `p2` becomes `2`.
* `i = 4`: `min(2*3=6, 9, 5) = 5` $\to$ `ugly[4] = 5`, `p5` becomes `1`.
* `i = 5`: `min(6, 9, 10) = 6` $\to$ `ugly[5] = 6`, both `p2` (`2*3=6`) and `p3` (`3*2=6`) advance (`p2 = 3, p3 = 2`).
* Continuing to `i = 9` yields **`12`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int nthUglyNumber(int n) {
        vector<int> ugly(n);
        ugly[0] = 1;

        int p2 = 0, p3 = 0, p5 = 0;

        for (int i = 1; i < n; ++i) {
            long long cand2 = static_cast<long long>(ugly[p2]) * 2;
            long long cand3 = static_cast<long long>(ugly[p3]) * 3;
            long long cand5 = static_cast<long long>(ugly[p5]) * 5;

            long long nextUgly = min({cand2, cand3, cand5});
            ugly[i] = static_cast<int>(nextUgly);

            // Advance all matching candidates to deduplicate ties (e.g., 2*3 == 3*2 == 6)
            if (nextUgly == cand2) ++p2;
            if (nextUgly == cand3) ++p3;
            if (nextUgly == cand5) ++p5;
        }

        return ugly[n - 1];
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each step advances at least one of the three pointers by $1$ in $O(1)$ time.

**Space Complexity:** $O(N)$ for the ugly array of length n.

## 6. Common Mistakes to Avoid

Using else if instead of three independent ifs when advancing p2, p3, p5: Causes duplicate ugly numbers when two streams produce the same value (such as 6 or 10).

## 7. Interview Follow-Ups & Q&A

**Q:** How does this generalize when given an arbitrary list of k primes instead of [2, 3, 5]?

**A:** See LeetCode 313 (Super Ugly Number)—either track k pointers or maintain a min-heap of (nextVal, primeIdx, uglyIdx).
---
