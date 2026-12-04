---
title: Group Anagrams
order: 2
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/group-anagrams/
tags: [dsa, cpp, faang-160, arrays, hash-map, string]
---

# LeetCode 49 — Group Anagrams

**LeetCode:** [Group Anagrams](https://leetcode.com/problems/group-anagrams/)

## Problem

Given an array of strings `strs`, group the **anagrams** together in any order. Two strings are anagrams if they contain the exact same characters with identical frequencies.

**Example:**
```text
Input:  strs = {"eat", "tea", "tan", "ate", "nat", "bat"}
Output: {{"bat"}, {"nat", "tan"}, {"ate", "eat", "tea"}}
Explanation: Strings sharing the same 26-letter frequency signature belong to the same equivalence class.
```

---

## Optimal Approach: $O(N \cdot K)$ Frequency-Signature Hash Key

### 1. Core Intuition

Sorting each string of length $K$ to form a canonical key takes $O(N \cdot K \log K)$. Since strings consist of lowercase English letters `'a'`–`'z'`, encode each string's 26-character frequency count into a compact delimiter-separated string key (or 26-byte array key) in $O(K)$ time:
1. Count occurrences of `'a'..'z'` in `int freq[26] = {0}`.
2. Serialize `freq` into `string key` (e.g., `#1#0#0...` or raw 26-char count string).
3. Group `groups[key].push_back(std::move(s))`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Solution {
    static string buildSignature(const string& s) {
        array<int, 26> freq{};
        for (char ch : s) {
            ++freq[ch - 'a'];
        }

        string key;
        key.reserve(52);
        for (int count : freq) {
            key.push_back('#');
            key += to_string(count);
        }
        return key;
    }

public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, vector<string>> buckets;
        buckets.reserve(strs.size());

        for (string& s : strs) {
            buckets[buildSignature(s)].push_back(std::move(s));
        }

        vector<vector<string>> res;
        res.reserve(buckets.size());
        for (auto& [key, group] : buckets) {
            res.push_back(std::move(group));
        }
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `strs = {"eat", "tea", "tan", "ate", "nat", "bat"}`

- `"eat"`, `"tea"`, `"ate"` $\rightarrow$ all have `a:1, e:1, t:1` $\rightarrow$ mapped to the same bucket `{"eat", "tea", "ate"}`.
- `"tan"`, `"nat"` $\rightarrow$ both have `a:1, n:1, t:1` $\rightarrow$ mapped to `{"tan", "nat"}`.
- `"bat"` $\rightarrow$ `a:1, b:1, t:1` $\rightarrow$ mapped to `{"bat"}`.

### 4. Why This Works

Using `#` delimiters between counts prevents ambiguity (e.g., `[1, 12]` vs `[11, 2]`), while `std::move` avoids copying string payloads when assembling the final vector.

### 5. Important Edge Cases & Follow-Ups

- **Empty strings (`{"", ""}`):** Both produce identical all-zero signatures and group cleanly into `{{"", ""}}`.
- **Follow-up — Full Unicode input:** Sort the code points (`O(N * K log K)`) or hash a sorted `map<char32_t, int>` frequency table.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot K)$ | Builds a 26-bucket signature in $O(K + 26)$ for each of the $N$ strings. |
| **Space** | $O(N \cdot K)$ | Stores all $N$ strings of average length $K$ in hash buckets. |

> **Interview Pattern:** Canonical Frequency Key Hashing. Replace $O(K \log K)$ string sorting with an $O(K)$ fixed-alphabet frequency signature whenever the character domain is bounded.
