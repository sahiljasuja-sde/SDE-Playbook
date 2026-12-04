---
title: Minimized Maximum of Products Distributed to Any Store
order: 23
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/minimized-maximum-of-products-distributed-to-any-store/
tags: [dsa, cpp, binary-search, binary-search-on-answer, greedy]
---

# LeetCode 2064 — Minimized Maximum of Products Distributed to Any Store

**LeetCode:** [Minimized Maximum of Products Distributed to Any Store](https://leetcode.com/problems/minimized-maximum-of-products-distributed-to-any-store/)

## Problem

You are given an integer `n` representing `n` specialty retail stores, and an array `quantities` where `quantities[i]` is the number of products of the `i`-th product type. Every store can be given **at most one product type** (but any amount of it), and all products must be distributed.

Return the **minimum possible maximum number of products** given to any store.

**Example:**
```text
Input:  n = 6, quantities = {11, 6}
Output: 3
Explanation: Split 11 into {3, 3, 3, 2} (4 stores) and 6 into {3, 3} (2 stores). Total = 6 stores, max per store = 3.
```

---

## Optimal Approach: Binary Search on Max Store Load (`[1, max(quantities)]`)

### 1. Core Intuition

If no store may receive more than `x` products, then product type `i` with `q = quantities[i]` items requires at least $\lceil q / x \rceil$ dedicated stores.

Summing across all product types gives the minimum number of stores needed:
$$\text{storesNeeded}(x) = \sum_{q \in \text{quantities}} \left\lceil \frac{q}{x} \right\rceil$$

Since `storesNeeded(x) <= n` transitions monotonically from `false` to `true` on `[1, max(quantities)]` (remaining empty stores simply receive `0` products), binary search for the smallest feasible `x`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
    bool canDistribute(int n, const vector<int>& quantities, int maxPerStore) {
        long long storesNeeded = 0;
        for (int q : quantities) {
            storesNeeded += (q + maxPerStore - 1) / maxPerStore;
            if (storesNeeded > n) return false;
        }
        return true;
    }

public:
    int minimizedMaximum(int n, vector<int>& quantities) {
        int low = 1;
        int high = *max_element(quantities.begin(), quantities.end());

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (canDistribute(n, quantities, mid)) {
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

**Input:** `n = 6`, `quantities = {11, 6}` (`low = 1, high = 11`)

- **Step 1:** `mid = 6` $\rightarrow$ $\lceil 11/6 \rceil + \lceil 6/6 \rceil = 2 + 1 = 3 \le 6$ (`true`) $\rightarrow$ `high = 6`.
- **Step 2:** `mid = 3` $\rightarrow$ $\lceil 11/3 \rceil + \lceil 6/3 \rceil = 4 + 2 = 6 \le 6$ (`true`) $\rightarrow$ `high = 3`.
- **Step 3:** `mid = 2` $\rightarrow$ $\lceil 11/2 \rceil + \lceil 6/2 \rceil = 6 + 3 = 9 &gt; 6$ (`false`) $\rightarrow$ `low = 3`.
- **Termination:** `low == high == 3` $\rightarrow$ return `3`.

### 4. Why This Works

Problem constraints guarantee `quantities.size() <= n`, so `high = max(quantities)` always uses `quantities.size() <= n` stores and is guaranteed feasible.

### 5. Important Edge Cases

- **`n == quantities.size()`:** Every product type gets exactly 1 store, converging directly to `max(quantities)`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(m \log M)$ | Where $m = \text{quantities.size()}$ and $M = \max(\text{quantities}) \le 10^5$. |
| **Space** | $O(1)$ | Constant scalar variables. |

&gt; **Interview Pattern:** Minimax Per-Bucket Ceiling Sum. Whenever items of distinct types cannot share buckets and each bucket holds at most `x` items, minimum buckets required is $\sum \lceil q_i / x \rceil$.
