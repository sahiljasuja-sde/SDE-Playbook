---
title: Partition Labels
order: 15
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, greedy, string]
---

# LeetCode 763 — Partition Labels

**LeetCode:** [#763 Partition Labels](https://leetcode.com/problems/partition-labels/) · Medium

## Problem

You are given a string `s`. We want to partition the string into as many parts as possible so that each letter appears in at most one part. Return a list of integers representing the size of these parts.

**Example:**
```text
Input:  s = "ababcbacadefegdehijhklij"
Output: {9, 7, 8}
Explanation:
The partition is "ababcbaca", "defegde", "hijhklij".
Each letter appears in at most one part.
```

---

## Optimal Approach: Last-Occurrence Precomputation + Greedy Two Pointers

### 1. Core Intuition

If a partition starts at index `start` and contains character `c`, it **must** extend at least up to `last[c]` (the final index where `c` appears in `s`).
1. First pass: record `last[c]` for every character in `s`.
2. Second pass: maintain two pointers `start` (beginning of the active partition) and `end` (the farthest `last[s[k]]` required by any character seen in `s[start..i]`).
3. As `i` scans forward, update `end = max(end, last[s[i] - 'a'])`. The moment `i == end`, every character inside `[start, end]` has all of its occurrences contained inside `[start, end]`, so we close the partition of length `end - start + 1` and set `start = i + 1`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> partitionLabels(string s) {
        int n = static_cast<int>(s.size());
        array<int, 26> last{};

        // Step 1: Record the last occurrence index of each character
        for (int i = 0; i < n; ++i) {
            last[s[i] - 'a'] = i;
        }

        // Step 2: Expand partition boundary greedily until i catches up to end
        vector<int> res;
        int start = 0;
        int end = 0;

        for (int i = 0; i < n; ++i) {
            end = max(end, last[s[i] - 'a']);

            if (i == end) {
                res.push_back(end - start + 1);
                start = i + 1;
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "ababcbacadefegdehijhklij"`  
**Precomputed `last` indices:** `a: 8, b: 5, c: 7, d: 14, e: 15, f: 11, g: 13, h: 19, i: 22, j: 23, k: 20, l: 21`

- **Partition 1 (`start = 0`):**
  - `i = 0 ('a')`: `end = max(0, 8) = 8`.
  - `i = 1..7 ('b','a','b','c','b','a','c')`: `last` values are `5, 8, 7`, so `end` stays `8`.
  - `i = 8 ('a')`: `i == end == 8` $\rightarrow$ emit `8 - 0 + 1 = 9`, update `start = 9`.
- **Partition 2 (`start = 9`):**
  - `i = 9 ('d')`: `end = max(8, 14) = 14`.
  - `i = 10 ('e')`: `end = max(14, 15) = 15`.
  - `i = 11..15`: `end` stays `15`; at `i = 15 == end` $\rightarrow$ emit `15 - 9 + 1 = 7`, update `start = 16`.
- **Partition 3 (`start = 16`):**
  - `end` expands to `23` (`'j'`); at `i = 23 == end` $\rightarrow$ emit `23 - 16 + 1 = 8`.

**Final Output:** `{9, 7, 8}`

### 4. Why This Works

Any valid cut after index `i` requires $\max_{k \le i} last[s[k]] \le i$. Since `end` tracks $\max_{start \le k \le i} last[s[k]]$ and previous partitions already satisfied $\max_{k &lt; start} last[s[k]] &lt; start \le i$, `i == end` identifies the **earliest possible** valid cut point—maximizing the total number of partitions.

### 5. Important Edge Cases

- **All distinct characters:** `s = "abcd"` $\rightarrow$ `i == end` at every index, returning `{1, 1, 1, 1}`.
- **First and last characters match:** `s = "abca"` $\rightarrow$ `end` jumps to `3` at `i = 0`, returning `{4}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes over `s` of length `n`. |
| **Space** | $O(1)$ | Fixed 26-element `std::array<int, 26>` regardless of input size. |

&gt; **Interview Pattern:** Two-Pointer Interval Closure. When elements require contiguous closure up to their farthest dependency (`last[x]`), expand `end = max(end, last[s[i]])` and cut the instant `i == end`.
