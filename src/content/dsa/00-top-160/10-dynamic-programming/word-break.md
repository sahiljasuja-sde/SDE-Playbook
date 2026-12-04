---
title: Word Break
order: 112
subsection: "Dynamic Programming"
difficulty: Medium
leetcode: https://leetcode.com/problems/word-break/
tags: [dsa, cpp, faang-160, dynamic-programming, hash-set, string, trie]
---

# LeetCode 139 — Word Break

**LeetCode:** [Word Break](https://leetcode.com/problems/word-break/)

## Problem

Given a string `s` and a dictionary of strings `wordDict`, return `true` if `s` can be segmented into a space-separated sequence of one or more dictionary words. The same word in the dictionary may be reused multiple times.

**Example:**
```text
Input:  s = "leetcode", wordDict = {"leet", "code"}
Output: true
Explanation: Prefix "leet" is segmentable (dp[4] = true) and suffix "code" is in wordDict, so dp[8] = true.
```

---

## Optimal Approach: Length-Bounded Prefix Segmentation DP

### 1. Core Intuition

Let `dp[i]` be `true` if the prefix `s[0 .. i - 1]` of length `i` can be segmented into valid dictionary words:
1. Insert `wordDict` into an `unordered_set<string> dict` and record `maxWordLen` (the longest word length in `wordDict`).
2. Seed `dp[0] = true` (empty prefix).
3. For each end boundary `i` from `1` to `n`:
   - Check split points `j` backward from `i - 1` down to `max(0, i - maxWordLen)`:
     - If `dp[j]` is `true` and `dict.count(s.substr(j, i - j))`, set `dp[i] = true` and `break` immediately!
4. Return `dp[n]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    bool wordBreak(string s, vector<string>& wordDict) {
        unordered_set<string> dict;
        dict.reserve(wordDict.size());
        int maxWordLen = 0;

        for (const string& w : wordDict) {
            maxWordLen = max(maxWordLen, static_cast<int>(w.size()));
            dict.insert(w);
        }

        int n = static_cast<int>(s.size());
        vector<bool> dp(n + 1, false);
        dp[0] = true;

        for (int i = 1; i <= n; ++i) {
            int minJ = max(0, i - maxWordLen);
            for (int j = i - 1; j >= minJ; --j) {
                if (dp[j] && dict.count(s.substr(j, i - j))) {
                    dp[i] = true;
                    break;
                }
            }
        }

        return dp[n];
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "applepenapple"`, `wordDict = {"apple", "pen"}` (`maxWordLen = 5`)

- `dp[0] = true`.
- `i = 5`: `j = 0`, `dp[0]` true & `"apple"` in `dict` $\rightarrow$ `dp[5] = true`.
- `i = 8`: `j = 5`, `dp[5]` true & `"pen"` in `dict` $\rightarrow$ `dp[8] = true`.
- `i = 13`: `j = 8`, `dp[8]` true & `"apple"` in `dict` $\rightarrow$ `dp[13] = true`.
- Returns `true`.

**Final Output:** `true`

### 4. Why This Works

Capping the inner lookback window at `maxWordLen` (typically $\le 20$) reduces the inner loop from $O(n)$ to $O(L_{\max})$, making total runtime linear in $n$ when dictionary words have bounded length.

### 5. Important Edge Cases & Follow-Ups

- **Overlapping prefix traps (`s = "catsandog", wordDict = {"cats", "dog", "sand", "and", "cat"}`):** Both `"cat"` (`dp[3]`) and `"cats"` (`dp[4]`) are preserved in `dp`, avoiding greedy early commitment.
- **Follow-up — Return all valid segmented sentences (Word Break II, LC 140):** Use top-down memoized DFS `unordered_map<int, vector<string>> memo` after verifying `wordBreak(s, wordDict)` is `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \cdot L_{\max}^2 + W)$ | $n$ positions test at most $L_{\max}$ substrings of length $\le L_{\max}$ ($W$ = total dictionary chars). |
| **Space** | $O(n + W)$ | Boolean `dp` array of size `n + 1` plus dictionary hash set. |

> **Interview Pattern:** Prefix-Split Segmentation DP bounded by `maxWordLen`. Always bound the inner lookback by `maxWordLen` and `break` on the first match.
