---
title: Hand of Straights
order: 127
subsection: "Greedy"
difficulty: Medium
leetcode: https://leetcode.com/problems/hand-of-straights/
tags: [dsa, cpp, faang-160, greedy, hash-map, sorting]
---

# LeetCode 846 — Hand of Straights

**LeetCode:** [Hand of Straights](https://leetcode.com/problems/hand-of-straights/)

## Problem

Alice has some number of cards and she wants to rearrange the cards into groups so that each group is of size `groupSize`, and consists of `groupSize` **consecutive** cards. Given an integer array `hand` where `hand[i]` is the value written on the $i$-th card and an integer `groupSize`, return `true` if she can rearrange the cards, or `false` otherwise.

**Example:**
```text
Input:  hand = {1, 2, 3, 6, 2, 3, 4, 7, 8}, groupSize = 3
Output: true
Explanation: Alice's hand can be rearranged as {1, 2, 3}, {2, 3, 4}, {6, 7, 8}.
```

---

## Optimal Approach: Sorted-Minimum Greedy Group Formation + Frequency Map

### 1. Core Intuition

The **smallest remaining card** `x` in the hand *cannot* be the middle or end of any consecutive run—it **must** be the starting element of a run `[x, x + 1, ..., x + groupSize - 1]`:
1. If `hand.size() % groupSize != 0`, return `false` immediately.
2. Count card frequencies in `unordered_map<int, int> freq` and sort `hand` ascending.
3. Scan `card` in sorted `hand`:
   - If `freq[card] == 0`, all copies of `card` were already consumed by earlier runs—skip.
   - Otherwise, greedily consume one copy of every integer in `card .. card + groupSize - 1`; if any required value has `freq[needed] == 0`, return `false`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        if (static_cast<int>(hand.size()) % groupSize != 0) {
            return false;
        }

        unordered_map<int, int> freq;
        freq.reserve(hand.size());
        for (int card : hand) {
            ++freq[card];
        }

        sort(hand.begin(), hand.end());

        for (int card : hand) {
            if (freq[card] == 0) continue;

            for (int offset = 0; offset < groupSize; ++offset) {
                int needed = card + offset;
                auto it = freq.find(needed);
                if (it == freq.end() || it->second == 0) {
                    return false;
                }
                --it->second;
            }
        }

        return true;
    }
};
```

### 3. Detailed Dry Run

**Input:** `hand = {1, 2, 3, 6, 2, 3, 4, 7, 8}`, `groupSize = 3`

- Sorted `hand = {1, 2, 2, 3, 3, 4, 6, 7, 8}`, `freq = {1:1, 2:2, 3:2, 4:1, 6:1, 7:1, 8:1}`.
- `card = 1`: consumes `{1, 2, 3}` $\rightarrow$ `freq = {1:0, 2:1, 3:1, 4:1, 6:1, 7:1, 8:1}`.
- `card = 2`: consumes `{2, 3, 4}` $\rightarrow$ `freq = {..., 2:0, 3:0, 4:0, 6:1, 7:1, 8:1}`.
- `card = 2, 3, 3, 4`: `freq == 0`, skipped.
- `card = 6`: consumes `{6, 7, 8}` $\rightarrow$ all frequencies `0`.
- Returns `true`.

**Final Output:** `true`

### 4. Why This Works

Because `hand` is sorted, the first unconsumed card encountered is guaranteed to be the global minimum of all remaining cards, forcing its exact consecutive group uniquely with zero branching.

### 5. Important Edge Cases & Follow-Ups

- **`groupSize == 1`:** `hand.size() % 1 == 0`, every card forms a singleton group, returning `true`.
- **Follow-up — $O(n)$ Linear-Time Root-Chasing Optimization:** Using `unordered_map<int, int>`, walk down `start = card` while `freq[start - 1] > 0` to locate the true chain start in amortized $O(1)$ per card without sorting (LC 1296 Divide Array in Sets of K Consecutive Numbers).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log n)$ | Sorting `hand` takes $O(n \log n)$; inner loop decrements each of the $n$ cards once ($O(n)$ total). |
| **Space** | $O(n)$ | Hash map stores frequencies for up to $n$ cards. |

> **Interview Pattern:** Minimum-Element Forced Run Greedy (`sort` + `freq` decrement across `[x, x + K - 1]`). Also solves LC 1296 (Divide Array in Sets of K Consecutive Numbers) verbatim.
