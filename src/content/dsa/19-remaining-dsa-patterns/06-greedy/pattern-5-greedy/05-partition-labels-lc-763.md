---
title: Partition Labels – LeetCode 763 (Medium)
order: 6
subsection: DSA
---

# Partition Labels – LeetCode 763 (Medium)

* **LeetCode Link:** [LeetCode 763 – Partition Labels](https://leetcode.com/problems/partition-labels/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Last-Occurrence Window Partitioning
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, Adobe

---

## 1. Problem Statement
You are given a string `s`. We want to **partition `s` into as many parts as possible** so that **each letter appears in at most one part**.

Note that the partition is done so that after concatenating all the parts in order, the resultant string should be `s`.

Return a list of integers representing the **size of these parts**.

### Examples
* **Example 1:** `s = "ababcbacadefegdehijhklij"` $\rightarrow$ Parts `"ababcbaca"` (len `9`), `"defegde"` (len `7`), `"hijhklij"` (len `8`) $\rightarrow$ Output: **`[9, 7, 8]`**.
* **Example 2:** `s = "eccbbbbdec"` $\rightarrow$ Output: **`[10]`**.

---

## 2. Key Intuition: Stretch Partition End to `lastPos[s[i]]`, Cut When `i == end`

If character `c` appears inside a current partition starting at `start`, that partition **must** extend at least to the **last index** where `c` occurs in `s` (`lastPos[c]`):
1. Precompute `lastPos[ch - 'a'] = i` for every index `i = 0 .. n - 1`.
2. Maintain `start = 0` and `end = 0`.
3. Scan `i` from `0` to `n - 1`:
   * Update `end = max(end, lastPos[s[i] - 'a'])`.
   * When `i == end`, every character seen in `[start .. i]` has **no occurrences after `i`**, so we can **safely close a partition** of length `i - start + 1`, push it to `ans`, and set `start = i + 1`!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `s = "ababcbacadefegdehijhklij"`:
* `'a'` last at `8`, `'b'` last at `5`, `'c'` last at `7`:
  * `i = 0` (`'a'`): `end` becomes `8`.
  * `i = 1..7`: `end` stays `8`.
  * `i = 8` (`'a'`): `i == end (8)` $\to$ push `8 - 0 + 1 = 9`, `start = 9`.
* Next segment `[9 .. 15]` (`"defegde"`): `'d'` last at `14`, `'e'` last at `15`, `'f'` last at `11`, `'g'` last at `13` $\to$ at `i = 15`, `i == end (15)` $\to$ push `15 - 9 + 1 = 7`, `start = 16`.
* Final segment `[16 .. 23]` (`"hijhklij"`): closes at `i = 23` $\to$ push `23 - 16 + 1 = 8`.
* Output: **`[9, 7, 8]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<int> partitionLabels(string s) {
        int n = static_cast<int>(s.size());
        vector<int> lastPos(26, 0);

        for (int i = 0; i < n; ++i) {
            lastPos[s[i] - 'a'] = i;
        }

        vector<int> sizes;
        int start = 0;
        int end = 0;

        for (int i = 0; i < n; ++i) {
            end = max(end, lastPos[s[i] - 'a']);
            if (i == end) {
                sizes.push_back(i - start + 1);
                start = i + 1;
            }
        }

        return sizes;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — one pass to record lastPos and one pass to form partitions.

**Space Complexity:** $O(1)$ auxiliary space (lastPos has fixed size 26).

## 6. Common Mistakes to Avoid

Computing partition size as end - start + 1 instead of i - start + 1: When i == end, both are equal, but i - start + 1 directly reflects the closed index i.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this problem relate to merging intervals?

**A:** Each distinct character c defines an interval [firstOccurrence[c], lastOccurrence[c]]; merging overlapping intervals and taking end - start + 1 of each merged interval produces the exact same partition lengths.
---
