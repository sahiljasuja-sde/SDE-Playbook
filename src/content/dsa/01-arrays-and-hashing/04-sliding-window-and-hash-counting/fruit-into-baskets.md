---
title: Fruit Into Baskets
order: 41
subsection: Sliding Window and Hash Counting
difficulty: Medium
leetcode: https://leetcode.com/problems/fruit-into-baskets/
tags: [dsa, cpp, hashing, sliding-window, hash-map]
---

# LeetCode 904 — Fruit Into Baskets

**LeetCode:** [Fruit Into Baskets](https://leetcode.com/problems/fruit-into-baskets/)

## Problem

You are visiting a farm with a row of fruit trees represented by an integer array `fruits` where `fruits[i]` is the **type** of fruit the `i`-th tree produces. You have **two baskets**, and each basket can hold an unlimited quantity of **only one type of fruit**. Starting from any tree, you must pick **one fruit from every consecutive tree** moving right until you encounter a third fruit type.

Return the **maximum number of fruits** you can pick.

**Example:**
```text
Input:  fruits = {1, 2, 3, 2, 2}
Output: 4
Explanation: Pick from trees {2, 3, 2, 2} (indices 1..4) using two baskets for types 2 and 3.
```

---

## Optimal Approach: At-Most-2 Distinct Sliding Window (`unordered_map<int, int>`)

### 1. Core Intuition

Stripping away the story, this problem is **identical** to **Longest Substring with At Most $K = 2$ Distinct Characters** over an integer array:
1. Maintain `unordered_map<int, int> basket` counting fruit types in `[left, right]`.
2. Add `fruits[right]` to `basket`.
3. While `basket.size() > 2`, decrement `basket[fruits[left]]`, erase `fruits[left]` if its count hits `0`, and increment `++left`.
4. Track `maxFruits = max(maxFruits, right - left + 1)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    int totalFruit(vector<int>& fruits) {
        unordered_map<int, int> basket;
        int left = 0;
        int maxFruits = 0;

        for (int right = 0; right < static_cast<int>(fruits.size()); ++right) {
            ++basket[fruits[right]];

            while (basket.size() > 2) {
                int leftType = fruits[left++];
                if (--basket[leftType] == 0) {
                    basket.erase(leftType);
                }
            }

            maxFruits = max(maxFruits, right - left + 1);
        }

        return maxFruits;
    }
};
```

### 3. Detailed Dry Run

**Input:** `fruits = {1, 2, 3, 2, 2}`

- `right = 0 (1)`: `basket = {1: 1}`, `maxFruits = 1`.
- `right = 1 (2)`: `basket = {1: 1, 2: 1}`, `maxFruits = 2`.
- `right = 2 (3)`: `basket = {1: 1, 2: 1, 3: 1}` (`size = 3 > 2`) $\rightarrow$ evict `fruits[0] = 1`, `left = 1`, `basket = {2: 1, 3: 1}`, `maxFruits = 2`.
- `right = 3 (2)`: `basket = {2: 2, 3: 1}`, `maxFruits = 3`.
- `right = 4 (2)`: `basket = {2: 3, 3: 1}`, `maxFruits = 4`.

**Final Output:** `4`

### 4. Why This Works

Any contiguous subarray with at most 2 distinct integers corresponds to a valid two-basket harvest, and the sliding window inspects the longest valid suffix at every index `right`.

### 5. Important Edge Cases

- **Only 1 fruit type (`{5, 5, 5}`):** `basket.size()` stays `1 <= 2`, returns `3`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass where `left` and `right` each advance at most `n` steps. |
| **Space** | $O(1)$ | `basket` holds at most `3` keys at any instant. |

> **Interview Pattern:** Problem Reduction to `At-Most-2 Distinct`. Recognize word problems asking for "longest contiguous range with at most 2 types/baskets" as LC 340 with `k = 2`.
