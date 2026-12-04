---
title: Distinct Echo Substrings
order: 56
subsection: Rolling Hash and String Matching
difficulty: Hard
leetcode: https://leetcode.com/problems/distinct-echo-substrings/
tags: [dsa, cpp, hashing, rolling-hash, prefix-hash]
---

# LeetCode 1316 — Distinct Echo Substrings

**LeetCode:** [Distinct Echo Substrings](https://leetcode.com/problems/distinct-echo-substrings/)

## Problem

Return the number of **distinct non-empty substrings** of `text` that can be written as the concatenation of some string with itself (`a + a`).

**Example:**
```text
Input:  text = "abcabcabc"
Output: 3
Explanation: The 3 distinct echo substrings are "abcabc", "bcabca", and "cabcab".
```

---

## Optimal Approach: Prefix Polynomial Rolling Hash ($O(1)$ Substring Comparison)

### 1. Core Intuition

Precompute prefix hashes `pref[0..n]` and base powers `powBase[0..n]` using double modulo hashing (`MOD1 = 1e9 + 7`, `MOD2 = 1e9 + 9`) so the exact hash of **any** substring `text[l .. r - 1]` is retrieved in **$O(1)$**:
$$H(l, r) = \left(\text{pref}[r] - \text{pref}[l] \cdot \text{powBase}[r - l]\right) \bmod \text{MOD}$$

For every half-length `half = 1 .. n / 2` and every starting index `i = 0 .. n - 2 * half`:
- Compare `getHash(i, i + half) == getHash(i + half, i + 2 * half)` in $O(1)$.
- If equal, insert the full echo hash `getHash(i, i + 2 * half)` into `unordered_set<uint64_t> uniqueEchoes`.

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    static constexpr uint64_t BASE = 131;
    static constexpr uint64_t MOD1 = 1000000007ULL;
    static constexpr uint64_t MOD2 = 1000000009ULL;

public:
    int distinctEchoSubstrings(string text) {
        int n = static_cast<int>(text.size());
        vector<uint64_t> pref1(n + 1, 0), pref2(n + 1, 0);
        vector<uint64_t> pow1(n + 1, 1), pow2(n + 1, 1);

        for (int i = 0; i < n; ++i) {
            uint64_t val = static_cast<uint64_t>(text[i] - 'a' + 1);
            pref1[i + 1] = (pref1[i] * BASE + val) % MOD1;
            pref2[i + 1] = (pref2[i] * BASE + val) % MOD2;
            pow1[i + 1] = (pow1[i] * BASE) % MOD1;
            pow2[i + 1] = (pow2[i] * BASE) % MOD2;
        }

        auto getHash = [&](int l, int r) -> uint64_t {
            int len = r - l;
            uint64_t h1 = (pref1[r] + MOD1 - (pref1[l] * pow1[len]) % MOD1) % MOD1;
            uint64_t h2 = (pref2[r] + MOD2 - (pref2[l] * pow2[len]) % MOD2) % MOD2;
            return (h1 << 32) | h2;
        };

        unordered_set<uint64_t> uniqueEchoes;
        for (int half = 1; half * 2 <= n; ++half) {
            for (int i = 0; i + 2 * half <= n; ++i) {
                if (getHash(i, i + half) == getHash(i + half, i + 2 * half)) {
                    uniqueEchoes.insert(getHash(i, i + 2 * half));
                }
            }
        }

        return static_cast<int>(uniqueEchoes.size());
    }
};
```

### 3. Detailed Dry Run

**Input:** `text = "abcabcabc"` (`n = 9`)

- `half = 1, 2`: no adjacent equal blocks of length 1 or 2.
- `half = 3`:
  - `i = 0`: `text[0..2] == text[3..5]` (`"abc" == "abc"`) $\rightarrow$ insert hash(`"abcabc"`).
  - `i = 1`: `text[1..3] == text[4..6]` (`"bca" == "bca"`) $\rightarrow$ insert hash(`"bcabca"`).
  - `i = 2`: `text[2..4] == text[5..7]` (`"cab" == "cab"`) $\rightarrow$ insert hash(`"cabcab"`).
  - `i = 3`: `text[3..5] == text[6..8]` (`"abc" == "abc"`) $\rightarrow$ duplicate hash(`"abcabc"`), ignored by set.
- `half = 4`: no matches.

**Final Output:** `3`

### 4. Why This Works

Prefix hash arrays enable $O(1)$ range substring equality queries without allocating $O(n^2)$ substring copies, reducing total runtime from $O(n^3)$ to $O(n^2)$.

### 5. Important Edge Cases

- **All identical characters (`"aaaa"`):** `half = 1` finds `"aa"` (3 times $\rightarrow$ 1 distinct), `half = 2` finds `"aaaa"` (1 time $\rightarrow$ 1 distinct), returning `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n^2)$ | $O(n)$ prefix hash precomputation + $O(n^2)$ `(half, i)` pairs checked in $O(1)$ each. |
| **Space** | $O(n^2)$ | `uniqueEchoes` stores at most $O(n^2)$ distinct 64-bit hashes. |

> **Interview Pattern:** Prefix Rolling Hash Table (`pref[r] - pref[l] * pow[r - l]`). Precompute prefix hashes once whenever an algorithm requires $O(1)$ substring equality checks across arbitrary `[l, r)` ranges.
