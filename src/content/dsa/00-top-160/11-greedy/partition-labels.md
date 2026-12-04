---
title: Partition Labels
order: 129
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/partition-labels/
tags: [dsa, cpp, faang-160, greedy, two-pointers, string]
---

# LeetCode 763 — Partition Labels

**LeetCode:** [Partition Labels](https://leetcode.com/problems/partition-labels/)

## Problem

You are given a string `s`. We want to partition the string into **as many parts as possible** so that each letter appears in **at most one part**. Return a list of integers representing the size of these parts.

**Example:**
```text
Input:  s = "ababcbacadefegdehijhklij"
Output: {9, 7, 8}
Explanation: Partition is "ababcbaca" (9), "defegde" (7), "hijhklij" (8); every character's first and last occurrence stay inside one part.
```

---

## Optimal Approach: Last-Occurrence Boundary Expansion Two-Pointer Greedy ($O(1)$ Space)

### 1. Core Intuition

If a partition includes index `i`, it **must** extend at least through `lastIdx[s[i]]` (the final occurrence of character `s[i]` in `s`), and must also absorb the last occurrences of every intermediate character encountered along the way:
1. Precompute `array<int, 26> lastIdx` storing the rightmost index of each lowercase letter `'a'..'z'`.
2. Maintain `start = 0` (start of current partition) and `end = 0` (farthest mandatory right boundary seen so far).
3. Scan `i` from `0` to `n - 1`:
   - Expand `end = max(end, lastIdx[s[i] - 'a'])`.
   - When `i == end`, every character in `s[start .. end]` has its final occurrence inside `[start, end]`—cut the partition immediately (`partitions.push_back(end - start + 1)`) and advance `start = i + 1`.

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
        array<int, 26> lastIdx{};

        for (int i = 0; i < n; ++i) {
            lastIdx[s[i] - 'a'] = i;
        }

        vector<int> partitions;
        int start = 0;
        int end = 0;

        for (int i = 0; i < n; ++i) {
            end = max(end, lastIdx[s[i] - 'a']);
            if (i == end) {
                partitions.push_back(end - start + 1);
                start = i + 1;
            }
        }

        return partitions;
    }
};
```

### 3. Detailed Dry Run

**Input:** `s = "ababcbacadefegdehijhklij"`

- `lastIdx`: `'a':8, 'b':5, 'c':7, 'd':14, 'e':15, 'f':11, 'g':13, 'h':19, 'i':22, 'j':23, 'k':20, 'l':21`.
- `i = 0 ('a')`: `end = 8`. Indices `1..8` (`'b','c'`) all have `lastIdx <= 8`.
- `i = 8`: `i == end (8)` $\rightarrow$ pushes `8 - 0 + 1 = 9`, `start = 9`.
- `i = 9 ('d')`: `end = 14`; at `i = 10 ('e')`, `end = max(14, 15) = 15`.
- `i = 15`: `i == end (15)` $\rightarrow$ pushes `15 - 9 + 1 = 7`, `start = 16`.
- `i = 16 ('h')`: `end = 19`; expands via `'i' (22)` and `'j' (23)` to `end = 23`.
- `i = 23`: `i == end (23)` $\rightarrow$ pushes `23 - 16 + 1 = 8`.

**Final Output:** `{9, 7, 8}`

### 4. Why This Works

Cutting at the earliest index `i == end` maximizes the number of partitions while guaranteeing zero character overlap between `s[start .. end]` and `s[end + 1 .. n - 1]`.

### 5. Important Edge Cases & Follow-Ups

- **All unique characters (`s = "abcd"`):** `end == i` at every index, returning `{1, 1, 1, 1}`.
- **First and last characters match (`s = "abca"`):** `end` immediately jumps to `n - 1`, returning `{4}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear passes over `s` (one to build `lastIdx`, one to slice partitions). |
| **Space** | $O(1)$ | Fixed 26-element stack array `array<int, 26>` (excluding output vector). |

> **Interview Pattern:** Last-Occurrence Interval Closure (`end = max(end, lastIdx[c]); if (i == end) cut;`). Equivalent to merging each character's `[firstIdx, lastIdx]` interval in $O(n)$ without sorting.
