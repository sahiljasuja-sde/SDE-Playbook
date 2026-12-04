---
title: Find Substring with Given Hash Value
order: 59
subsection: Rolling Hash and String Matching
difficulty: Hard
leetcode: https://leetcode.com/problems/find-substring-with-given-hash-value/
tags: [dsa, cpp, hashing, rolling-hash, modular-arithmetic]
---

# LeetCode 2156 — Find Substring with Given Hash Value

**LeetCode:** [Find Substring with Given Hash Value](https://leetcode.com/problems/find-substring-with-given-hash-value/)

## Problem

The hash of a 0-indexed string `s` of length `k` is defined as:
$$\text{hash}(s, p, m) = \left(\text{val}(s[0]) \cdot p^0 + \text{val}(s[1]) \cdot p^1 + \dots + \text{val}(s[k - 1]) \cdot p^{k - 1}\right) \bmod m$$
where `val(c) = c - 'a' + 1`. Return the **first** substring of `s` of length `k` whose hash equals `hashValue`.

**Example:**
```text
Input:  s = "leetcode", power = 7, modulo = 20, k = 2, hashValue = 0
Output: "ee"
Explanation: hash("ee") = (5 * 1 + 5 * 7) % 20 = 40 % 20 = 0.
```

---

## Optimal Approach: Reverse Right-to-Left Rolling Hash (No Modular Inverse Needed!)

### 1. Core Intuition

Notice that `modulo` is **not guaranteed to be prime**, so `power` may **not** be coprime to `modulo`—meaning modular division (` / power mod modulo`) does **not** exist!

**Trick — Slide from Right to Left:**
When sliding left from `[i + 1 .. i + k]` to `[i .. i + k - 1]`:
- Every surviving character's exponent **increases** by `1` (simply multiply the existing hash by `power`!).
- Subtract the outgoing rightmost character `val(s[i + k]) * power^k mod modulo`.
- Add the incoming leftmost character `val(s[i]) * power^0`.

This requires **only multiplication, addition, and subtraction**—zero modular inverses! Track `bestIdx` whenever `currHash == hashValue` so the leftmost valid index is retained.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string subStrHash(string s, int power, int modulo, int k, int hashValue) {
        int n = static_cast<int>(s.size());
        long long currHash = 0;
        long long powK = 1;  // Will hold (power^k) % modulo
        int bestIdx = 0;

        // Build initial hash for the rightmost window [n - k .. n - 1]
        for (int i = n - 1; i >= n - k; --i) {
            int val = s[i] - 'a' + 1;
            currHash = (currHash * power + val) % modulo;
            powK = (powK * power) % modulo;
        }

        if (currHash == hashValue) {
            bestIdx = n - k;
        }

        // Roll leftward down to index 0
        for (int i = n - k - 1; i >= 0; --i) {
            int inVal = s[i] - 'a' + 1;
            int outVal = s[i + k] - 'a' + 1;

            currHash = (currHash * power + inVal - (outVal * powK) % modulo + modulo) % modulo;

            if (currHash == hashValue) {
                bestIdx = i;
            }
        }

        return s.substr(bestIdx, k);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "fbxzaad"`, `power = 31`, `modulo = 100`, `k = 3`, `hashValue = 32` (`n = 7`)

1. **Rightmost window `[4..6]` (`"aad"`):**
   - `currHash = (4 * 31^2 + 1 * 31 + 1) % 100 = (3844 + 32) % 100 = 76 != 32`, `powK = 31^3 % 100 = 91`.
2. **Roll left (`i = 3..0`):**
   - `i = 3` (`"zaa"`): `currHash = (76 * 31 + 26 - 4 * 91 + 1000) % 100 = 18 != 32`.
   - `i = 2` (`"xza"`): `currHash = (18 * 31 + 24 - 1 * 91 + 100) % 100 = 91 != 32`.
   - `i = 1` (`"bxz"`): `currHash = (91 * 31 + 2 - 1 * 91 + 100) % 100 = 32 == 32` $\rightarrow$ `bestIdx = 1`!
   - `i = 0` (`"fbx"`): `currHash != 32`.

**Final Output:** `s.substr(1, 3) = "bxz"`

### 4. Why This Works

Sliding opposite to the direction of increasing powers converts division by `power` into multiplication by `power`, working for arbitrary composite moduli.

### 5. Important Edge Cases

- **`modulo == 1`:** `hashValue` is `0`; `bestIdx` updates all the way down to `0` and returns `s.substr(0, k)`.
- **`power = 10^9, modulo = 10^9 + 7`:** `outVal * powK` is at most $26 \times 10^9 < 2^{63} - 1$, fitting safely in 64-bit `long long`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single right-to-left pass over `s` with $O(1)$ arithmetic per index. |
| **Space** | $O(1)$ | Constant `long long` registers excluding output substring. |

> **Interview Pattern:** Reverse-Direction Rolling Hash. When a polynomial hash assigns $p^0$ to the leftmost element and `modulo` may be composite, roll **right-to-left** to avoid modular division.
