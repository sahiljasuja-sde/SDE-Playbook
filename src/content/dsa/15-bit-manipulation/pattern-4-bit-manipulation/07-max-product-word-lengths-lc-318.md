---
title: Maximum Product of Word Lengths – LeetCode 318 (Medium)
order: 8
subsection: DSA
---

# Maximum Product of Word Lengths – LeetCode 318 (Medium)

* **LeetCode Link:** [LeetCode 318 – Maximum Product of Word Lengths](https://leetcode.com/problems/maximum-product-of-word-lengths/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | 26-Bit Character Set Masks
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Problem Statement
Given a string array `words` (containing lowercase English letters `'a'..'z'`), **return the maximum value of `words[i].length * words[j].length`** where the two words **do not share common letters**.

If no such two words exist, **return `0`**.

### Examples
* **Example 1:** `words = ["abcw","baz","foo","bar","xtfn","abcdef"]`
  * `"abcw"` and `"xtfn"` share no letters: `4 * 4 = 16` $\rightarrow$ Output: **`16`**.
* **Example 2:** `words = ["a","ab","abc","d","cd","bcd","abcd"]`
  * `"ab"` and `"cd"` share no letters: `2 * 2 = 4` $\rightarrow$ Output: **`4`**.
* **Example 3:** `words = ["a","aa","aaa","aaaa"]` $\rightarrow$ No disjoint pair $\rightarrow$ Output: **`0`**.

---

## 2. Key Intuition: Compress Each Word's Character Set into a `uint32_t` Bitmask

Checking whether two words of length up to $L$ share any letter naively costs $O(L^2)$ or $O(26)$. Instead, represent the set of distinct letters in `words[i]` as a single `uint32_t` bitmask where bit `c - 'a'` (`0 .. 25`) is set if letter `c` appears in `words[i]`:
* Two words `words[i]` and `words[j]` share **no common letters** **if and only if**:
  $$( \text{mask}[i] \mathbin{\&} \text{mask}[j] ) == 0$$
* For every pair `(i, j)` with `0 <= i < j < n`:
  * If `(masks[i] & masks[j]) == 0`, update `best = max(best, lengths[i] * lengths[j])` in **$O(1)$**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `"abcw"` and `"xtfn"`:
* `mask("abcw")` sets bits for `'a', 'b', 'c', 'w'`.
* `mask("xtfn")` sets bits for `'x', 't', 'f', 'n'`.
* `mask("abcw") & mask("xtfn") == 0` (disjoint!) $\to$ product `4 * 4 = 16`.
* Meanwhile `"abcw"` and `"abcdef"` both have bits `'a', 'b', 'c'` set, so `mask & mask != 0` (not disjoint).

---

## 4. C++ Solution ($O(N \cdot L + N^2)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <string>
#include <algorithm>
#include <cstdint>
using namespace std;

class Solution {
public:
    int maxProduct(vector<string>& words) {
        int n = static_cast<int>(words.size());
        vector<uint32_t> masks(n, 0);
        vector<int> lengths(n, 0);

        for (int i = 0; i < n; ++i) {
            uint32_t mask = 0;
            for (char ch : words[i]) {
                mask |= (1U << (ch - 'a'));
            }
            masks[i] = mask;
            lengths[i] = static_cast<int>(words[i].size());
        }

        int best = 0;
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                if ((masks[i] & masks[j]) == 0U) {
                    best = max(best, lengths[i] * lengths[j]);
                }
            }
        }

        return best;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \cdot L + N^2)$ where $N = \text{words.size()}$ and $L$ is average word length — building masks takes $O(N \cdot L)$ and checking all pairs takes $O(N^2)$ bit operations.

**Space Complexity:** $O(N)$ for masks and lengths.

## 6. Common Mistakes to Avoid

Writing (masks[i] & masks[j]) == 0 without parentheses around masks[i] & masks[j]: In C++, == has higher precedence than &! Always write ((masks[i] & masks[j]) == 0U).

## 7. Interview Follow-Ups & Q&A

**Q:** How can you prune the inner j loop slightly when many words share the same bitmask?

**A:** Deduplicate identical masks first, keeping only the maximum length for each distinct bitmask, and sort the unique {mask, maxLen} pairs in descending order of maxLen so you can break early whenever unique[i].maxLen * unique[j].maxLen <= best.
---
