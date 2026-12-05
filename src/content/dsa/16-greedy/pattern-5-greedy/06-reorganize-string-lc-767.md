---
title: Reorganize String – LeetCode 767 (Medium)
order: 7
subsection: DSA
---

# Reorganize String – LeetCode 767 (Medium)

* **LeetCode Link:** [LeetCode 767 – Reorganize String](https://leetcode.com/problems/reorganize-string/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Parity-Slot Placement / Frequency Max-Heap
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Bloomberg, Uber

---

## 1. Problem Statement
Given a string `s`, **rearrange the characters of `s` so that any two adjacent characters are not the same**.

Return **any possible rearrangement of `s`** or return **`""` if not possible**.

### Examples
* **Example 1:** `s = "aab"` $\rightarrow$ Output: `"aba"`.
* **Example 2:** `s = "aaab"` $\rightarrow$ Output: `""`.

---

## 2. Key Intuition: Place Most Frequent Character First into Alternating Slots (`0, 2, 4, ...` then `1, 3, 5, ...`)

A valid rearrangement exists **if and only if** no character appears more than `(n + 1) / 2` times:
1. Count `freq[26]` and find `maxIdx` (character with maximum frequency). If `freq[maxIdx] > (n + 1) / 2`, return `""`.
2. Allocate `string ans(n, ' ')` and place `maxChar` at **even indices** `idx = 0, 2, 4, ...` (`idx += 2`), decrementing its count.
3. Place all remaining characters (`0 .. 25`) across remaining slots (`idx += 2`, wrapping to `idx = 1` once `idx >= n`), so no two identical characters ever become adjacent.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `s = "aab"` (`n = 3`, `maxAllowed = 2`):
* `'a'` has count `2 <= 2`: place `'a'` at `idx = 0` (`ans = "a  "`), then `idx = 2` (`ans = "a a"`).
* Place `'b'` at next slot `idx = 1` (`ans = "aba"`).
* Return **`"aba"`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string reorganizeString(string s) {
        int n = static_cast<int>(s.size());
        vector<int> freq(26, 0);
        int maxIdx = 0;

        for (char ch : s) {
            int idx = ch - 'a';
            ++freq[idx];
            if (freq[idx] > freq[maxIdx]) {
                maxIdx = idx;
            }
        }

        if (freq[maxIdx] > (n + 1) / 2) {
            return "";
        }

        string ans(n, ' ');
        int writePos = 0;

        // Place the highest-frequency character at even indices first
        while (freq[maxIdx] > 0) {
            ans[writePos] = static_cast<char>('a' + maxIdx);
            writePos += 2;
            --freq[maxIdx];
        }

        // Fill remaining characters across remaining slots
        for (int c = 0; c < 26; ++c) {
            while (freq[c] > 0) {
                if (writePos >= n) {
                    writePos = 1;
                }
                ans[writePos] = static_cast<char>('a' + c);
                writePos += 2;
                --freq[c];
            }
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — frequency pass plus placing N characters across a fixed 26-letter alphabet.

**Space Complexity:** $O(1)$ auxiliary space (freq has size 26, excluding output ans).

## 6. Common Mistakes to Avoid

Checking freq[maxIdx] > n / 2 instead of freq[maxIdx] > (n + 1) / 2: For odd length n = 5, 3 copies of 'a' fit at indices 0, 2, 4 (a _ a _ a), so (5 + 1) / 2 = 3 is valid (3 > 3 is false).

## 7. Interview Follow-Ups & Q&A

**Q:** Why does placing maxChar at even indices 0, 2, 4, ... guarantee no adjacent duplicates when freq[maxIdx] <= (n + 1) / 2?

**A:** Even indices up to n - 1 have count (n + 1) / 2, so every copy of maxChar sits at least 2 indices apart (idx and idx + 2), and once writePos wraps to 1 for odd indices, maxChar has already finished its copies so no two copies of maxChar ever touch.
---
