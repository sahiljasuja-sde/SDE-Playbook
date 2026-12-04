---
title: Longest Duplicate Substring
order: 55
subsection: Rolling Hash and String Matching
difficulty: Hard
leetcode: https://leetcode.com/problems/longest-duplicate-substring/
tags: [dsa, cpp, hashing, rolling-hash, binary-search]
---

# LeetCode 1044 — Longest Duplicate Substring

**LeetCode:** [Longest Duplicate Substring](https://leetcode.com/problems/longest-duplicate-substring/)

## Problem

Given a string `s`, consider all **duplicated substrings**—contiguous substrings of `s` that occur **2 or more times** (occurrences may overlap). Return **any** duplicated substring that has the **longest possible length**, or `""` if none exists.

**Example:**
```text
Input:  s = "banana"
Output: "ana"
Explanation: "ana" occurs twice (indices 1..3 and 3..5); no duplicate substring of length 4 exists.
```

---

## Optimal Approach: Binary Search on Length `L` + Double-Modulus Rabin-Karp

### 1. Core Intuition

Monotonicity on length `L`: if a duplicate substring of length `L` exists, then duplicate substrings of all lengths `< L` also exist.
1. **Binary Search `L` in `[1, n - 1]`:** For candidate `mid`, check whether any substring of length `mid` appears twice.
2. **Collision-Proof Double Rolling Hash:** Because `n <= 3 * 10^4`, a single 32-bit prime modulus can suffer birthday-paradox hash collisions. Combine two independent prime moduli `MOD1 = 1e9 + 7` and `MOD2 = 1e9 + 9` into a single 64-bit key `(h1 << 32) | h2` inside `unordered_set<uint64_t> seen`!

### 2. Optimal C++ Solution

```cpp
#include <cstdint>
#include <string>
#include <unordered_set>
using namespace std;

class Solution {
    static constexpr uint64_t BASE = 131;
    static constexpr uint64_t MOD1 = 1000000007ULL;
    static constexpr uint64_t MOD2 = 1000000009ULL;

    int findDuplicateOfLength(const string& s, int len) {
        int n = static_cast<int>(s.size());
        uint64_t h1 = 0, h2 = 0;
        uint64_t pow1 = 1, pow2 = 1;

        for (int i = 0; i < len; ++i) {
            uint64_t val = static_cast<uint64_t>(s[i] - 'a' + 1);
            h1 = (h1 * BASE + val) % MOD1;
            h2 = (h2 * BASE + val) % MOD2;
            if (i + 1 < len) {
                pow1 = (pow1 * BASE) % MOD1;
                pow2 = (pow2 * BASE) % MOD2;
            }
        }

        unordered_set<uint64_t> seen;
        seen.reserve(n - len + 1);
        seen.insert((h1 << 32) | h2);

        for (int i = 1; i <= n - len; ++i) {
            uint64_t outVal = static_cast<uint64_t>(s[i - 1] - 'a' + 1);
            uint64_t inVal = static_cast<uint64_t>(s[i + len - 1] - 'a' + 1);

            h1 = (h1 + MOD1 - (outVal * pow1) % MOD1) % MOD1;
            h1 = (h1 * BASE + inVal) % MOD1;

            h2 = (h2 + MOD2 - (outVal * pow2) % MOD2) % MOD2;
            h2 = (h2 * BASE + inVal) % MOD2;

            uint64_t key = (h1 << 32) | h2;
            if (!seen.insert(key).second) {
                return i;
            }
        }

        return -1;
    }

public:
    string longestDupSubstring(string s) {
        int low = 1;
        int high = static_cast<int>(s.size()) - 1;
        int bestStart = -1;
        int bestLen = 0;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            int idx = findDuplicateOfLength(s, mid);

            if (idx != -1) {
                bestStart = idx;
                bestLen = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return bestStart == -1 ? "" : s.substr(bestStart, bestLen);
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "banana"` (`n = 6`, `low = 1, high = 5`)

- **`mid = 3`:** `"ban"`, `"ana"`, `"nan"`, `"ana"` (collision with index `1`!) $\rightarrow$ `idx = 3`, `bestStart = 3, bestLen = 3`, `low = 4`.
- **`mid = 4`:** `"bana"`, `"anan"`, `"nana"` (all unique) $\rightarrow$ `idx = -1`, `high = 3`.
- **Termination:** returns `s.substr(3, 3) = "ana"`.

### 4. Why This Works

Double hashing modulo `10^9 + 7` and `10^9 + 9` provides ~60 bits of collision resistance ($< 10^{-9}$ collision probability for $3 \times 10^4$ substrings) while keeping each rolling window step $O(1)$.

### 5. Important Edge Cases

- **All characters unique (`"abcd"`):** `mid = 1` returns `-1`, `bestStart` stays `-1`, returns `""`.
- **Overlapping duplicates (`"aaaa"`):** `mid = 3` matches `"aaa"` at indices `0` and `1`, returning `"aaa"`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | $O(\log n)$ binary search steps, each performing an $O(n)$ rolling-hash scan. |
| **Space** | $O(n)$ | Hash set stores up to `n` 64-bit substring fingerprints per binary search step. |

> **Interview Pattern:** Binary Search on Substring Length + Double Rolling Hash. Combine `MOD1 = 1e9 + 7` and `MOD2 = 1e9 + 9` into `(h1 << 32) | h2` whenever storing thousands of rolling hashes in a set.
