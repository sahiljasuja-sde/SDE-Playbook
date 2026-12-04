---
title: Majority Element
order: 10
subsection: Frequency Counting and Anagrams
difficulty: Easy
leetcode: https://leetcode.com/problems/majority-element/
tags: [dsa, cpp, hashing, boyer-moore, array]
---

# LeetCode 169 — Majority Element

**LeetCode:** [Majority Element](https://leetcode.com/problems/majority-element/)

## Problem

Given an array `nums` of size `n`, return the **majority element**—the element that appears **strictly more than $\lfloor n / 2 \rfloor$ times**. You may assume that the majority element always exists in the array.

**Example:**
```text
Input:  nums = {2, 2, 1, 1, 1, 2, 2}
Output: 2
Explanation: 2 appears 4 times out of 7 (4 > 7 / 2).
```

---

## Optimal Approach: Boyer-Moore Voting Algorithm ($O(1)$ Space)

### 1. Core Intuition

A frequency map `unordered_map<int, int>` solves this in $O(n)$ time and $O(n)$ space by returning the first element whose count exceeds `n / 2`.

To achieve **$O(1)$ extra space**, use the **Boyer-Moore Voting Algorithm**:
- Maintain a `candidate` and a balance counter `votes = 0`.
- Whenever `votes == 0`, adopt the current element as the new `candidate`.
- Increment `++votes` if `x == candidate`, otherwise decrement `--votes`.
- Because the majority element appears $> n / 2$ times, even if every non-majority element cancels out one occurrence of the majority element, the majority element is guaranteed to survive with `votes >= 1` at the end.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int majorityElement(vector<int>& nums) {
        int candidate = 0;
        int votes = 0;

        for (int x : nums) {
            if (votes == 0) {
                candidate = x;
            }
            votes += (x == candidate) ? 1 : -1;
        }

        return candidate;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 2, 1, 1, 1, 2, 2}`

- **`x = 2`:** `votes == 0` $\rightarrow$ `candidate = 2, votes = 1`.
- **`x = 2`:** `votes = 2`.
- **`x = 1`:** `votes = 1`.
- **`x = 1`:** `votes = 0`.
- **`x = 1`:** `votes == 0` $\rightarrow$ `candidate = 1, votes = 1`.
- **`x = 2`:** `votes = 0`.
- **`x = 2`:** `votes == 0` $\rightarrow$ `candidate = 2, votes = 1`.

**Final Output:** `2`

### 4. Why This Works

Every decrement of `votes` pairs two **distinct** elements and cancels them out. After all possible distinct pairs are cancelled, at least `count(majority) - (n - count(majority)) >= 1` copies of the majority element remain uncancelled.

### 5. Important Edge Cases

- **If majority existence is NOT guaranteed:** Run a second $O(n)$ verification pass counting actual occurrences of `candidate` to confirm `actualCount > n / 2`.
- **Single-element array (`{7}`):** Returns `7`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass over `nums`. |
| **Space** | $O(1)$ | Upgrades from an $O(n)$ frequency hash map to two integer variables. |

> **Interview Pattern:** Boyer-Moore Majority Vote. Know both the $O(n)$-space frequency hash map (generalizes to any threshold) and the $O(1)$-space Boyer-Moore cancellation algorithm (optimal for $> n/2$ or extended to $> n/3$ with 2 candidates).
