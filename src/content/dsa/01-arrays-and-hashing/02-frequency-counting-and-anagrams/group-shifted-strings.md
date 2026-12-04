---
title: Group Shifted Strings
order: 22
subsection: Frequency Counting and Anagrams
difficulty: Medium
leetcode: https://leetcode.com/problems/group-shifted-strings/
tags: [dsa, cpp, hashing, canonical-key, modular-arithmetic]
---

# LeetCode 249 — Group Shifted Strings

**LeetCode:** [Group Shifted Strings](https://leetcode.com/problems/group-shifted-strings/)

## Problem

We can **shift** a string by advancing every character to its successive letter in the alphabet (`'z'` wraps around to `'a'`). Given an array of lowercase strings `strings`, group all strings that belong to the **same shifting sequence**.

**Example:**
```text
Input:  strings = {"abc", "bcd", "acef", "xyz", "az", "ba", "a", "z"}
Output: {{"abc", "bcd", "xyz"}, {"acef"}, {"az", "ba"}, {"a", "z"}}
Explanation: "az" and "ba" both have wrap-around adjacent step +25 mod 26.
```

---

## Optimal Approach: Zero-Anchored Modular Shift Signature

### 1. Core Intuition

Two strings `s` and `t` of the same length belong to the same shifting sequence **if and only if shifting both so their first character becomes `'a'` produces the exact same string**:
$$\text{canonical}[i] = \text{'a'} + \frac{(s[i] - s[0] + 26) \bmod 26}{1}$$

- `"abc"` $\rightarrow$ shifts by `0` $\rightarrow$ `"abc"`
- `"xyz"` $\rightarrow$ shifts by `-23` (`+3 mod 26`) $\rightarrow$ `'x'->'a'`, `'y'->'b'`, `'z'->'c'` $\rightarrow$ `"abc"`
- `"az"` $\rightarrow$ `"az"`
- `"ba"` $\rightarrow$ `'b'->'a'`, `'a'->'a' + ('a' - 'b' + 26) % 26 = 'z'` $\rightarrow$ `"az"`

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Solution {
    string getShiftSignature(const string& s) {
        string sig;
        sig.reserve(s.size());
        int base = s[0];

        for (char c : s) {
            int offset = (c - base + 26) % 26;
            sig.push_back(static_cast<char>('a' + offset));
        }

        return sig;
    }

public:
    vector<vector<string>> groupStrings(vector<string>& strings) {
        unordered_map<string, vector<string>> groups;
        groups.reserve(strings.size());

        for (string& s : strings) {
            string key = getShiftSignature(s);
            groups[key].push_back(std::move(s));
        }

        vector<vector<string>> result;
        result.reserve(groups.size());
        for (auto& [key, bucket] : groups) {
            result.push_back(std::move(bucket));
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `strings = {"abc", "xyz", "az", "ba", "a", "z"}`

- `"abc"` $\rightarrow$ `base = 'a'`, offsets `(0, 1, 2)` $\rightarrow$ key `"abc"`.
- `"xyz"` $\rightarrow$ `base = 'x'`, offsets `(0, 1, 2)` $\rightarrow$ key `"abc"`.
- `"az"` $\rightarrow$ `base = 'a'`, offsets `(0, 25)` $\rightarrow$ key `"az"`.
- `"ba"` $\rightarrow$ `base = 'b'`, offsets `(0, (97 - 98 + 26) % 26 = 25)` $\rightarrow$ key `"az"`.
- `"a"` and `"z"` $\rightarrow$ both yield key `"a"`.

**Final Output:** `{{"abc", "xyz"}, {"az", "ba"}, {"a", "z"}}`

### 4. Why This Works

Subtracting `s[0]` modulo `26` normalizes the cyclic rotation offset while preserving both string length and every inter-character modular distance.

### 5. Important Edge Cases

- **Single-character strings (`"a"`, `"m"`, `"z"`):** All normalize to `"a"`, grouping together as required.
- **Wrap-around negative differences (`'a' - 'z'`):** Adding `+ 26` before `% 26` prevents negative remainders in C++.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot K)$ | Computes an $O(K)$ signature for each of the $N$ strings without sorting. |
| **Space** | $O(N \cdot K)$ | Stores all strings grouped inside the hash map. |

> **Interview Pattern:** Cyclic Shift Canonicalization (`(s[i] - s[0] + 26) % 26`). Anchoring every element relative to `s[0]` modulo the alphabet size produces a collision-free canonical key in $O(K)$ time.
