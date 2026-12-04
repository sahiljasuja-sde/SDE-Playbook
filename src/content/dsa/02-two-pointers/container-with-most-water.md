---
title: Container With Most Water
order: 5
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, greedy]
---

# LeetCode 11 — Container With Most Water

**LeetCode:** [#11 Container With Most Water](https://leetcode.com/problems/container-with-most-water/) · Medium

## Problem

You are given an integer array `height` of length `n`. There are `n` vertical lines drawn such that the two endpoints of the `i`-th line are `(i, 0)` and `(i, height[i])`. Find two lines that together with the x-axis form a container that holds the most water, and return the maximum amount of water a container can store.

**Example:**
```text
Input:  height = {1, 8, 6, 2, 5, 4, 8, 3, 7}
Output: 49
Explanation: Lines at index 1 (height 8) and index 8 (height 7) form a container of width 7 and height min(8, 7) = 7, giving area 7 * 7 = 49.
```

---

## Optimal Approach: Greedy Boundary Two Pointers

### 1. Core Intuition

For any two lines at indices `left` and `right` ($left &lt; right$), the container area is:
$$\text{Area}(left, right) = \min(height[left], height[right]) \times (right - left)$$

Start with the maximum possible width (`left = 0`, `right = n - 1`). To potentially beat the current area as width decreases by $1$ on each step, the limiting height $\min(height[left], height[right])$ **must increase**.
- Moving the **taller** line inward can never increase $\min(height[left], height[right])$ (it remains capped by the shorter line) while strictly shrinking width.
- Therefore, we always advance the pointer at the **shorter** line.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {
        int left = 0;
        int right = static_cast<int>(height.size()) - 1;
        int best = 0;

        while (left < right) {
            int width = right - left;
            int h = min(height[left], height[right]);
            best = max(best, width * h);

            // Discard the shorter boundary since it bottlenecks the current pair
            if (height[left] < height[right]) {
                ++left;
            } else {
                --right;
            }
        }

        return best;
    }
};
```

### 3. Detailed Dry Run

**Input:** `height = {1, 8, 6, 2, 5, 4, 8, 3, 7}`  
**Initially:** `left = 0`, `right = 8`, `best = 0`

- **Step 1:** `left = 0 (1)`, `right = 8 (7)` $\rightarrow$ `area = min(1, 7) * 8 = 8`, `best = 8`. Since `1 < 7`, `++left`.
- **Step 2:** `left = 1 (8)`, `right = 8 (7)` $\rightarrow$ `area = min(8, 7) * 7 = 49`, `best = 49`. Since `7 < 8`, `--right`.
- **Step 3:** `left = 1 (8)`, `right = 7 (3)` $\rightarrow$ `area = min(8, 3) * 6 = 18`, `best = 49`. Since `3 < 8`, `--right`.
- **Step 4:** `left = 1 (8)`, `right = 6 (8)` $\rightarrow$ `area = min(8, 8) * 5 = 40`, `best = 49`. Equal heights $\rightarrow$ `--right`.
- **Steps 5–8:** Width shrinks from `4` down to `1` with height $\le 8$, yielding areas $\le 32$. Loop ends when `left == right`.

**Final Output:** `49`

### 4. Why This Works

Suppose `height[left] <= height[right]`. For every intermediate index $k$ with $left &lt; k &lt; right$:
$$\text{Area}(left, k) = \min(height[left], height[k]) \times (k - left) \le height[left] \times (right - left) = \text{Area}(left, right)$$
Every unvisited pair anchored at `left` is provably smaller than or equal to the pair we just evaluated, so eliminating `left` preserves the global optimum.

### 5. Important Edge Cases

- **Equal heights:** `height = {5, 5, 5, 5}` $\rightarrow$ first pair gives `5 * 3 = 15`; moving either pointer when equal is safe because neither endpoint can form a strictly larger container with an interior line.
- **Zero heights:** `height = {0, 0}` $\rightarrow$ returns `0`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each iteration moves either `left` or `right` inward by 1, terminating in $n - 1$ steps. |
| **Space** | $O(1)$ | Only scalar integers (`left`, `right`, `best`) are used. |

&gt; **Interview Pattern:** Greedy Boundary Elimination. When a two-variable objective is bottlenecked by $\min(f(left), f(right))$ and shrinks with distance, always advance the weaker boundary.
