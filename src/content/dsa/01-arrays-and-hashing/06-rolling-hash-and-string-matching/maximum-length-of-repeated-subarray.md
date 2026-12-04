---
title: Maximum Length of Repeated Subarray
order: 58
subsection: Rolling Hash and String Matching
difficulty: Medium
leetcode: https://leetcode.com/problems/maximum-length-of-repeated-subarray/
tags: [dsa, cpp, hashing, rolling-hash, binary-search]
---

# LeetCode 718 — Maximum Length of Repeated Subarray

**LeetCode:** [Maximum Length of Repeated Subarray](https://leetcode.com/problems/maximum-length-of-repeated-subarray/)

## Problem

Given two integer arrays `nums1` and `nums2`, return the **maximum length of a contiguous subarray** that appears in **both** arrays.

**Example:**
```text
Input:  nums1 = {1, 2, 3, 2, 1}, nums2 = {3, 2, 1, 4, 7}
Output: 3
Explanation: The repeated subarray with maximum length is {3, 2, 1} (length 3).
```

---

## Optimal Approach: Binary Search on Common Subarray Length + Rolling Hash Set

### 1. Core Intuition

If a common subarray of length `L` exists between `nums1` and `nums2`, then common subarrays of all shorter lengths `< L` also exist:
1. Binary search `L` in `[1, min(nums1.size(), nums2.size())]`.
2. For candidate `len`, insert all rolling hashes of length-`len` windows of `nums1` into `unordered_set<uint64_t> hashes1` (using `BASE = 107` since `0 <= nums[i] <= 100`, shifting values by `+ 1`).
3. Roll a length-`len` window across `nums2`; if any window hash hits `hashes1`, `len` is achievable (`low = mid + 1`), otherwise shrink (`high = mid - 1`).

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <cstdint>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    static constexpr uint64_t BASE = 107;
    static constexpr uint64_t MOD1 = 1000000007ULL;
    static constexpr uint64_t MOD2 = 1000000009ULL;

    bool hasCommonSubarray(const vector<int>& a, const vector<int>& b, int len) {
        if (len == 0) return true;
        int n = static_cast<int>(a.size());
        int m = static_cast<int>(b.size());

        uint64_t h1 = 0, h2 = 0;
        uint64_t pow1 = 1, pow2 = 1;
        for (int i = 0; i < len; ++i) {
            uint64_t v = static_cast<uint64_t>(a[i] + 1);
            h1 = (h1 * BASE + v) % MOD1;
            h2 = (h2 * BASE + v) % MOD2;
            if (i + 1 < len) {
                pow1 = (pow1 * BASE) % MOD1;
                pow2 = (pow2 * BASE) % MOD2;
            }
        }

        unordered_set<uint64_t> seen;
        seen.reserve(n - len + 1);
        seen.insert((h1 << 32) | h2);

        for (int i = 1; i <= n - len; ++i) {
            uint64_t outV = static_cast<uint64_t>(a[i - 1] + 1);
            uint64_t inV = static_cast<uint64_t>(a[i + len - 1] + 1);
            h1 = (h1 + MOD1 - (outV * pow1) % MOD1) % MOD1;
            h1 = (h1 * BASE + inV) % MOD1;
            h2 = (h2 + MOD2 - (outV * pow2) % MOD2) % MOD2;
            h2 = (h2 * BASE + inV) % MOD2;
            seen.insert((h1 << 32) | h2);
        }

        h1 = 0;
        h2 = 0;
        for (int i = 0; i < len; ++i) {
            uint64_t v = static_cast<uint64_t>(b[i] + 1);
            h1 = (h1 * BASE + v) % MOD1;
            h2 = (h2 * BASE + v) % MOD2;
        }
        if (seen.count((h1 << 32) | h2)) return true;

        for (int i = 1; i <= m - len; ++i) {
            uint64_t outV = static_cast<uint64_t>(b[i - 1] + 1);
            uint64_t inV = static_cast<uint64_t>(b[i + len - 1] + 1);
            h1 = (h1 + MOD1 - (outV * pow1) % MOD1) % MOD1;
            h1 = (h1 * BASE + inV) % MOD1;
            h2 = (h2 + MOD2 - (outV * pow2) % MOD2) % MOD2;
            h2 = (h2 * BASE + inV) % MOD2;
            if (seen.count((h1 << 32) | h2)) return true;
        }

        return false;
    }

public:
    int findLength(vector<int>& nums1, vector<int>& nums2) {
        int low = 1;
        int high = static_cast<int>(min(nums1.size(), nums2.size()));
        int ans = 0;

        while (low <= high) {
            int mid = low + (high - low) / 2;
            if (hasCommonSubarray(nums1, nums2, mid)) {
                ans = mid;
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums1 = {1, 2, 3, 2, 1}`, `nums2 = {3, 2, 1, 4, 7}` (`low = 1, high = 5`)

- **`mid = 3`:** `seen` contains hashes of `{1,2,3}`, `{2,3,2}`, `{3,2,1}`. First window of `nums2` (`{3,2,1}`) matches! `ans = 3, low = 4`.
- **`mid = 4`:** no length-4 hashes match $\rightarrow$ `high = 3`.
- **Termination:** returns `3`.

### 4. Why This Works

Improves upon standard $O(n \cdot m)$ 2D dynamic programming by bisecting the answer length in $O((n + m) \log(\min(n, m)))$ time.

### 5. Important Edge Cases

- **Zeroes in input (`nums[i] == 0`):** Adding `+ 1` (`v = nums[i] + 1`) avoids `0`-valued leading terms.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O((n + m) \log(\min(n, m)))$ | Beats $O(n \cdot m)$ 2D DP using logarithmic binary search + linear rolling hash. |
| **Space** | $O(n)$ | Hash set holds up to `n` window fingerprints. |

> **Interview Pattern:** Cross-Array Subarray Matching via Binary Search + Rolling Hash. Generalizes Rabin-Karp from character strings to bounded integer arrays using `BASE > max(nums[i]) + 1`.
