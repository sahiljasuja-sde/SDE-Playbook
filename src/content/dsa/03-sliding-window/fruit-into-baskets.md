---
title: Fruit Into Baskets
order: 9
subsection: Sliding Window
difficulty: Medium
tags: [dsa, cpp, sliding-window, hashing, array]
---

# LeetCode 904 — Fruit Into Baskets

**LeetCode:** [#904 Fruit Into Baskets](https://leetcode.com/problems/fruit-into-baskets/) · Medium

## Problem

You are visiting a farm that has a single row of fruit trees arranged from left to right, represented by an integer array `fruits` where `fruits[i]` is the **type** of fruit the `i`-th tree produces. You have **two baskets**, and each basket can only hold a **single type** of fruit (with unlimited quantity). Starting from any tree of your choice, you must pick exactly one fruit from every tree while moving right until you reach a tree with a fruit that cannot fit in your baskets.

Return the **maximum** number of fruits you can pick.

**Example:**
```text
Input:  fruits = {1, 2, 3, 2, 2}
Output: 4
Explanation: We can pick from trees {2, 3, 2, 2} (indices 1 to 4), yielding 4 fruits.
```

---

## Optimal Approach: Variable Sliding Window (At Most 2 Distinct Elements)

### 1. Core Intuition

Stripping away the story, this asks for the **longest contiguous subarray containing at most 2 distinct integers**.

Maintain an `unordered_map<int, int> basket` storing the frequency of each fruit type inside `[left, right]`:
1. Add `fruits[right]` into `basket`.
2. While `basket.size() > 2`, decrement `basket[fruits[left]]`; if its count drops to `0`, `erase` that key from `basket`, and increment `left`.
3. Once `basket.size() <= 2`, update `maxFruits = max(maxFruits, right - left + 1)`.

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

            // Shrink window until at most 2 distinct fruit types remain
            while (basket.size() > 2) {
                int leftFruit = fruits[left++];
                if (--basket[leftFruit] == 0) {
                    basket.erase(leftFruit);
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
**Initially:** `left = 0, maxFruits = 0, basket = {}`

- **`right = 0` (`1`):** `basket = {1: 1}` (size 1 $\le 2$) $\rightarrow$ `maxFruits = 1`.
- **`right = 1` (`2`):** `basket = {1: 1, 2: 1}` (size 2 $\le 2$) $\rightarrow$ `maxFruits = 2`.
- **`right = 2` (`3`):** `basket = {1: 1, 2: 1, 3: 1}` (size 3 $&gt; 2$):
  - Evict `fruits[0] = 1` $\rightarrow$ `basket[1]` becomes `0` $\rightarrow$ erase `1`, `left = 1`.
  - Now `basket = {2: 1, 3: 1}` (size 2) $\rightarrow$ `maxFruits = max(2, 2 - 1 + 1) = 2`.
- **`right = 3` (`2`):** `basket = {2: 2, 3: 1}` $\rightarrow$ `maxFruits = max(2, 3 - 1 + 1) = 3`.
- **`right = 4` (`2`):** `basket = {2: 3, 3: 1}` $\rightarrow$ `maxFruits = max(3, 4 - 1 + 1) = 4`.

**Final Output:** `4`

### 4. Why This Works

Because `basket` never holds more than 3 keys simultaneously, every map insertion, lookup, and erasure runs in $O(1)$ worst-case time, and `left` advances monotonically across `fruits` at most `n` times.

### 5. Important Edge Cases

- **Only 1 type of fruit in the entire array:** `fruits = {7, 7, 7, 7}` $\rightarrow$ `basket.size()` stays `1 <= 2`, returns `4`.
- **Forgetting `basket.erase(key)`:** Leaving keys with count `0` in `unordered_map` inflates `basket.size()`, causing an infinite/over-shrinking loop.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each element enters and leaves `basket` at most once. |
| **Space** | $O(1)$ | `basket` stores at most 3 distinct keys at any moment. |

&gt; **Interview Pattern:** Longest Subarray with At Most $K$ Distinct Elements. Whenever a problem limits the number of distinct categories in a contiguous range to $K$, maintain a frequency map and erase keys as soon as their count hits `0`.
