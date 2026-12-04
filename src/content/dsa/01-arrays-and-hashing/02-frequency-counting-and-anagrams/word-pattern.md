---
title: Word Pattern
order: 24
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/word-pattern/
tags: [dsa, cpp, hashing, bijection, string]
---

# LeetCode 290 — Word Pattern

**LeetCode:** [Word Pattern](https://leetcode.com/problems/word-pattern/)

## Problem

Given a `pattern` of lowercase letters and a space-separated string `s`, return `true` if `s` follows the exact same **bijective** pattern—where each letter in `pattern` maps to one unique word in `s`, and each word maps to one unique letter.

**Example:**
```text
Input:  pattern = "abba", s = "dog cat cat dog"
Output: true
Explanation: 'a' <-> "dog" and 'b' <-> "cat" form a valid bijection.
```

---

## Optimal Approach: Token Stream + Dual Bijection Maps (`char -> word` & `word -> char`)

### 1. Core Intuition

Split `s` into whitespace-delimited tokens using `std::istringstream`. If `words.size() != pattern.size()`, return `false` immediately.

Then enforce a two-way bijection across `i = 0 .. pattern.size() - 1`:
- `charToWord[26]`: maps pattern letter `c - 'a'` to its assigned word.
- `wordToChar`: `unordered_map<string, char>` mapping each word back to its pattern letter.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    bool wordPattern(string pattern, string s) {
        istringstream iss(s);
        vector<string> words;
        string token;
        while (iss >> token) {
            words.push_back(token);
        }

        if (words.size() != pattern.size()) return false;

        array<string, 26> charToWord;
        unordered_map<string, char> wordToChar;

        for (size_t i = 0; i < pattern.size(); ++i) {
            char c = pattern[i];
            int idx = c - 'a';
            const string& w = words[i];

            if (!charToWord[idx].empty() && charToWord[idx] != w) {
                return false;
            }
            auto it = wordToChar.find(w);
            if (it != wordToChar.end() && it->second != c) {
                return false;
            }

            charToWord[idx] = w;
            wordToChar[w] = c;
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `pattern = "abba"`, `s = "dog dog dog dog"`

- **`i = 0` (`'a'` vs `"dog"`):** bind `'a' <-> "dog"`.
- **`i = 1` (`'b'` vs `"dog"`):** `charToWord['b']` is empty, **but** `wordToChar["dog"]` is `'a' != 'b'` $\rightarrow$ return `false`.

### 4. Why This Works

Checking both `charToWord` and `wordToChar` catches both `"a -> dog, a -> cat"` (non-deterministic) and `"a -> dog, b -> dog"` (non-injective) violations.

### 5. Important Edge Cases

- **Mismatched token count:** `pattern = "aaa", s = "aa aa aa aa"` $\rightarrow$ `words.size() (4) != pattern.size() (3)` exits immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N + M)$ | Where $N = |s|$ for tokenization and $M = |\text{pattern}|$ for bijection checks. |
| **Space** | $O(N)$ | Stores parsed tokens and reverse `wordToChar` map. |

> **Interview Pattern:** Cross-Type Bijection (`char <-> string`). Identical to **Isomorphic Strings**, replacing one character array with `unordered_map<string, char>`.
