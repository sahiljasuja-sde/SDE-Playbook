---
title: House Robber IV
order: 24
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/house-robber-iv/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 2560 — House Robber IV

**LeetCode:** [House Robber IV](https://leetcode.com/problems/house-robber-iv/)

## Problem

There are several consecutive houses along a street, each containing `nums[i]` money. A robber refuses to steal from **adjacent** houses and wants to steal from **at least `k`** houses. The robber's **capability** is the maximum amount of money stolen from any single house among those robbed.

Return the **minimum capability** required to steal from at least `k` non-adjacent houses.

**Example:**
```text
Input:  nums = {2, 3, 5, 9}, k = 2
Output: 5
Explanation: With capability 5, the robber can steal from house 0 (2) and house 2 (5) -> 2 non-adjacent houses.
```

---

## Optimal Approach: Binary Search on Capability + Left-to-Right Greedy Selection

### 1. Core Intuition

Fix a candidate capability `cap`. Only houses with `nums[i] <= cap` are eligible to be robbed.

Among the eligible houses, what is the maximum number of non-adjacent houses we can pick?
- **Greedy optimality:** Scanning left to right, whenever `nums[i] <= cap`, **always rob house `i`** and skip house `i + 1` (`++i`). Why? Taking the leftmost eligible house `i` blocks at most one future eligible house (`i + 1`), which is never worse than skipping `i` to take `i + 1`!
- Because a larger `cap` unlocks a superset of eligible houses, `canRob(cap)` is monotonically non-decreasing on `[min(nums), max(nums)]`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool canRob(const vector<int>& nums, int cap, int k) {
        int robbed = 0;
        int n = static_cast<int>(nums.size());

        for (int i = 0; i < n; ++i) {
            if (nums[i] <= cap) {
                ++robbed;
                if (robbed >= k) return true;
                ++i;  // Skip adjacent house
            }
        }

        return false;
    }

public:
    int minCapability(vector<int>& nums, int k) {
        auto [minIt, maxIt] = minmax_element(nums.begin(), nums.end());
        int low = *minIt;
        int high = *maxIt;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canRob(nums, mid, k)) {
                high = mid;
            } else {
                low = mid + 1;
            }
        }

        return low;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {2, 3, 5, 9}`, `k = 2`  
**Bounds:** `low = 2, high = 9`

- **Step 1:** `mid = 5` $\rightarrow$ `i = 0` (`2 <= 5`, take, skip `1`), `i = 2` (`5 <= 5`, take) $\rightarrow$ `robbed = 2 >= 2` (`true`) $\rightarrow$ `high = 5`.
- **Step 2:** `mid = 3` $\rightarrow$ `i = 0` (`2 <= 3`, take, skip `1`), `i = 2` (`5 > 3`), `i = 3` (`9 > 3`) $\rightarrow$ `robbed = 1 < 2` (`false`) $\rightarrow$ `low = 4`.
- **Step 3:** `mid = 4` $\rightarrow$ `robbed = 1 < 2` (`false`) $\rightarrow$ `low = 5`.
- **Termination:** `low == high == 5` $\rightarrow$ return `5`.

### 4. Why This Works

Replacing an $O(n \cdot k)$ DP state with a $O(n)$ greedy independence check inside a $O(\log(\max \text{nums}))$ binary search easily satisfies $n \le 10^5$.

### 5. Important Edge Cases

- **`k == 1`:** Any single minimum element suffices, converging to `min(nums)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n \log M)$ | $O(n)$ greedy scan repeated $O(\log M)$ times where $M = \max(\text{nums}) \le 10^9$. |
| **Space** | $O(1)$ | Constant scalar pointers. |

&gt; **Interview Pattern:** Minimax Non-Adjacent Selection. When minimizing the maximum value among `k` non-adjacent picks, threshold elements by `nums[i] <= mid` and greedily take the earliest valid index (`++i` inside the loop to skip its neighbor).
