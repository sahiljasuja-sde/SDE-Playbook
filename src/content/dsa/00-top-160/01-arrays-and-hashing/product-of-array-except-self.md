---
title: Product of Array Except Self
order: 3
subsection: "Arrays & Hashing"
difficulty: Medium
leetcode: https://leetcode.com/problems/product-of-array-except-self/
tags: [dsa, cpp, faang-160, arrays, prefix-sum]
---

# LeetCode 238 — Product of Array Except Self

**LeetCode:** [Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/)

## Problem

Given an integer array `nums`, return an array `answer` such that `answer[i]` equals the product of all elements of `nums` except `nums[i]`, in **$O(n)$ time** and **without using the division operation**.

**Example:**
```text
Input:  nums = {1, 2, 3, 4}
Output: {24, 12, 8, 6}
Explanation: answer[0] = 2*3*4 = 24, answer[1] = 1*3*4 = 12, answer[2] = 1*2*4 = 8, answer[3] = 1*2*3 = 6.
```

---

## Optimal Approach: Two-Pass In-Place Prefix & Suffix Product Sweep

### 1. Core Intuition

Decompose the product of all elements excluding index `i` into two disjoint halves:
$$\text{answer}[i] = \underbrace{\left(\prod_{j=0}^{i-1} \text{nums}[j]\right)}_{\text{prefix product}} \times \underbrace{\left(\prod_{j=i+1}^{n-1} \text{nums}[j]\right)}_{\text{suffix product}}$$

1. **Pass 1 (Left-to-Right):** Store the running prefix product before `i` directly inside `res[i]`.
2. **Pass 2 (Right-to-Left):** Maintain a single scalar `int suffix = 1`; multiply `res[i] *= suffix`, then update `suffix *= nums[i]`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        vector<int> res(n, 1);

        int prefix = 1;
        for (int i = 0; i < n; ++i) {
            res[i] = prefix;
            prefix *= nums[i];
        }

        int suffix = 1;
        for (int i = n - 1; i >= 0; --i) {
            res[i] *= suffix;
            suffix *= nums[i];
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3, 4}`

1. **Prefix pass:** `res` becomes `{1, 1, 2, 6}`.
2. **Suffix pass:**
   - `i = 3`: `res[3] = 6 * 1 = 6`, `suffix = 4`.
   - `i = 2`: `res[2] = 2 * 4 = 8`, `suffix = 12`.
   - `i = 1`: `res[1] = 1 * 12 = 12`, `suffix = 24`.
   - `i = 0`: `res[0] = 1 * 24 = 24`, `suffix = 24`.

**Final Output:** `{24, 12, 8, 6}`

### 4. Why This Works

Writing prefix products directly into the output buffer `res` and folding suffix products via a scalar variable achieves strict $O(1)$ extra space (excluding the required return array).

### 5. Important Edge Cases & Follow-Ups

- **Contains zeroes (`{-1, 1, 0, -3, 3}`):** Handles 0, 1, or multiple zeroes naturally (`{0, 0, 9, 0, 0}`) with zero division-by-zero risks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Two linear sweeps over `nums`. |
| **Space** | $O(1)$ auxiliary | Uses only scalar accumulators `prefix` and `suffix` besides the output vector. |

> **Interview Pattern:** Bidirectional Prefix/Suffix Accumulation. Whenever an index query depends on everything except index `i`, split into left-prefix and right-suffix passes.
