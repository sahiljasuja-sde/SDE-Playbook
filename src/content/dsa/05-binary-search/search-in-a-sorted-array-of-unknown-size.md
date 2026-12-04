---
title: Search in a Sorted Array of Unknown Size
order: 11
subsection: Binary Search
difficulty: Medium
leetcode: https://leetcode.com/problems/search-in-a-sorted-array-of-unknown-size/
tags: [dsa, cpp, binary-search, exponential-search]
---

# LeetCode 702 — Search in a Sorted Array of Unknown Size

**LeetCode:** [Search in a Sorted Array of Unknown Size](https://leetcode.com/problems/search-in-a-sorted-array-of-unknown-size/)

## Problem

You have a strictly ascending integer array whose length is unknown, accessible only via `ArrayReader::get(int index)`. Calling `get(index)` beyond the end of the array returns `2147483647` (`INT_MAX`). Given a `target`, return its 0-based index or `-1` if not found, in $O(\log T)$ time where $T$ is the target's index.

**Example:**
```text
Input:  secret = {-1, 0, 3, 5, 9, 12}, target = 9
Output: 4
Explanation: Exponential expansion brackets index 4 inside [2, 4], then binary search finds 9 at index 4.
```

---

## Optimal Approach: Exponential Bound Expansion + Standard Binary Search

### 1. Core Intuition

Binary search requires a finite upper bound `high`. Discover `[low, high]` in $O(\log T)$ steps by doubling `high`:
1. Start with `low = 0, high = 1`.
2. While `reader.get(high) < target`, advance `low = high` and double `high <<= 1`. Note that out-of-bounds calls return `INT_MAX >= target`, which naturally halts expansion!
3. Once `reader.get(high) >= target`, `target` (if present) is guaranteed to lie within `[low, high]`. Run standard binary search on `[low, high]`.

### 2. Optimal C++ Solution

```cpp
class ArrayReader {
public:
    int get(int index);
};

class Solution {
public:
    int search(ArrayReader& reader, int target) {
        if (reader.get(0) == target) return 0;

        int low = 0;
        int high = 1;

        // 1. Exponentially expand upper bound until reader.get(high) >= target
        while (reader.get(high) < target) {
            low = high;
            high <<= 1;
        }

        // 2. Standard closed-interval binary search within [low, high]
        while (low <= high) {
            int mid = low + (high - low) / 2;
            int val = reader.get(mid);

            if (val == target) {
                return mid;
            } else if (val < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }

        return -1;
    }
};
```

### 3. Detailed Dry Run

**Input:** `secret = {-1, 0, 3, 5, 9, 12}`, `target = 9`

1. **Exponential Expansion:**
   - Init: `low = 0, high = 1`. `get(1) = 0 < 9` $\rightarrow$ `low = 1, high = 2`.
   - `get(2) = 3 < 9` $\rightarrow$ `low = 2, high = 4`.
   - `get(4) = 9 < 9` is `false` $\rightarrow$ stop with bracket `[2, 4]`.
2. **Binary Search on `[2, 4]`:**
   - `mid = 3`: `get(3) = 5 < 9` $\rightarrow$ `low = 4`.
   - `mid = 4`: `get(4) = 9 == 9` $\rightarrow$ return `4`.

### 4. Why This Works

If `target` sits at index $T$, doubling `high` reaches $2^{\lceil \log_2 T \rceil} \le 2T$ in $\lceil \log_2 T \rceil$ queries, and the subsequent binary search operates on an interval of width at most $T$ in $\lceil \log_2 T \rceil$ additional queries.

### 5. Important Edge Cases

- **`target == INT_MAX`:** Since valid array values are strictly bounded below `10^4`, `target` will never collide with the out-of-bounds sentinel `2147483647`.
- **Target at index `0`:** Handled immediately at the top in 1 query.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log T)$ | Both exponential bracketing and binary search take $O(\log T)$ calls where $T$ is the target index. |
| **Space** | $O(1)$ | Constant integer pointers. |

&gt; **Interview Pattern:** Exponential Search (Galloping Search). Whenever searching an unbounded or infinite sorted stream, double `high` until `val >= target` to bracket `[high / 2, high]`, then apply standard binary search.
