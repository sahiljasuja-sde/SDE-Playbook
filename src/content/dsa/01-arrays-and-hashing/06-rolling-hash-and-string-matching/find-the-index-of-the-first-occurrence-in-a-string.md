---
title: Find the Index of the First Occurrence in a String
order: 53
subsection: Rolling Hash and String Matching
difficulty: Easy
leetcode: https://leetcode.com/problems/find-the-index-of-the-first-occurrence-in-a-string/
tags: [dsa, cpp, hashing, rolling-hash, rabin-karp, string]
---

# LeetCode 28 — Find the Index of the First Occurrence in a String

**LeetCode:** [Find the Index of the First Occurrence in a String](https://leetcode.com/problems/find-the-index-of-the-first-occurrence-in-a-string/)

## Problem

Given two strings `needle` and `haystack`, return the index of the **first occurrence** of `needle` in `haystack`, or `-1` if `needle` is not part of `haystack`.

**Example:**
```text
Input:  haystack = "sadbutsad", needle = "sad"
Output: 0
Explanation: "sad" occurs at index 0 and index 6; the first occurrence is 0.
```

---

## Optimal Approach: Rabin-Karp Polynomial Rolling Hash

### 1. Core Intuition

Treat each length-`m` substring as a base-`P` polynomial modulo a large prime `MOD = 1e9 + 7`:
$$H(s[0 \dots m-1]) = \left(\sum_{i=0}^{m-1} s[i] \cdot P^{m - 1 - i}\right) \bmod \text{MOD}$$

1. Precompute `highPow = P^(m - 1) mod MOD`, `needleHash`, and `windowHash` for `haystack[0..m-1]`.
2. Slide across `haystack`: whenever `windowHash == needleHash`, verify `haystack.compare(i, m, needle) == 0` (eliminating false positives from hash collisions) and return `i`.
3. Update `windowHash` in $O(1)$ by subtracting `haystack[i] * highPow`, multiplying by `P`, and adding `haystack[i + m]`.

### 2. Optimal C++ Solution

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int strStr(string haystack, string needle) {
        int n = static_cast<int>(haystack.size());
        int m = static_cast<int>(needle.size());
        if (m == 0) return 0;
        if (m > n) return -1;

        constexpr long long BASE = 31;
        constexpr long long MOD = 1000000007LL;

        long long highPow = 1;
        for (int i = 0; i < m - 1; ++i) {
            highPow = (highPow * BASE) % MOD;
        }

        long long needleHash = 0;
        long long windowHash = 0;
        for (int i = 0; i < m; ++i) {
            needleHash = (needleHash * BASE + (needle[i] - 'a' + 1)) % MOD;
            windowHash = (windowHash * BASE + (haystack[i] - 'a' + 1)) % MOD;
        }

        for (int i = 0; i <= n - m; ++i) {
            if (windowHash == needleHash && haystack.compare(i, m, needle) == 0) {
                return i;
            }

            if (i < n - m) {
                long long leading = (haystack[i] - 'a' + 1) * highPow % MOD;
                windowHash = (windowHash - leading + MOD) % MOD;
                windowHash = (windowHash * BASE + (haystack[i + m] - 'a' + 1)) % MOD;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `haystack = "butsad"`, `needle = "sad"` (`n = 6, m = 3, BASE = 31`)

- `highPow = 31^2 = 961`.
- `needleHash("sad")` $= (19 \cdot 961 + 1 \cdot 31 + 4) = 18294$.
- `i = 0 ("but")`: `windowHash = 2645 != 18294` $\rightarrow$ roll out `'b'`, roll in `'s'`.
- `i = 1 ("uts")` $\rightarrow$ `i = 2 ("tsa")` $\rightarrow$ `i = 3 ("sad")`: `windowHash == 18294` and `haystack.compare(3, 3, "sad") == 0` $\rightarrow$ return `3`.

### 4. Why This Works

Mapping `'a'..'z'` to `1..26` (non-zero!) ensures leading `'a'`s contribute non-zero polynomial weight, and verifying `haystack.compare` on hash hits guarantees 100% correctness.

### 5. Important Edge Cases

- **`needle.size() > haystack.size()`:** Handled in $O(1)$ at the top, returning `-1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n + m)$ average | $O(m)$ initial hash + $O(1)$ rolling updates across $n - m$ positions. |
| **Space** | $O(1)$ | Constant integer hash accumulators. |

> **Interview Pattern:** Rabin-Karp Rolling Window (`((hash - out * BASE^(m-1)) * BASE + in) % MOD`). Always map characters to `1..26` (never `0..25`) and add `+ MOD` before `% MOD` after subtraction.
