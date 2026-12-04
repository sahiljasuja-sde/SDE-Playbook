---
title: Letter Combinations of a Phone Number
order: 85
subsection: "Backtracking"
difficulty: Medium
leetcode: https://leetcode.com/problems/letter-combinations-of-a-phone-number/
tags: [dsa, cpp, faang-160, backtracking, string, hash-map]
---

# LeetCode 17 — Letter Combinations of a Phone Number

**LeetCode:** [Letter Combinations of a Phone Number](https://leetcode.com/problems/letter-combinations-of-a-phone-number/)

## Problem

Given a string containing digits from `2-9` inclusive, return all possible **letter combinations** that the number could represent on a telephone keypad (`2 -> "abc"`, `3 -> "def"`, ..., `7 -> "pqrs"`, `8 -> "tuv"`, `9 -> "wxyz"`). Return the answer in any order.

**Example:**
```text
Input:  digits = "23"
Output: {"ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"}
Explanation: Each digit position i branches over its 3 or 4 mapped letters in a Cartesian product tree.
```

---

## Optimal Approach: Fixed Keypad Table + Mutable String Buffer Backtracking

### 1. Core Intuition

The problem computes the Cartesian product of character sets mapped to each index `0 .. digits.size() - 1`:
1. **Empty guard:** If `digits.empty()`, return `{}` immediately (returning `{""}` is a classic edge-case bug).
2. Store a compile-time `constexpr array<string_view, 10> kPad` for $O(1)$ zero-allocation digit lookup.
3. Maintain a single mutable `string current` buffer: at depth `idx`, iterate over `char ch : kPad[digits[idx] - '0']`, execute `current.push_back(ch)`, recurse `dfs(idx + 1)`, and `current.pop_back()`.

### 2. Optimal C++ Solution

```cpp
#include <array>
#include <string>
#include <string_view>
#include <vector>
using namespace std;

class Solution {
    static constexpr array<string_view, 10> kPad = {
        "", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"
    };

    void dfs(const string& digits, int idx, string& current, vector<string>& res) {
        if (idx == static_cast<int>(digits.size())) {
            res.push_back(current);
            return;
        }

        string_view letters = kPad[digits[idx] - '0'];
        for (char ch : letters) {
            current.push_back(ch);
            dfs(digits, idx + 1, current, res);
            current.pop_back();
        }
    }

public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) return {};

        vector<string> res;
        string current;
        current.reserve(digits.size());
        dfs(digits, 0, current, res);
        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `digits = "23"`

- `idx = 0` (`'2' -> "abc"`):
  - `'a'`: `current = "a"` $\rightarrow$ `idx = 1` (`'3' -> "def"`) appends `"ad"`, `"ae"`, `"af"`.
  - `'b'`: `current = "b"` $\rightarrow$ `idx = 1` appends `"bd"`, `"be"`, `"bf"`.
  - `'c'`: `current = "c"` $\rightarrow$ `idx = 1` appends `"cd"`, `"ce"`, `"cf"`.

**Final Output:** `{"ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"}`

### 4. Why This Works

Mutating a single pre-reserved `std::string` (`push_back` / `pop_back`) avoids constructing temporary concatenated strings at intermediate tree levels, allocating only once per complete leaf combination.

### 5. Important Edge Cases & Follow-Ups

- **Empty string (`digits = ""`):** Handled by `if (digits.empty()) return {};` so an empty vector is returned rather than a vector containing an empty string.
- **Digits `'7'` and `'9'`:** Both map to **4** letters (`"pqrs"` and `"wxyz"`), setting the worst-case branching factor to 4.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot 4^n)$ | Up to $4^n$ leaf combinations, each copied into `res` in $O(n)$ time ($n = \text{digits.size()}$). |
| **Space** | $O(n)$ auxiliary | Call stack and `current` string buffer grow to length $n$ (excluding output). |

> **Interview Pattern:** Multi-Stage Cartesian Product DFS (`push_back` / `pop_back` on a single mutable buffer). Always guard `digits.empty()` upfront.
