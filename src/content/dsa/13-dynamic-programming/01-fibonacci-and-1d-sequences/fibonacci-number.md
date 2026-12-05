---
title: Fibonacci Number
order: 1002
difficulty: Easy
leetcode: https://leetcode.com/problems/fibonacci-number/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, fibonacci]
subsection: "Dynamic Programming - Fibonacci and 1D Sequences"
---

# LeetCode 509 — Fibonacci Number

**LeetCode:** [Fibonacci Number](https://leetcode.com/problems/fibonacci-number/)

## Problem

The **Fibonacci numbers**, commonly denoted `F(n)`, form a sequence called the **Fibonacci sequence**, such that each number is the sum of the two preceding ones, starting from `0` and `1`:
$$F(0) = 0, \quad F(1) = 1, \quad F(n) = F(n - 1) + F(n - 2) \text{ for } n > 1$$
Given `n`, calculate `F(n)`.

**Example:**
```text
Input:  n = 4
Output: 3
Explanation: F(4) = F(3) + F(2) = 2 + 1 = 3.
```

---

## Optimal Approach: Iterative Bottom-Up State Compression ($O(1)$ Space)

### 1. Core Intuition

Naive recursion recomputes the same subtrees exponentially ($O(2^n)$ time). Bottom-up tabulation computes each state $F(2), F(3), \dots, F(n)$ once in linear order using two rolling variables `prev2 = F(i - 2)` and `prev1 = F(i - 1)`.

### 2. Optimal C++ Solution

```cpp
class Solution {
public:
    int fib(int n) {
        if (n <= 1) {
            return n;
        }

        int prev2 = 0; // F(0)
        int prev1 = 1; // F(1)

        for (int i = 2; i <= n; ++i) {
            int curr = prev1 + prev2;
            prev2 = prev1;
            prev1 = curr;
        }

        return prev1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 6`

- Init: `prev2 = 0` (`F(0)`), `prev1 = 1` (`F(1)`).
- `i = 2`: `curr = 1` (`F(2)`).
- `i = 3`: `curr = 2` (`F(3)`).
- `i = 4`: `curr = 3` (`F(4)`).
- `i = 5`: `curr = 5` (`F(5)`).
- `i = 6`: `curr = 8` (`F(6)`).

**Final Output:** `8`

### 4. Why This Works

Evaluating in topological order `i = 2 .. n` guarantees both $F(i - 1)$ and $F(i - 2)$ are finalized before computing $F(i)$, eliminating exponential tree branching.

### 5. Important Edge Cases & Follow-Ups

- **`n = 0`:** Returns `0` directly via `if (n <= 1) return n;`.
- **Follow-up — Massive `n` (e.g. $n \le 10^{18}$ modulo $10^9 + 7$):** Use $2 \times 2$ Matrix Exponentiation $\begin{pmatrix} 1 & 1 \\ 1 & 0 \end{pmatrix}^n$ or Fast Doubling in $O(\log n)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single iterative pass from `2` to `n`. |
| **Space** | $O(1)$ | Constant scalar state (`prev2`, `prev1`). |

> **Interview Pattern:** Canonical Memoization-to-Tabulation-to-$O(1)$-Rolling-State progression.
