---
title: Word Break
order: 1045
difficulty: Medium
leetcode: https://leetcode.com/problems/word-break/
tags: [dsa, cpp, dp-roadmap, dynamic-programming, unbounded-knapsack, string, hash-set]
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# LeetCode 139 — Word Break

**LeetCode:** [Word Break](https://leetcode.com/problems/word-break/)

## Problem

Given a string `s` and a dictionary of strings `wordDict`, return `true` if `s` can be segmented into a space-separated sequence of one or more dictionary words. **Note:** The same word in the dictionary may be reused multiple times in the segmentation.

**Example:**
```text
Input:  s = "leetcode", wordDict = {"leet", "code"}
Output: true
Explanation: "leetcode" segments into "leet" + "code", both present in wordDict.
```

---

## Optimal Approach: Bounded-Length Prefix Segmentation DP ($O(N)$ Space)

### 1. Core Intuition

View string segmentation as **Unbounded Knapsack over string prefixes**: `dp[i]` is `true` if prefix `s[0 .. i - 1]` can be partitioned into valid dictionary words (`dp[0] = true`). To evaluate `dp[i]`, check all split indices `j < i` within `maxWordLen` characters of `i`:
$$\text{dp}[i] = \bigvee_{\max(0,\; i - L_{\max}) \le j < i} \Big(\text{dp}[j] \;\land\; \text{dict.contains}(s[j \dots i - 1])\Big)$$
Bounding lookback by `maxWordLen` (the longest word in `wordDict`, typically $\le 20$) keeps each position's substring check constant-bounded!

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
        unordered_set<string> dict(wordDict.begin(), wordDict.end());
        int maxWordLen = 0;
        for (const string& word : wordDict) {
            maxWordLen = max(maxWordLen, static_cast<int>(word.size()));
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

- Init: `dp[0] = true`.
- `i = 1..4`: `false`.
- `i = 5`: `j = 0` (`dp[0] == true`, `"apple"` in `dict`) $\rightarrow$ `dp[5] = true`.
- `i = 6..7`: `false`.
- `i = 8`: `j = 5` (`dp[5] == true`, `"pen"` in `dict`) $\rightarrow$ `dp[8] = true`.
- `i = 9..12`: `false`.
- `i = 13`: `j = 8` (`dp[8] == true`, `"apple"` in `dict`) $\rightarrow$ `dp[13] = true`.

**Final Output:** `true`

### 4. Why This Works

Checking `dp[j]` *before* calling `s.substr(j, i - j)` short-circuits unreachable split points in $O(1)$ time, while `maxWordLen` skips substrings longer than any dictionary word.

### 5. Important Edge Cases & Follow-Ups

- **Overlapping prefix traps (`s = "aaaaaaa", wordDict = {"aaaa", "aaa"}`):** `dp[3] = true`, `dp[4] = true`, and `dp[7]` finds `j = 3` (`dp[3] && "aaaa"`), returning `true` where greedy shortest-match would fail.
- **Follow-up — Word Break II (LC 140, return all sentences):** Pair `dp` reachability pruning with DFS backtracking from index `0` to `n`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot L^2 + W)$ | For each of $N$ prefixes, checks up to $L = \text{maxWordLen}$ split points with $O(L)$ substring hashing, after $O(W)$ dictionary setup. |
| **Space** | $O(N + W)$ | Boolean prefix table of size `N + 1` plus hash set of total dictionary character length $W$. |

> **Interview Pattern:** Dictionary-Bounded Prefix Segmentation (`if (dp[j] && dict.count(s.substr(j, i - j))) dp[i] = true;`). Always bound `j >= i - maxWordLen` to avoid quadratic substring slicing on long inputs.
