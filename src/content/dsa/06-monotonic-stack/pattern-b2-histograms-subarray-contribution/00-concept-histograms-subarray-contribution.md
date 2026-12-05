---
title: Section B – Pattern B2: Histograms & Subarray Contribution — Concept Guide
order: 1
subsection: DSA
---

# Section B – Pattern B2: Histograms & Subarray Contribution — Concept Guide

* **Section:** Section B – Monotonic Stack
* **Pattern:** Pattern B2 – Histograms & Subarray Contribution
* **Priority:** **P1 – Must Do** (8 High-Yield Questions)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, ByteDance
* **Key Data Structure:** Monotonic Increasing Stack of Indices (`std::stack<int>`)

---

## 1. Core Concept & Intuition

Many histogram area and subarray-extrema problems ask you to evaluate **all subarrays or spans** where a given element `arr[i]` acts as the **limiting minimum or maximum**.

Instead of enumerating all $O(N^2)$ subarrays or rectangles:
1. **Find Nearest Smaller Boundaries (`PLE` and `NSE`):** Using a **monotonically increasing stack** (`arr[st.top()]` increases from bottom to top):
   * When `arr[i]` is **strictly smaller** than `arr[st.top()]`, index `i` is the **Next Smaller Element (`NSE`)** to the right of `poppedIdx`.
   * After popping `poppedIdx`, the new top of the stack (if non-empty) is the **Previous Smaller Element (`PLE`)** to the left of `poppedIdx`!
2. **Compute Span / Contribution in $O(1)$:**
   * All elements strictly inside `(PLE, NSE)` have values `>= arr[poppedIdx]`.
   * Thus `arr[poppedIdx]` remains valid across width `w = NSE - PLE - 1` (or `i` when the stack is empty).
   * For **Subarray Minimums**, `arr[idx]` is the minimum across `(idx - PLE) * (NSE - idx)` contiguous subarrays!

---

## 2. Standard C++ Template (Largest Rectangle in Histogram)
```cpp
#include <vector>
#include <stack>
#include <algorithm>
using namespace std;

int largestRectangle(vector<int> heights) {
    heights.push_back(0); // Sentinel bar of height 0 to flush remaining stack elements
    stack<int> st;        // Monotonically increasing stack of bar indices
    int maxArea = 0;

    for (int i = 0; i < static_cast<int>(heights.size()); ++i) {
        while (!st.empty() && heights[i] < heights[st.top()]) {
            int h = heights[st.top()];
            st.pop();
            int leftBoundary = st.empty() ? -1 : st.top();
            int width = i - leftBoundary - 1;
            maxArea = max(maxArea, h * width);
        }
        st.push(i);
    }

    return maxArea;
}

```

## 3. Master Problem Checklist (Pattern B2)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Largest Rectangle in Histogram | LC 84 | Hard | Monotonic increasing stack + sentinel 0 bar (h * width) |
| 2 | Maximal Rectangle | LC 85 | Hard | Row-by-row histogram height accumulation + LC 84 solver |
| 3 | Sum of Subarray Minimums | LC 907 | Medium | Contribution val * leftCount * rightCount (mind duplicate ties!) |
| 4 | Sum of Subarray Ranges | LC 2104 | Medium | $\sum \text{Subarray Max} - \sum \text{Subarray Min}$ |
| 5 | Trapping Rain Water | LC 42 | Hard | Monotonic decreasing stack for bounded water traps (or two pointers) |
| 6 | Maximum Subarray Min-Product | LC 1856 | Medium | Monotonic stack [left, right] span + prefix sum range query |
| 7 | Sum of Total Strength of Wizards | LC 2281 | Hard | Monotonic stack min-range + prefix-of-prefix sums8132 PatternLC 456MediumReverse scan + monotonic stack tracking largest valid nums[k] (2-element) |

## 4. Common Pitfalls & Interview Tips

Double-counting duplicate minimums in Subarray Minimums: Use > on one side and >= on the other (e.g., strict pop arr[i] < arr[st.top()] on the right, non-strict left boundary) so every subarray with tied minimum values is counted exact once.
---
