---
title: Largest Rectangle in Histogram – LeetCode 84 (Hard)
order: 2
subsection: DSA
---

# Largest Rectangle in Histogram – LeetCode 84 (Hard)

* **LeetCode Link:** [LeetCode 84 – Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Histograms
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, ByteDance

---

## 1. Problem Statement
Given an array of integers `heights` representing the histogram's bar height where the width of each bar is `1`, **return the area of the largest rectangle in the histogram**.

### Examples
* **Example 1:** `heights = [2, 1, 5, 6, 2, 3]` $\rightarrow$ Bars `5` (index 2) and `6` (index 3) form a rectangle of height `5` and width `2` $\implies$ area `5 * 2 = 10` $\rightarrow$ Output: **`10`**.
* **Example 2:** `heights = [2, 4]` $\rightarrow$ Output: **`4`** (height `4`, width `1`, or height `2`, width `2`).

---

## 2. Key Intuition: Every Maximal Rectangle Is Bottlenecked by Its Shortest Bar

Any axis-aligned rectangle inside the histogram has height equal to the **minimum bar height** inside its horizontal span `[L .. R]`.
Fixing bar `k` as the **minimum height** `h = heights[k]`:
* We can expand left as far as bars have height `>= h` (stopping at the **Previous Smaller Element** index `leftLimit` where `heights[leftLimit] < h`, or `-1` if none exists).
* We can expand right as far as bars have height `>= h` (stopping at the **Next Smaller Element** index `rightLimit` where `heights[rightLimit] < h`, or `n` if none exists).
* The maximum width for height `h` is `(rightLimit - 1) - (leftLimit + 1) + 1 = rightLimit - leftLimit - 1`.

Using a **monotonically increasing stack of indices**:
* When scanning index `i`, as soon as `heights[i] < heights[st.top()]`, index `i` is the **exact `rightLimit`** for `topIdx = st.top()`.
* Popping `topIdx` leaves the **exact `leftLimit`** at the new `st.top()` (or `-1` if `st.empty()`).
* Appending a sentinel bar of height `0` at the end flushes all remaining increasing bars automatically!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `heights = [2, 1, 5, 6, 2, 3]` (with sentinel `0` appended at index `6`):

| `i` | `h[i]` | Popped `idx` (`height`) | `leftLimit` | `width = i - leftLimit - 1` | Area | Stack After Push |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `0` | `2` | None | — | — | — | `[0]` |
| `1` | `1` | `0` (`2`) | `-1` | `1 - (-1) - 1 = 1` | `2 * 1 = 2` | `[1]` |
| `2` | `5` | None | — | — | — | `[1, 2]` |
| `3` | `6` | None | — | — | — | `[1, 2, 3]` |
| `4` | `2` | `3` (`6`) | `2` | `4 - 2 - 1 = 1` | `6 * 1 = 6` | `[1, 2, 4]` |
| `4` | `2` | `2` (`5`) | `1` | `4 - 1 - 1 = 2` | `5 * 2 = 10` | `[1, 2, 4]` |
| `5` | `3` | None | — | — | — | `[1, 2, 4, 5]` |
| `6` | `0` | `5` (`3`) | `4` | `6 - 4 - 1 = 1` | `3 * 1 = 3` | `[1, 2, 4, 6]` |
| `6` | `0` | `4` (`2`) | `1` | `6 - 1 - 1 = 4` | `2 * 4 = 8` | `[1, 2, 4, 6]` |
| `6` | `0` | `1` (`1`) | `-1` | `6 - (-1) - 1 = 6` | `1 * 6 = 6` | `[6]` |

Maximum area across all pops = **`10`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <algorithm>
using namespace std;

class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        heights.push_back(0); // Sentinel to pop any remaining bars at the end
        stack<int> st;        // Strictly increasing stack of bar indices
        int maxArea = 0;

        for (int i = 0; i < static_cast<int>(heights.size()); ++i) {
            while (!st.empty() && heights[i] < heights[st.top()]) {
                int barHeight = heights[st.top()];
                st.pop();

                int leftLimit = st.empty() ? -1 : st.top();
                int width = i - leftLimit - 1;
                maxArea = max(maxArea, barHeight * width);
            }
            st.push(i);
        }

        heights.pop_back(); // Restore input vector cleanliness
        return maxArea;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each of the $N + 1$ bars is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — stack holds at most $N + 1$ indices.

## 6. Common Mistakes to Avoid

- **Computing width = i - st.top() instead of i - leftLimit - 1:** st.top() is the previous smaller bar (outside the rectangle), so the span of bars >= barHeight runs from leftLimit + 1 to i - 1, giving width i - left
- **Limit - 1.

Forgetting a post-loop flush or sentinel 0:** Bars remaining on the stack at i == n extend all the way to index n - 1 (rightLimit = n).

## 7. Interview Follow-Ups & Q&A

**Q:** How does this problem extend to a 2D binary matrix?

**A:** LeetCode 85 (Maximal Rectangle) treats each row r as the base of a histogram where column c's height is the number of consecutive '1's ending at row r, running this exact $O(C)$ histogram solver on every row in $O(R \cdot C)$ total time

---
