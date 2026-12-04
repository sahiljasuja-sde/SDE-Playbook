---
title: Happy Number
order: 146
subsection: "Math & Geometry"
difficulty: Easy
leetcode: https://leetcode.com/problems/happy-number/
tags: [dsa, cpp, faang-160, math, two-pointers, hash-set]
---

# LeetCode 202 — Happy Number

**LeetCode:** [Happy Number](https://leetcode.com/problems/happy-number/)

## Problem

Write an algorithm to determine if a number `n` is **happy**. A happy number is defined by starting with any positive integer, replacing the number by the sum of the squares of its digits, and repeating the process until the number equals `1` (where it will stay), or it **loops endlessly in a cycle** which does not include `1`. Return `true` if `n` is a happy number, and `false` if not.

**Example:**
```text
Input:  n = 19
Output: true
Explanation: 1^2 + 9^2 = 82 -> 8^2 + 2^2 = 68 -> 6^2 + 8^2 = 100 -> 1^2 + 0^2 + 0^2 = 1.
```

---

## Optimal Approach: Floyd's Tortoise and Hare Cycle Detection ($O(1)$ Space)

### 1. Core Intuition

For any 4-digit or larger integer ($d \ge 4$ digits), the maximum digit-square sum is $81d < 10^{d - 1}$ (e.g., $9999 \rightarrow 324 \rightarrow 29$), so every sequence is guaranteed to drop into `[1, 243]` within a few steps and either reach `1` or enter a finite cycle. Instead of storing visited integers in an `unordered_set`, apply **Floyd's Cycle-Finding Algorithm** on the implicit function $f(x) = \text{sumOfSquares}(x)$:
1. Initialize `slow = n` and `fast = sumOfSquares(n)`.
2. While `fast != 1 && slow != fast`:
   - Advance `slow` by 1 step: `slow = sumOfSquares(slow)`.
   - Advance `fast` by 2 steps: `fast = sumOfSquares(sumOfSquares(fast))`.
3. Return `fast == 1`.

### 2. Optimal C++ Solution

```cpp
class Solution {
    int sumOfSquares(int x) {
        int sum = 0;
        while (x > 0) {
            int digit = x % 10;
            sum += digit * digit;
            x /= 10;
        }
        return sum;
    }

public:
    bool isHappy(int n) {
        int slow = n;
        int fast = sumOfSquares(n);

        while (fast != 1 && slow != fast) {
            slow = sumOfSquares(slow);
            fast = sumOfSquares(sumOfSquares(fast));
        }

        return fast == 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 2`

- Init: `slow = 2`, `fast = 4`.
- Step 1: `slow = 4`, `fast = 16 -> 37`.
- Step 2: `slow = 16`, `fast = 58 -> 89`.
- Step 3: `slow = 37`, `fast = 145 -> 42`.
- Step 4: `slow = 58`, `fast = 20 -> 4`.
- Step 5: `slow = 89`, `fast = 16 -> 37`.
- Step 6: `slow = 145`, `fast = 58 -> 89`.
- Step 7: `slow = 42`, `fast = 145 -> 42` $\rightarrow$ `slow == fast == 42`! Loop exits, returns `false`.

**Final Output:** `false`

### 4. Why This Works

Any deterministic sequence mapping a finite state space into itself is a "rho-shaped" ($\rho$) path ending in a cycle, so two pointers moving at speeds `1x` and `2x` are guaranteed to meet inside the cycle in $O(\log n)$ steps with zero heap memory.

### 5. Important Edge Cases & Follow-Ups

- **`n = 1`:** `fast = sumOfSquares(1) = 1`, loop exits immediately, returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | First step processes $O(\log_{10} n)$ digits; subsequent numbers are bounded by $O(\log n)$ and enter a cycle of length $\le 243$. |
| **Space** | $O(1)$ | Uses only two integer pointers (`slow` and `fast`), avoiding `unordered_set` allocation. |

> **Interview Pattern:** Implicit-Graph Floyd's Cycle Detection (`slow = f(slow); fast = f(f(fast));`). Whenever a sequence follows $x_{k+1} = f(x_k)$, Floyd's algorithm detects loops in $O(1)$ space just like Linked List Cycle (LC 141).
