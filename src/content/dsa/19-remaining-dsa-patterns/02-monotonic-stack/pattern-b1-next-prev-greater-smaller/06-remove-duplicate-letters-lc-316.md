---
title: Remove Duplicate Letters – LeetCode 316 (Medium)
order: 7
subsection: DSA
---

# Remove Duplicate Letters – LeetCode 316 (Medium)

* **LeetCode Link:** [LeetCode 316 – Remove Duplicate Letters](https://leetcode.com/problems/remove-duplicate-letters/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Monotonic Stack + Frequency & Visited Guards
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, ByteDance

---

## 1. Problem Statement
Given a string `s`, **remove duplicate letters** so that **every letter appears once and only once**. You must make sure your result is the **smallest in lexicographical order** among all possible results.

*(Note: This problem is identical to LeetCode 1081 – Smallest Subsequence of Distinct Characters.)*

### Examples
* **Example 1:** `s = "bcabc"` $\rightarrow$ Valid unique subsequences include `"bca"`, `"bac"`, `"cab"`; smallest lexicographically is **`"abc"`**.
* **Example 2:** `s = "cbacdcbc"` $\rightarrow$ Smallest lexicographical subsequence with each distinct char once is **`"acdb"`**.

---

## 2. Key Intuition: Pop Larger Top Only When Another Copy Exists Ahead

To make the result **lexicographically smallest** while keeping **every character at least once**:
1. Count `remaining[ch]` (how many occurrences of each character `ch` have not yet been processed).
2. Maintain a monotonically increasing result string `ans` (`ans.back()`) and a boolean array `inAns[26]` indicating whether a character is currently inside `ans`:
   * For each character `ch` in `s`, decrement `--remaining[ch]`.
   * If `inAns[ch]` is already `true`, **skip `ch`**—we already placed `ch` in an optimal spot, and placing it again would violate uniqueness (or make the string larger).
   * Otherwise (`!inAns[ch]`):
     * While `!ans.empty() && ans.back() > ch && remaining[ans.back() - 'a'] > 0`:
       * Popping `ans.back()` is **safe** because at least one more copy of `ans.back()` appears later in `s`!
       * Set `inAns[ans.back() - 'a'] = false;` and `ans.pop_back();`.
     * Push `ch` (`ans.push_back(ch);`) and set `inAns[ch - 'a'] = true;`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `s = "cbacdcbc"`:
* Initial counts: `'c': 4, 'b': 2, 'a': 1, 'd': 1`.
* `'c'` (`rem['c']=3`): `ans = "c"`, `inAns['c'] = true`.
* `'b'` (`rem['b']=1`): `ans.back() ('c') > 'b'` and `rem['c'] = 3 > 0` $\to$ pop `'c'` (`inAns['c']=false`), push `'b'` (`inAns['b']=true`). `ans = "b"`.
* `'a'` (`rem['a']=0`): `ans.back() ('b') > 'a'` and `rem['b'] = 1 > 0` $\to$ pop `'b'` (`inAns['b']=false`), push `'a'` (`inAns['a']=true`). `ans = "a"`.
* `'c'` (`rem['c']=2`): `'c' > 'a'`, push `'c'`. `ans = "ac"`.
* `'d'` (`rem['d']=0`): `'d' > 'c'`, push `'d'`. `ans = "acd"`.
* `'c'` (`rem['c']=1`): `inAns['c']` is already `true` $\to$ skip!
* `'b'` (`rem['b']=0`): `ans.back() ('d') > 'b'`, check `rem['d']` — **`rem['d'] == 0`**, so we **cannot** pop `'d'`! Push `'b'`. `ans = "acdb"`.
* `'c'` (`rem['c']=0`): `inAns['c']` is already `true` $\to$ skip!
* Result: **`"acdb"`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Auxiliary Space)

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string removeDuplicateLetters(string s) {
        vector<int> remaining(26, 0);
        for (char ch : s) {
            ++remaining[ch - 'a'];
        }

        vector<bool> inResult(26, false);
        string result;

        for (char ch : s) {
            int idx = ch - 'a';
            --remaining[idx];

            if (inResult[idx]) {
                continue;
            }

            while (!result.empty() && result.back() > ch && remaining[result.back() - 'a'] > 0) {
                inResult[result.back() - 'a'] = false;
                result.pop_back();
            }

            result.push_back(ch);
            inResult[idx] = true;
        }

        return result;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ where $N = \text{s.size()}$ — each character is pushed and popped from result at most once.

**Space Complexity:** $O(1)$ auxiliary space (remaining and inResult have fixed size 26, and result has at most 26 distinct characters).

## 6. Common Mistakes to Avoid

- **Popping result.back() when remaining[result.back() - 'a'] == 0:** Loses a character that never appears again in s
- **Forgetting if (inResult[idx]) continue;:** Allows duplicate letters into result or breaks order after a character was already kept.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is space complexity $O(1)$ even though result is a string?

**A:** Because s only contains lowercase English letters ('a'..'z'), result can never exceed 26 characters in length

---
