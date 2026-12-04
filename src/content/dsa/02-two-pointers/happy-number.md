---
title: Happy Number
order: 12
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, math]
---

# LeetCode 202 — Happy Number

**LeetCode:** [#202 Happy Number](https://leetcode.com/problems/happy-number/) · Easy

## Problem

Write an algorithm to determine if a number `n` is **happy**:
- Starting with any positive integer, replace the number by the sum of the squares of its digits.
- Repeat the process until the number equals `1` (where it will stay), or it loops endlessly in a cycle which does not include `1`.
- Return `true` if `n` is a happy number, and `false` if not.

**Example:**
```text
Input:  n = 19
Output: true
Explanation:
1^2 + 9^2 = 82
8^2 + 2^2 = 68
6^2 + 8^2 = 100
1^2 + 0^2 + 0^2 = 1
```

---

## Optimal Approach: Implicit Functional Graph + Floyd's Cycle Detection

### 1. Core Intuition

Every positive integer `n` maps deterministically to a single next integer $f(n)$ (the sum of the squares of its digits). This defines a directed functional graph where every node has out-degree $1$.

Instead of storing visited integers in an `unordered_set` ($O(\log n)$ space), treat `nextVal(n)` as `node->next` and run **Floyd's Tortoise and Hare**:
- `slow = nextVal(slow)` (1 transition)
- `fast = nextVal(nextVal(fast))` (2 transitions)

If `fast` reaches `1`, the number is happy (`true`). Otherwise, `slow` and `fast` are guaranteed to collide inside a cycle (`false`).

### 2. Optimal C++ Solution

```cpp
class Solution {
    int nextVal(int n) {
        int sum = 0;
        while (n > 0) {
            int digit = n % 10;
            sum += digit * digit;
            n /= 10;
        }
        return sum;
    }

public:
    bool isHappy(int n) {
        int slow = n;
        int fast = nextVal(n);

        while (fast != 1 && slow != fast) {
            slow = nextVal(slow);
            fast = nextVal(nextVal(fast));
        }

        return fast == 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 2`  
**Initially:** `slow = 2`, `fast = nextVal(2) = 4`

- **Step 1:** `slow = 4`, `fast = nextVal(nextVal(4)) = nextVal(16) = 37`
- **Step 2:** `slow = 16`, `fast = nextVal(nextVal(37)) = nextVal(58) = 89`
- **Step 3:** `slow = 37`, `fast = nextVal(nextVal(89)) = nextVal(145) = 42`
- **Step 4:** `slow = 58`, `fast = nextVal(nextVal(42)) = nextVal(20) = 4`
- **Step 5:** `slow = 89`, `fast = nextVal(nextVal(4)) = nextVal(16) = 37`
- **Step 6:** `slow = 145`, `fast = nextVal(nextVal(37)) = nextVal(58) = 89`
- **Step 7:** `slow = 42`, `fast = nextVal(nextVal(89)) = nextVal(145) = 42`
- `slow == fast == 42` (`fast != 1`) $\rightarrow$ loop exits and returns `false`.

### 4. Why This Works

For any $k$-digit number with $k \ge 4$, the maximum digit-square sum is $81k &lt; 10^{k-1}$, so numbers shrink strictly until entering $[1, 243]$. Because the reachable state space is finite and deterministic, every sequence either hits `1` or enters a cycle.

### 5. Important Edge Cases

- **`n = 1`:** `fast = nextVal(1) = 1`; the `while (fast != 1 ...)` loop skips immediately and returns `true`.
- **Large 32-bit integer:** `n = 2147483647` $\rightarrow$ `nextVal` is $2^2 + 1^2 + 4^2 + \dots + 7^2 = 260$, well within `int` bounds.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Computing `nextVal(n)` takes $O(\log_{10} n)$ digit extractions, and after 1 step the value is bounded by $\le 810$. |
| **Space** | $O(1)$ | Replaces a visited hash set with two integer state variables. |

&gt; **Interview Pattern:** Implicit Graph Cycle Detection. Any deterministic state transition $x_{t+1} = f(x_t)$ over a bounded domain can be checked for cycles in $O(1)$ space using Floyd's `slow` and `fast` pointers.
