---
title: Multiply Strings
order: 149
subsection: "Math & Geometry"
difficulty: Medium
leetcode: https://leetcode.com/problems/multiply-strings/
tags: [dsa, cpp, faang-160, math, string, simulation]
---

# LeetCode 43 — Multiply Strings

**LeetCode:** [Multiply Strings](https://leetcode.com/problems/multiply-strings/)

## Problem

Given two non-negative integers `num1` and `num2` represented as strings, return the product of `num1` and `num2`, also represented as a string. **Note:** You must not use any built-in BigInteger library or convert the inputs to integer directly.

**Example:**
```text
Input:  num1 = "123", num2 = "456"
Output: "56088"
Explanation: Digit product num1[i] * num2[j] lands directly at indices [i + j, i + j + 1] in a buffer of length m + n.
```

---

## Optimal Approach: Positional Digit-Product Array (`[i + j, i + j + 1]`)

### 1. Core Intuition

The product of an $m$-digit number and an $n$-digit number has at most $m + n$ digits. In grade-school multiplication, multiplying digit `num1[i]` by `num2[j]` contributes directly to two fixed positions in a zero-initialized `vector<int> pos(m + n, 0)`:
- **Ones place:** `p2 = i + j + 1`
- **Carry (tens) place:** `p1 = i + j`

Scan both strings right-to-left (`i = m - 1 .. 0`, `j = n - 1 .. 0`):
1. Compute `int sum = (num1[i] - '0') * (num2[j] - '0') + pos[p2]`.
2. Store `pos[p2] = sum % 10` and add carry `pos[p1] += sum / 10`.
3. Convert `pos` to a string while skipping leading zeros.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string multiply(string num1, string num2) {
        if (num1 == "0" || num2 == "0") {
            return "0";
        }

        int m = static_cast<int>(num1.size());
        int n = static_cast<int>(num2.size());
        vector<int> pos(m + n, 0);

        for (int i = m - 1; i >= 0; --i) {
            int d1 = num1[i] - '0';
            for (int j = n - 1; j >= 0; --j) {
                int d2 = num2[j] - '0';
                int p1 = i + j;
                int p2 = i + j + 1;

                int sum = d1 * d2 + pos[p2];
                pos[p2] = sum % 10;
                pos[p1] += sum / 10;
            }
        }

        string product;
        product.reserve(m + n);
        for (int digit : pos) {
            if (!(product.empty() && digit == 0)) {
                product.push_back(static_cast<char>('0' + digit));
            }
        }

        return product.empty() ? "0" : product;
    }
};
```

### 3. Detailed Dry Run

**Input:** `num1 = "25"`, `num2 = "34"` (`m = 2, n = 2`, `pos = {0, 0, 0, 0}`)

- `i = 1 ('5'), j = 1 ('4')`: `20 + pos[3] = 20` $\rightarrow$ `pos = {0, 0, 2, 0}`.
- `i = 1 ('5'), j = 0 ('3')`: `15 + pos[2] = 17` $\rightarrow$ `pos = {0, 1, 7, 0}`.
- `i = 0 ('2'), j = 1 ('4')`: `8 + pos[2] = 15` $\rightarrow$ `pos = {0, 2, 5, 0}`.
- `i = 0 ('2'), j = 0 ('3')`: `6 + pos[1] = 8` $\rightarrow$ `pos = {0, 8, 5, 0}`.
- Skip leading `0` $\rightarrow$ `"850"`.

**Final Output:** `"850"`

### 4. Why This Works

Even if `pos[p1]` temporarily exceeds `9` during an intermediate step, the very next outer/inner step where `p1` becomes `p2` reduces `sum % 10` and propagates `sum / 10` leftward, so every slot in `pos` ends strictly within `0..9`.

### 5. Important Edge Cases & Follow-Ups

- **Multiplication by `"0"` (`num1 = "0", num2 = "98765"`):** Early guard `if (num1 == "0" || num2 == "0") return "0";` returns `"0"` immediately in $O(1)$ time rather than producing `"00000"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(M \cdot N)$ | Evaluates all $M \cdot N$ pairwise digit multiplications in constant time each. |
| **Space** | $O(M + N)$ | Positional integer buffer of size $M + N$. |

> **Interview Pattern:** Index-Aligned Positional Product (`p1 = i + j, p2 = i + j + 1`). Eliminates the need to build and sum $N$ intermediate partial-product strings.
