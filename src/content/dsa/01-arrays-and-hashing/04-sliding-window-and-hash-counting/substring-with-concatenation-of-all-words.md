---
title: Substring with Concatenation of All Words
order: 39
subsection: Sliding Window and Hash Counting
difficulty: Hard
leetcode: https://leetcode.com/problems/substring-with-concatenation-of-all-words/
tags: [dsa, cpp, hashing, sliding-window, hash-map]
---

# LeetCode 30 — Substring with Concatenation of All Words

**LeetCode:** [Substring with Concatenation of All Words](https://leetcode.com/problems/substring-with-concatenation-of-all-words/)

## Problem

You are given a string `s` and an array of strings `words`, where **all strings in `words` have the exact same length `wLen`**. Return all 0-based starting indices of substrings in `s` that are a concatenation of every word in `words` **in any permutation** without intervening characters.

**Example:**
```text
Input:  s = "barfoothefoobarman", words = {"foo", "bar"}
Output: {0, 9}
Explanation: Substrings starting at 0 ("barfoo") and 9 ("foobar") concatenate all words.
```

---

## Optimal Approach: Word-Granularity Sliding Window Across `wLen` Modulo Offsets

### 1. Core Intuition

Because every word has fixed length `wLen`, any valid concatenation aligns to one of `wLen` possible starting remainder classes `offset in [0, wLen - 1]`.

For each `offset`:
1. Slide `[left, right]` in jumps of `wLen`, extracting `word = s.substr(right, wLen)`.
2. If `word` is not in `targetFreq`, clear `windowFreq`, reset `matched = 0`, and jump `left = right + wLen`.
3. Otherwise, increment `++windowFreq[word]` and `++matched`. If `windowFreq[word] > targetFreq[word]`, shrink `left` by `wLen` chunks until the excess copy is evicted.
4. Whenever `matched == numWords`, record `left` as a valid starting index!

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findSubstring(string s, vector<string>& words) {
        if (s.empty() || words.empty()) return {};

        int n = static_cast<int>(s.size());
        int numWords = static_cast<int>(words.size());
        int wLen = static_cast<int>(words[0].size());
        int totalLen = numWords * wLen;
        if (n < totalLen) return {};

        unordered_map<string, int> targetFreq;
        for (const string& w : words) {
            ++targetFreq[w];
        }

        vector<int> result;

        // Partition indices into wLen residue classes
        for (int offset = 0; offset < wLen; ++offset) {
            unordered_map<string, int> windowFreq;
            int left = offset;
            int matched = 0;

            for (int right = offset; right + wLen <= n; right += wLen) {
                string word = s.substr(right, wLen);

                auto it = targetFreq.find(word);
                if (it == targetFreq.end()) {
                    windowFreq.clear();
                    matched = 0;
                    left = right + wLen;
                    continue;
                }

                ++windowFreq[word];
                ++matched;

                // Shrink from left if this word exceeds its allowed frequency
                while (windowFreq[word] > it->second) {
                    string leftWord = s.substr(left, wLen);
                    --windowFreq[leftWord];
                    --matched;
                    left += wLen;
                }

                if (matched == numWords) {
                    result.push_back(left);
                }
            }
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "barfoothefoobarman"`, `words = {"foo", "bar"}` (`wLen = 3, numWords = 2`)  
**`targetFreq`:** `{"foo": 1, "bar": 1}`

- **`offset = 0`:**
  - `right = 0 ("bar")`: `matched = 1`, `left = 0`.
  - `right = 3 ("foo")`: `matched = 2 == numWords` $\rightarrow$ push `0`.
  - `right = 6 ("the")`: not in `targetFreq` $\rightarrow$ reset `windowFreq`, `matched = 0`, `left = 9`.
  - `right = 9 ("foo")`: `matched = 1`, `left = 9`.
  - `right = 12 ("bar")`: `matched = 2 == numWords` $\rightarrow$ push `9`.
  - `right = 15 ("man")`: reset.
- **`offset = 1` and `offset = 2`:** No matches.

**Final Output:** `{0, 9}`

### 4. Why This Works

Stepping by `wLen` across all `wLen` offsets examines every word-aligned chunk in `s` at most twice (once added at `right`, once removed at `left`), eliminating redundant re-hashing of overlapping windows.

### 5. Important Edge Cases

- **Duplicate words in `words` (`words = {"word", "good", "best", "word"}`):** `while (windowFreq[word] > it->second)` accurately handles multiplicities $> 1$.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot wLen)$ | `wLen` offsets, each performing $O(N / wLen)$ word extractions/hashes of length `wLen`. |
| **Space** | $O(M \cdot wLen)$ | Hash maps store up to $M = \text{words.size()}$ strings of length `wLen`. |

> **Interview Pattern:** Fixed-Stride Residue Sliding Window. When matching concatenations of fixed-length blocks `L`, run `L` independent sliding windows at `offset = 0 .. L - 1` with step size `L`.
