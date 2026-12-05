---
title: Trapping Rain Water – LeetCode 42 (Hard)
order: 6
subsection: DSA
---

# Trapping Rain Water – LeetCode 42 (Hard)

* **LeetCode Link:** [LeetCode 42 – Trapping Rain Water](https://leetcode.com/problems/trapping-rain-water/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B2 – Bounded Well / Monotonic Decreasing Stack
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Goldman Sachs, Uber

---

## 1. Problem Statement
Given `n` non-negative integers representing an **elevation map** where the width of each bar is `1`, **compute how much water it can trap after raining**.

### Examples
* **Example 1:** `height = [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]` $\rightarrow$ Output: **`6`**.
* **Example 2:** `height = [4, 2, 0, 3, 2, 5]` $\rightarrow$ Output: **`9`**.

---

## 2. Key Intuition: Trapping Water Layer-by-Layer via Monotonic Decreasing Stack

A **monotonically decreasing stack of bar indices** tracks descending bars that can act as **left walls** for future low valleys:
* When we encounter bar `i` with `height[i] > height[st.top()]`:
  * `bottomIdx = st.top(); st.pop();` (this bar is the **floor/trough** of a water basin).
  * If `st.empty()`, there is **no left wall** to hold water in—`break`!
  * Otherwise, `leftIdx = st.top()` is the **left wall**, and index `i` is the **right wall**:
    * Bounded water height = `min(height[leftIdx], height[i]) - height[bottomIdx]`.
    * Horizontal span between left wall and right wall = `i - leftIdx - 1`.
    * Trapped water in this horizontal slice = `(min(height[leftIdx], height[i]) - height[bottomIdx]) * (i - leftIdx - 1)`.
* Push `i` onto `st`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `height = [4, 2, 0, 3, 2, 5]`:
* `i = 0` (`4`): push `0`. Stack: `[0]`.
* `i = 1` (`2`): push `1`. Stack: `[0, 1]`.
* `i = 2` (`0`): push `2`. Stack: `[0, 1, 2]`.
* `i = 3` (`3`): `3 > height[2] (0)` $\to$ pop `2` (`floor = 0`), `left = 1` (`h = 2`), `right = 3` (`h = 3`):
  * `boundedH = min(2, 3) - 0 = 2`, `width = 3 - 1 - 1 = 1` $\to$ water `+= 2 * 1 = 2`.
  * Next top is `1` (`h = 2`), `3 > 2` $\to$ pop `1` (`floor = 2`), `left = 0` (`h = 4`), `right = 3` (`h = 3`):
  * `boundedH = min(4, 3) - 2 = 1`, `width = 3 - 0 - 1 = 2` $\to$ water `+= 1 * 2 = 2` (total `4`).
  * `4 >= 3` $\to$ stop popping; push `3`. Stack: `[0, 3]`.
* `i = 4` (`2`): push `4`. Stack: `[0, 3, 4]`.
* `i = 5` (`5`):
  * Pop `4` (`floor = 2`), `left = 3` (`h = 3`), `right = 5` (`h = 5`): `min(3, 5) - 2 = 1`, `width = 5 - 3 - 1 = 1` $\to$ water `+= 1` (total `5`).
  * Pop `3` (`floor = 3`), `left = 0` (`h = 4`), `right = 5` (`h = 5`): `min(4, 5) - 3 = 1`, `width = 5 - 0 - 1 = 4` $\to$ water `+= 4` (total `9`).
  * Pop `0` (`floor = 4`), stack now empty $\to$ `break`. Push `5`.
* Total trapped water = **`9`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
#include <algorithm>
using namespace std;

class Solution {
public:
    int trap(vector<int>& height) {
        int n = static_cast<int>(height.size());
        stack<int> st; // Monotonically decreasing stack of indices
        int trappedWater = 0;

        for (int i = 0; i < n; ++i) {
            while (!st.empty() && height[i] > height[st.top()]) {
                int bottomIdx = st.top();
                st.pop();

                if (st.empty()) {
                    break; // No left wall
                }

                int leftIdx = st.top();
                int boundedHeight = min(height[leftIdx], height[i]) - height[bottomIdx];
                int width = i - leftIdx - 1;
                trappedWater += boundedHeight * width;
            }
            st.push(i);
        }

        return trappedWater;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each bar index is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — stack holds at most $N$ indices.

## 6. Common Mistakes to Avoid

Forgetting if (st.empty()) break; after popping bottomIdx: Calling st.top() on an empty stack is undefined behavior.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you optimize space from $O(N)$ to $O(1)$?

**A:** Use two pointers left = 0, right = n - 1 with running leftMax and rightMax—always advance whichever side has height[left] < height[right], because its opposite side is guaranteed to have a wall at least as tall as leftMax / rightMax.
---
