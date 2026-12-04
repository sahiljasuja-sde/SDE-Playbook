---
title: Couples Holding Hands
order: 50
subsection: Mixed Hashing Applications
difficulty: Hard
leetcode: https://leetcode.com/problems/couples-holding-hands/
tags: [dsa, cpp, hashing, greedy, array]
---

# LeetCode 765 — Couples Holding Hands

**LeetCode:** [Couples Holding Hands](https://leetcode.com/problems/couples-holding-hands/)

## Problem

There are `n` couples sitting in `2n` seats arranged in a row. Couples are numbered `(0, 1), (2, 3), ..., (2n - 2, 2n - 1)`. Given `row` representing the initial seating order, return the **minimum number of swaps** so that every couple is sitting side by side in adjacent pairs `(0, 1), (2, 3), ...`.

**Example:**
```text
Input:  row = {0, 2, 1, 3}
Output: 1
Explanation: Swap person 2 (seat 1) and person 1 (seat 2) -> {0, 1, 2, 3}.
```

---

## Optimal Approach: Position Lookup Table (`pos[person] = seat`) + Greedy Left-to-Right Pairing

### 1. Core Intuition

For any person `x`, their romantic partner is `x ^ 1` (since `0 ^ 1 = 1`, `1 ^ 0 = 0`, `2 ^ 1 = 3`, `3 ^ 1 = 2`, etc.).

Maintain `vector<int> pos(2n)` mapping every person ID to their current seat index:
1. Iterate over each couch `i = 0, 2, 4, ..., 2n - 2`.
2. Let `first = row[i]` and `partner = first ^ 1`.
3. If `row[i + 1] != partner`:
   - Look up `partnerSeat = pos[partner]` in $O(1)$.
   - Swap `row[i + 1]` with `row[partnerSeat]`, update both positions in `pos`, and increment `++swaps`.

### 2. Optimal C++ Solution

```cpp
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int minSwapsCouples(vector<int>& row) {
        int m = static_cast<int>(row.size());
        vector<int> pos(m);
        for (int i = 0; i < m; ++i) {
            pos[row[i]] = i;
        }

        int swaps = 0;
        for (int i = 0; i < m; i += 2) {
            int partner = row[i] ^ 1;
            if (row[i + 1] != partner) {
                int displacedPerson = row[i + 1];
                int partnerSeat = pos[partner];

                swap(row[i + 1], row[partnerSeat]);
                pos[partner] = i + 1;
                pos[displacedPerson] = partnerSeat;
                ++swaps;
            }
        }

        return swaps;
    }
};
```

### 3. Detailed Dry Run

**Input:** `row = {3, 2, 0, 1}`  
**`pos`:** `{0: 2, 1: 3, 2: 1, 3: 0}`

- **`i = 0`:** `row[0] = 3`, `partner = 3 ^ 1 = 2`. `row[1]` is already `2` $\rightarrow$ no swap needed!
- **`i = 2`:** `row[2] = 0`, `partner = 0 ^ 1 = 1`. `row[3]` is already `1` $\rightarrow$ no swap needed!

**Final Output:** `0`

### 4. Why This Works

In the couple permutation graph of `n` vertices and `c` disjoint cycles, the minimum swaps required is mathematically `n - c`. Greedily uniting `row[i]` with `row[i] ^ 1` splits each cycle of length $L$ into $L$ self-loops in $L - 1$ swaps, achieving the exact theoretical minimum $\sum (L_j - 1) = n - c$.

### 5. Important Edge Cases

- **Cyclic derangement (`{0, 2, 4, 1, 3, 5}`):** `n = 3` couples in 1 cycle of length 3; greedy loop executes `3 - 1 = 2` swaps.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass over `n` couches with $O(1)$ position-table swaps. |
| **Space** | $O(n)$ | Direct-addressed `pos` vector of size `2n`. |

> **Interview Pattern:** Reverse Position Table + XOR Partner (`x ^ 1`). Maintain `pos[val] = idx` alongside `arr[idx] = val` whenever performing greedy $O(1)$ swaps by value.
