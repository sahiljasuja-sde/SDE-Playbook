---
title: Kth Smallest Number in Multiplication Table – LeetCode 668 (Hard)
order: 6
subsection: DSA
---

# Kth Smallest Number in Multiplication Table – LeetCode 668 (Hard)

* **LeetCode Link:** [LeetCode 668 – Kth Smallest Number in Multiplication Table](https://leetcode.com/problems/kth-smallest-number-in-multiplication-table/)
* **Section & Pattern:** Pattern 3 – K-Way Merge / Sorted Matrix Order Statistics | Binary Search on Value Range
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Problem Statement
Nearly everyone has used the multiplication table. The multiplication table of size `m x n` is an integer matrix `mat` where `mat[i][j] == i * j` (**`1`-indexed**, so `1 <= i <= m` and `1 <= j <= n`).

Given three integers `m`, `n`, and `k`, **return the `k`-th smallest element in the `m x n` multiplication table** (`1`-indexed).

### Examples
* **Example 1:** `m = 3, n = 3, k = 5`
  * Sorted `3 x 3` table (`1..3` $\times$ `1..3`): `[1, 2, 2, 3, 3, 4, 6, 6, 9]`.
  * 5th smallest element is **`3`**.
* **Example 2:** `m = 2, n = 3, k = 6`
  * Sorted table (`1..2` $\times$ `1..3`): `[1, 2, 2, 3, 4, 6]`.
  * 6th smallest element is **`6`**.

---

## 2. Key Intuition: Binary Search on Value `[1, m * n]` + $O(m)$ Row Counting

An `m x n` multiplication table can have up to $10^5 \times 10^5 = 10^{10}$ entries, so a heap over all elements is too slow. Instead, **binary search the answer value** `mid` in `[1, m * n]`:
* For any candidate value `x`, row `i` (`1 <= i <= m`) contains values `i * 1, i * 2, ..., i * n`.
* How many entries in row `i` are **less than or equal to `x`**?
  $$\text{countInRow}(i, x) = \min\Bigl(n,\; \left\lfloor \frac{x}{i} \right\rfloor\Bigr)$$
* Summing `countInRow(i, mid)` across `i = 1 .. m` gives `totalLessOrEqual(mid)` in **$O(m)$** time!
* We want the **smallest `mid`** such that `totalLessOrEqual(mid) >= k`:
  * If `countLessOrEqual(mid) >= k`, `mid` (or something smaller) can be the `k`-th smallest $\implies$ `hi = mid`.
  * Else (`countLessOrEqual(mid) < k`), `mid` is too small $\implies$ `lo = mid + 1`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `m = 3, n = 3, k = 5`, `lo = 1, hi = 9`:
* `mid = 5`: counts per row: `min(3, 5/1)=3`, `min(3, 5/2)=2`, `min(3, 5/3)=1` $\implies$ total `6 >= 5` $\to$ `hi = 5`.
* `mid = 3`: counts per row: `min(3, 3/1)=3`, `min(3, 3/2)=1`, `min(3, 3/3)=1` $\implies$ total `5 >= 5` $\to$ `hi = 3`.
* `mid = 2`: counts per row: `min(3, 2/1)=2`, `min(3, 2/2)=1`, `min(3, 2/3)=0` $\implies$ total `3 < 5` $\to$ `lo = 3`.
* Loop ends at `lo == hi == 3` $\implies$ return **`3`**.

---

## 4. C++ Solution ($O(m \log(m \cdot n))$ Time, $O(1)$ Space)

```cpp
#include <algorithm>
using namespace std;

class Solution {
private:
    long long countLessOrEqual(int m, int n, long long target) const {
        long long total = 0;
        for (int row = 1; row <= m; ++row) {
            long long inRow = min<long long>(n, target / row);
            total += inRow;
        }
        return total;
    }

public:
    int findKthNumber(int m, int n, int k) {
        long long lo = 1;
        long long hi = static_cast<long long>(m) * n;

        while (lo < hi) {
            long long mid = lo + (hi - lo) / 2;
            if (countLessOrEqual(m, n, mid) >= k) {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }

        return static_cast<int>(lo);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(m \log(m \cdot n))$ — binary search over [1, m * n] takes $\log_2(m \cdot n)$ steps, and each step sums m rows in $O(m)$. (Optimizing to min(m, n) rows further shrinks the inner loop.)

**Space Complexity:** $O(1)$ auxiliary space.

## 6. Common Mistakes to Avoid

Using int for hi = m * n or lo + (hi - lo) / 2: m * n up to $10^{10}$ overflows 32-bit int; use long long.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is the converged value lo guaranteed to actually exist in the multiplication table?

**A:** Because countLessOrEqual(x) is a step function that increases only at actual table entries i * j; lo is the smallest value where the cumulative count reaches at least k, which must occur at the k-th table value itself.
---
