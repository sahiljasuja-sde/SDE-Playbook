---
title: Contains Duplicate II
order: 9
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/contains-duplicate-ii/
tags: [dsa, cpp, hashing, hash-map, sliding-window]
---

# LeetCode 219 — Contains Duplicate II

**LeetCode:** [Contains Duplicate II](https://leetcode.com/problems/contains-duplicate-ii/)

## Problem

Given an integer array `nums` and an integer `k`, return `true` if there are two distinct indices `i` and `j` in the array such that `nums[i] == nums[j]` and `|i - j| <= k`.

**Example:**
```text
Input:  nums = {1, 2, 3, 1}, k = 3
Output: true
Explanation: nums[0] == nums[3] == 1 and |3 - 0| = 3 <= 3.
```

---

## Optimal Approach: Last-Seen Index Hash Map (or $k$-Bounded Window Set)

### 1. Core Intuition

To minimize `|i - j|` for a duplicate value `x = nums[i]`, we only ever need to compare `i` against the **most recent previous occurrence** `lastIdx` of `x`:
1. Look up `x` in `unordered_map<int, int> lastSeen`.
2. If found and `i - it->second <= k`, return `true`.
3. Update `lastSeen[x] = i` (even if a previous copy was farther than `k` away, the newer index `i` is closer to all future indices!).

*(Note: You can also keep a sliding `unordered_set` of size at most `k` for $O(\min(n, k))$ space.)*

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    bool containsNearbyDuplicate(vector<int>& nums, int k) {
        if (k <= 0) return false;

        unordered_map<int, int> lastSeen;
        lastSeen.reserve(nums.size());

        for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            auto it = lastSeen.find(nums[i]);
            if (it != lastSeen.end() && i - it->second <= k) {
                return true;
            }
            lastSeen[nums[i]] = i;
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 0, 1, 1}`, `k = 1`

- **`i = 0` (`1`):** not in `lastSeen` $\rightarrow$ `lastSeen[1] = 0`.
- **`i = 1` (`0`):** not in `lastSeen` $\rightarrow$ `lastSeen[0] = 1`.
- **`i = 2` (`1`):** `it->second = 0`, `2 - 0 = 2 > 1` $\rightarrow$ update `lastSeen[1] = 2`.
- **`i = 3` (`1`):** `it->second = 2`, `3 - 2 = 1 <= 1` $\rightarrow$ return `true`.

### 4. Why This Works

Overwriting `lastSeen[nums[i]] = i` is always optimal because if an earlier index `j < i` already failed `i - j <= k`, it can never satisfy `i' - j <= k` for any `i' > i`.

### 5. Important Edge Cases

- **`k == 0`:** Two *distinct* indices `i != j` have `|i - j| >= 1 > 0`, so `if (k <= 0) return false;` exits immediately.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single linear pass with $O(1)$ average hash map operations. |
| **Space** | $O(n)$ | Stores latest index for each distinct element (or $O(\min(n, k))$ using a window set). |

> **Interview Pattern:** Latest-Occurrence Map (`lastSeen[val] = i`). When checking proximity `i - j <= k` between equal elements, store only the newest index per value.
