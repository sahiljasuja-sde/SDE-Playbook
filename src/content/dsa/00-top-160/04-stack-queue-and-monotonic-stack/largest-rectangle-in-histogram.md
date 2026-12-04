---
title: Largest Rectangle in Histogram
order: 41
subsection: "Stack, Queue & Monotonic"
difficulty: Hard
leetcode: https://leetcode.com/problems/largest-rectangle-in-histogram/
tags: [dsa, cpp, faang-160, monotonic-stack, arrays]
---

# LeetCode 84 — Largest Rectangle in Histogram

**LeetCode:** [Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/)

## Problem

Given an array of integers `heights` representing the histogram's bar heights where the width of each bar is `1`, return the **area of the largest rectangle** in the histogram.

**Example:**
```text
Input:  heights = {2, 1, 5, 6, 2, 3}
Output: 10
Explanation: Bars of height 5 and 6 at indices 2..3 form a rectangle of height 5 and width 2 = 10.
```

---

## Optimal Approach: Single-Pass Monotonic Increasing Stack with Sentinel Flush

### 1. Core Intuition

Any maximal rectangle has height equal to some bar `heights[mid]`, extending left until the **first strictly shorter bar** (`leftSmaller`) and right until the **first strictly shorter bar** (`rightSmaller`), giving width `rightSmaller - leftSmaller - 1`:
1. Maintain a **monotonic increasing** stack `st` of bar indices.
2. Loop `i` from `0` to `n` (treating `currH = (i == n) ? 0 : heights[i]` as a trailing sentinel `0` bar to flush all remaining bars at the end):
   - While `!st.empty() && currH < heights[st.top()]`:
     - Pop `int h = heights[st.top()]`; `st.pop()`.
     - The new `st.top()` is `leftSmaller` (or `-1` if `st.empty()`), and `i` is `rightSmaller`:
       $$\text{width} = \text{st.empty()} ? i : (i - \text{st.top()} - 1)$$
     - Update `maxArea = max(maxArea, h * width)`.
   - Push `st.push(i)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        int n = static_cast<int>(heights.size());
        stack<int> st;
        int maxArea = 0;

        for (int i = 0; i <= n; ++i) {
            int currH = (i == n) ? 0 : heights[i];

            while (!st.empty() && currH < heights[st.top()]) {
                int h = heights[st.top()];
                st.pop();
                int width = st.empty() ? i : (i - st.top() - 1);
                maxArea = max(maxArea, h * width);
            }

            st.push(i);
        }

        return maxArea;
    }
};
```

### 3. Detailed Dry Run

**Input:** `heights = {2, 1, 5, 6, 2, 3}` (`n = 6`)

- `i = 0 (2)`: `st = [0]`
- `i = 1 (1 < 2)`: pops `0` (`h = 2, width = 1` $\rightarrow$ `area = 2`), `st = [1]`
- `i = 2 (5)`, `i = 3 (6)`: `st = [1, 2, 3]`
- `i = 4 (2 < 6)`:
  - pops `3` (`h = 6, width = 4 - 2 - 1 = 1` $\rightarrow$ `area = 6`)
  - pops `2` (`h = 5, width = 4 - 1 - 1 = 2` $\rightarrow$ `area = 10`, `maxArea = 10`)
  - `st = [1, 4]`
- `i = 5 (3)`: `st = [1, 4, 5]`
- `i = 6 (sentinel 0)`: pops `5` (`3 * 1 = 3`), pops `4` (`2 * 4 = 8`), pops `1` (`1 * 6 = 6`).

**Final Output:** `10`

### 4. Why This Works

Because bars on `st` are non-decreasing, the element immediately beneath a popped bar is guaranteed to be its nearest smaller bar on the left, while the incoming bar `i` is its nearest smaller bar on the right—resolving both boundaries in a single pass.

### 5. Important Edge Cases & Follow-Ups

- **Strictly increasing bars (`{1, 2, 3, 4}`):** Without the `i == n` (`currH = 0`) sentinel, no pops would occur during `0..n-1`; the sentinel flushes all bars cleanly in one unified loop.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each index `0..n` is pushed once and popped at most once. |
| **Space** | $O(n)$ | Stack holds up to $n + 1$ indices. |

> **Interview Pattern:** Monotonic Increasing Stack + Trailing `0` Sentinel (`width = st.empty() ? i : i - st.top() - 1`). Simultaneously resolves both `prevSmaller` and `nextSmaller` boundaries.
