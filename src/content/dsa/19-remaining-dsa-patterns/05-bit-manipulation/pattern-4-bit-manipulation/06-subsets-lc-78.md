---
title: Subsets – LeetCode 78 (Medium)
order: 7
subsection: DSA
---

# Subsets – LeetCode 78 (Medium)

* **LeetCode Link:** [LeetCode 78 – Subsets](https://leetcode.com/problems/subsets/)
* **Section & Pattern:** Pattern 4 – Bit Manipulation | Bitmask Enumeration (`0 .. 2^N - 1`)
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Google, Microsoft, Apple, Bloomberg, Uber

---

## 1. Problem Statement
Given an integer array `nums` of **unique** elements, **return all possible subsets** (the **power set**).

The solution set **must not contain duplicate subsets**. Return the solution in **any order**.

### Examples
* **Example 1:** `nums = [1, 2, 3]` $\rightarrow$ Output: `[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]` (`8` subsets = $2^3$).
* **Example 2:** `nums = [0]` $\rightarrow$ Output: `[[],[0]]` (`2` subsets = $2^1$).

---

## 2. Key Intuition: Map Each Integer `0 .. (1 << N) - 1` to a Subset Mask

For an array of `n` distinct elements (`n <= 10` in standard constraints), there are **$2^n$ (`1U << n`)** subsets in total. Each integer `mask` in `[0, (1U << n) - 1]` has `n` bit slots (`0 .. n - 1`):
* If bit `j` of `mask` is `1` (`((mask >> j) & 1U) != 0U`), include `nums[j]` in the current subset.
* If bit `j` of `mask` is `0`, exclude `nums[j]`.

Every distinct `mask` produces a unique subset, and all $2^n$ masks cover the complete power set.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 2]` (`n = 2`, `4` masks `0..3`):
* `mask = 0` (`00`): `{}`
* `mask = 1` (`01`): bit 0 set $\to$ `{1}`
* `mask = 2` (`10`): bit 1 set $\to$ `{2}`
* `mask = 3` (`11`): bits 0 & 1 set $\to$ `{1, 2}`

---

## 4. C++ Solution ($O(N \cdot 2^N)$ Time, $O(1)$ Auxiliary Space)

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> subsets(vector<int>& nums) {
        int n = static_cast<int>(nums.size());
        unsigned int totalMasks = 1U << n;

        vector<vector<int>> powerSet;
        powerSet.reserve(totalMasks);

        for (unsigned int mask = 0; mask < totalMasks; ++mask) {
            vector<int> current;
            for (int j = 0; j < n; ++j) {
                if (((mask >> j) & 1U) != 0U) {
                    current.push_back(nums[j]);
                }
            }
            powerSet.push_back(move(current));
        }

        return powerSet;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \cdot 2^N)$ — 2^N masks and up to N bit checks per mask.

**Space Complexity:** $O(1)$ auxiliary working space (output powerSet contains $2^N$ subsets of average size $N/2$, i.e., $O(N \cdot 2^N)$ output size).

## 6. Common Mistakes to Avoid

Shifting signed 1 << n when n == 31: Left-shifting into the sign bit of a signed 32-bit int is undefined behavior; use 1ULL << n or 1U << n for n < 32.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you handle duplicate elements in nums (Subsets II, LeetCode 90)?

**A:** Sort nums first and use backtracking with if (i > start && nums[i] == nums[i - 1]) continue; (or canonicalize/skip duplicate masks) so identical subsets are not emitted twice.
---
