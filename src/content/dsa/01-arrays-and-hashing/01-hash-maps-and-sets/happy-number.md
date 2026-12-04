---
title: Happy Number
order: 32
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/happy-number/
tags: [dsa, cpp, hashing, hash-set, cycle-detection]
---

# LeetCode 202 — Happy Number

**LeetCode:** [Happy Number](https://leetcode.com/problems/happy-number/)

## Problem

Starting with any positive integer `n`, repeatedly replace the number by the **sum of the squares of its digits**. Return `true` if this process reaches `1`, or `false` if it loops endlessly in a cycle that does not include `1`.

**Example:**
```text
Input:  n = 19
Output: true
Explanation: 1^2 + 9^2 = 82 -> 8^2 + 2^2 = 68 -> 6^2 + 8^2 = 100 -> 1^2 + 0^2 + 0^2 = 1.
```

---

## Optimal Approach: Digit-Square Transition + Cycle-Detection Hash Set

### 1. Core Intuition

For any `k`-digit number (`k >= 4`), the next value is at most $81k < 10^{k-1}$, so every trajectory rapidly drops below `243` (`9^2 + 9^2 + 9^2`) and must either hit `1` or enter a finite cycle.

Store each visited state in `unordered_set<int> seen`:
- While `n != 1`, if `!seen.insert(n).second`, a cycle has been detected—return `false`.
- Otherwise, advance `n = sumOfDigitSquares(n)`.

*(Note: Floyd's slow/fast pointer cycle detection also solves this in $O(1)$ space.)*

### 2. Optimal C++ Solution

```cpp
#include <unordered_set>
using namespace std;

class Solution {
    int nextNumber(int n) {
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
        unordered_set<int> seen;

        while (n != 1 && seen.insert(n).second) {
            n = nextNumber(n);
        }

        return n == 1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 2`

- `2` (inserted) $\rightarrow$ `4` (inserted) $\rightarrow$ `16` $\rightarrow$ `37` $\rightarrow$ `58` $\rightarrow$ `89` $\rightarrow$ `145` $\rightarrow$ `42` $\rightarrow$ `20` $\rightarrow$ `4`!
- `seen.insert(4).second` returns `false` $\rightarrow$ loop terminates with `n = 4 != 1` $\rightarrow$ return `false`.

### 4. Why This Works

Because all states after at most one step lie in `[1, 730]` (for `n <= INT_MAX = 2,147,483,647`), `seen` is guaranteed to terminate in $O(\log n)$ steps.

### 5. Important Edge Cases

- **`n == 1` immediately:** `while (n != 1 ...)` exits right away and returns `true`.
- **`n == INT_MAX` (`2147483647`):** First step produces $4 + 1 + 16 + 49 + 16 + 64 + 9 + 36 + 16 + 49 = 260$, well within 32-bit `int`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | First digit-sum step takes $O(\log_{10} n)$ and subsequent steps stay bounded below `730`. |
| **Space** | $O(1)$ | `seen` stores at most `~243` distinct states regardless of `n` (or strict $O(1)$ via Floyd's cycle detection). |

> **Interview Pattern:** State-Space Cycle Detection (`seen.insert(state).second`). Whenever a deterministic state transition `state = f(state)` can either reach a target or trap in a loop, record visited states in an `unordered_set`.
