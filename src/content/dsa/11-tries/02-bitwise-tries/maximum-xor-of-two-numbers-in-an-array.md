---
title: Maximum XOR of Two Numbers in an Array
order: 76
subsection: Bitwise Tries
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-xor-of-two-numbers-in-an-array/
tags: [dsa, cpp, trees, trie, bit-manipulation, greedy]
---

# LeetCode 421 — Maximum XOR of Two Numbers in an Array

**LeetCode:** [Maximum XOR of Two Numbers in an Array](https://leetcode.com/problems/maximum-xor-of-two-numbers-in-an-array/)

## Problem Overview

Given an integer array `nums` of non-negative 32-bit integers, return the **maximum bitwise XOR** (`nums[i] ^ nums[j]`) achievable between any two elements in the array ($0 \le i, j < n$).

**Example:**
```text
Input:  nums = {3, 10, 5, 25, 2, 8}
Output: 28
Explanation: 5 ^ 25 = 00101 ^ 11001 = 11100 = 28.
```

---

## Optimal Approach: $O(31 \cdot n)$ MSB-First Binary Bitwise Trie

### 1. Core Intuition

To maximize `x ^ y`, we greedily want their **most significant bits (from bit `30` down to bit `0`) to differ** (`1 ^ 0 = 1`), since $2^b > \sum_{k=0}^{b-1} 2^k$:
1. Build a **2-way Binary Trie** (`BitNode* child[2]`) storing the 31-bit binary representations of all numbers in `nums`.
2. For each `num` in `nums`, walk from `bit = 30` down to `0`:
   - Let `int b = (num >> bit) & 1` and `int desired = 1 - b`.
   - If `curr->child[desired] != nullptr`, step into `curr->child[desired]` and set bit `bit` in `currXor |= (1 << bit)`!
   - Otherwise step into the matching branch `curr->child[b]`.
3. Track `maxXor = max(maxXor, currXor)` across all numbers.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    struct BitNode {
        BitNode* child[2] = {nullptr, nullptr};
    };

    void insert(BitNode* root, int num) {
        BitNode* curr = root;
        for (int bit = 30; bit >= 0; --bit) {
            int b = (num >> bit) & 1;
            if (!curr->child[b]) {
                curr->child[b] = new BitNode();
            }
            curr = curr->child[b];
        }
    }

    int queryMaxXor(BitNode* root, int num) const {
        BitNode* curr = root;
        int xorVal = 0;

        for (int bit = 30; bit >= 0; --bit) {
            int b = (num >> bit) & 1;
            int desired = 1 - b;

            if (curr->child[desired]) {
                xorVal |= (1 << bit);
                curr = curr->child[desired];
            } else {
                curr = curr->child[b];
            }
        }

        return xorVal;
    }

public:
    int findMaximumXOR(vector<int>& nums) {
        BitNode* root = new BitNode();
        for (int num : nums) {
            insert(root, num);
        }

        int maxXor = 0;
        for (int num : nums) {
            maxXor = max(maxXor, queryMaxXor(root, num));
        }
        return maxXor;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {3, 10, 5, 25, 2, 8}` (showing lower 5 bits for clarity)

- `3 = 00011`, `10 = 01010`, `5 = 00101`, `25 = 11001`, `2 = 00010`, `8 = 01000`.
- Querying `num = 5` (`00101`):
  - Bit 4 (`0`): desires `1` $\rightarrow$ takes `1` branch (path of `25`), `xorVal = 16`.
  - Bit 3 (`0`): desires `1` $\rightarrow$ takes `1` branch (`25`), `xorVal = 16 + 8 = 24`.
  - Bit 2 (`1`): desires `0` $\rightarrow$ takes `0` branch (`25`), `xorVal = 24 + 4 = 28`.
  - Bit 1 (`0`): desires `1` $\rightarrow$ only `0` exists under `25`, takes `0`.
  - Bit 0 (`1`): desires `0` $\rightarrow$ only `1` exists under `25`, takes `1`.
- `queryMaxXor(root, 5) = 28`.

**Final Output:** `28`

### 4. Why This Works

Because higher-order bits strictly outweigh any combination of lower-order bits, choosing the opposite bit at the highest possible bit position is globally optimal.

### 5. Important Edge Cases

- **Single-element array (`{7}`):** `queryMaxXor` follows `7`'s own bits and returns `7 ^ 7 = 0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(31 \cdot n) = O(n)$ | Each of the $n$ numbers performs a fixed 31-step insertion and 31-step query. |
| **Space** | $O(31 \cdot n) = O(n)$ | Binary Trie holds at most $31n$ nodes. |

> **Interview Pattern:** MSB-First Binary Bitwise Trie (`desired = 1 - ((num >> bit) & 1)`). Standard $O(n)$ pattern for Maximum Pairwise XOR, Maximum Subarray XOR, and Offline XOR Queries (LC 1707).
That completes Batch 5 (Files 65–76: Patterns 9 & 10 — Tree Views, Structural Transformations & Tries), finishing the entire 76-problem 06-trees/ module! Let me know which DSA topic folder you want to generate next (e.g., 07-graphs/, 08-dynamic-programming/, or 09-heaps-and-intervals/).
