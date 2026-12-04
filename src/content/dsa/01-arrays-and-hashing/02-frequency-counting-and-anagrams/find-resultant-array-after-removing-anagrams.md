---
title: Find Resultant Array After Removing Anagrams
order: 25
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/find-resultant-array-after-removing-anagrams/
tags: [dsa, cpp, hashing, canonical-key, string]
---

# LeetCode 2273 — Find Resultant Array After Removing Anagrams

**LeetCode:** [Find Resultant Array After Removing Anagrams](https://leetcode.com/problems/find-resultant-array-after-removing-anagrams/)

## Problem

You are given a 0-indexed string array `words`. In one operation, select any index `i` (`0 < i < words.size()`) such that `words[i - 1]` and `words[i]` are **anagrams**, and delete `words[i]`. Repeatedly perform this operation until no adjacent anagrams remain, and return the final array.

**Example:**
```text
Input:  words = {"abba", "baba", "bbaa", "cd", "cd"}
Output: {"abba", "cd"}
Explanation: "baba" and "bbaa" collapse into "abba"; the second "cd" collapses into the first "cd".
```

---

## Optimal Approach: Single-Pass Canonical Signature Deduplication

### 1. Core Intuition

Notice that deleting `words[i]` whenever it is an anagram of `words[i - 1]` simply collapses every maximal contiguous run of anagrams into its **first word**!

Track `prevSig` (the sorted canonical key of the most recently kept word):
- For each word `w` in `words`, compute `sig = w` sorted.
- If `sig != prevSig`, push `w` into `res` and update `prevSig = std::move(sig)`.
- Otherwise, `w` is adjacent to an anagram already kept, so skip it.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    vector<string> removeAnagrams(vector<string>& words) {
        vector<string> res;
        string prevSig;

        for (string& w : words) {
            string sig = w;
            sort(sig.begin(), sig.end());

            if (sig != prevSig) {
                res.push_back(std::move(w));
                prevSig = std::move(sig);
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `words = {"abba", "baba", "bbaa", "cd", "cd"}`

- **`"abba"`:** `sig = "aabb" != ""` $\rightarrow$ keep `"abba"`, `prevSig = "aabb"`.
- **`"baba"`:** `sig = "aabb" == "aabb"` $\rightarrow$ skip.
- **`"bbaa"`:** `sig = "aabb" == "aabb"` $\rightarrow$ skip.
- **`"cd"`:** `sig = "cd" != "aabb"` $\rightarrow$ keep `"cd"`, `prevSig = "cd"`.
- **`"cd"`:** `sig = "cd" == "cd"` $\rightarrow$ skip.

**Final Output:** `{"abba", "cd"}`

### 4. Why This Works

Because anagram equivalence is transitive, the order in which adjacent anagrams are deleted does not affect the surviving element—the leftmost word of every contiguous anagram block always survives.

### 5. Important Edge Cases

- **Non-adjacent anagrams (`{"ab", "cd", "ba"}`):** `"ba"` is separated from `"ab"` by `"cd"`, so `prevSig` changes to `"cd"` and `"ba"` is preserved (`{"ab", "cd", "ba"}`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot K \log K)$ | Sorts a copy of each of the $N$ words of length $K \le 10$ ($O(N \cdot K)$ with 26-count array). |
| **Space** | $O(K)$ | Auxiliary space for `prevSig` and `sig` excluding output `res`. |

> **Interview Pattern:** Adjacent Canonical Run Collapsing. Whenever adjacent items sharing an equivalence relation merge into the leftmost representative, track only `prevSignature` in a single pass.
