---
title: First Bad Version
order: 4
subsection: Binary Search
difficulty: Easy
leetcode: https://leetcode.com/problems/first-bad-version/
tags: [dsa, cpp, binary-search, monotonic-predicate]
---

# LeetCode 278 — First Bad Version

**LeetCode:** [First Bad Version](https://leetcode.com/problems/first-bad-version/)

## Problem

You have `n` product versions numbered `1` through `n`. Once a version introduces a defect, every subsequent version is also defective. Using the provided API `bool isBadVersion(int version)`, find the smallest version number `v` (`1 <= v <= n`) that is bad while minimizing API calls.

**Example:**
```text
Input:  n = 6, firstBad = 4
Output: 4
Explanation: isBadVersion(3) -> false, isBadVersion(4) -> true. Version 4 is the first bad version.
```

---

## Optimal Approach: Monotonic Boolean Predicate Search (`FFF...TTT`)

### 1. Core Intuition

Mapping `isBadVersion(v)` over `v = 1..n` produces a monotonic boolean sequence:
$$\underbrace{\text{false, false, \dots, false}}_{1 \dots k-1},\; \underbrace{\text{true, true, \dots, true}}_{k \dots n}$$

We want the **first `true`**:
- If `isBadVersion(mid)` is `true`, `mid` could be the first bad version, so narrow to `[low, mid]` (`high = mid`).
- If `isBadVersion(mid)` is `false`, `mid` and all earlier versions are good, so narrow to `[mid + 1, high]` (`low = mid + 1`).

### 2. Optimal C++ Solution

```cpp
// The API isBadVersion is defined for you.
bool isBadVersion(int version);

class Solution {
public:
    int firstBadVersion(int n) {
        int low = 1;
        int high = n;

        while (low < high) {
            int mid = low + (high - low) / 2;

            if (isBadVersion(mid)) {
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

**Input:** `n = 6`, `firstBad = 4`

- **Step 1:** `low = 1, high = 6` $\rightarrow$ `mid = 1 + (6 - 1) / 2 = 3`.
  - `isBadVersion(3)` is `false` $\rightarrow$ `low = 4`.
- **Step 2:** `low = 4, high = 6` $\rightarrow$ `mid = 4 + (6 - 4) / 2 = 5`.
  - `isBadVersion(5)` is `true` $\rightarrow$ `high = 5`.
- **Step 3:** `low = 4, high = 5` $\rightarrow$ `mid = 4 + (5 - 4) / 2 = 4`.
  - `isBadVersion(4)` is `true` $\rightarrow$ `high = 4`.
- **Termination:** `low == high == 4` $\rightarrow$ return `4`.

### 4. Why This Works

Because at least one bad version is guaranteed to exist in `[1, n]`, initializing `high = n` and maintaining `isBadVersion(high) == true` ensures `low` converges directly to the transition point `k` in $\lceil \log_2 n \rceil$ calls.

### 5. Important Edge Cases

- **`n = 2147483647` (`INT_MAX`):** Writing `(low + high) / 2` would immediately overflow signed 32-bit `int`; `low + (high - low) / 2` prevents overflow.
- **`n = 1`:** Loop does not execute and returns `1` with zero extra calls.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log n)$ | Makes at most $\lceil \log_2 n \rceil$ calls to `isBadVersion`. |
| **Space** | $O(1)$ | Constant variables `low`, `high`, and `mid`. |

&gt; **Interview Pattern:** First-True Predicate Search (`FFF...TTT`). Whenever a boolean function transitions once from `false` to `true`, use `while (low < high)` with `if (pred(mid)) high = mid; else low = mid + 1;`.
