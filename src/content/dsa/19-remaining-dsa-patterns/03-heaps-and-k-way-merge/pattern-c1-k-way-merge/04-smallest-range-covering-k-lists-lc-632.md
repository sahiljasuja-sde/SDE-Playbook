---
title: Smallest Range Covering Elements from K Lists – LeetCode 632 (Hard)
order: 5
subsection: DSA
---

# Smallest Range Covering Elements from K Lists – LeetCode 632 (Hard)

* **LeetCode Link:** [LeetCode 632 – Smallest Range Covering Elements from K Lists](https://leetcode.com/problems/smallest-range-covering-elements-from-k-lists/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – Min-Heap + Running Max Range
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg

---

## 1. Problem Statement
You have `k` lists of sorted integers in **non-decreasing order**. Find the **smallest range `[a, b]`** that includes **at least one number from each of the `k` lists**.

We define the range `[a, b]` (where `a <= b`) to be smaller than range `[c, d]` if:
* `b - a < d - c`, **or**
* `b - a == d - c` and `a < c` (tie-break by **smaller left endpoint `a`**).

### Examples
* **Example 1:** `nums = [[4,10,15,24,26],[0,9,12,20],[5,18,22,30]]` $\rightarrow$ Output: **`[20, 24]`** (contains `24` from list 0, `20` from list 1, `22` from list 2; span `24 - 20 = 4`).

---

## 2. Key Intuition: Track Current `min` via Min-Heap and Current `max` Explicitly

Suppose we hold **one active element** from each of the `k` lists:
* Let `curMin` be the smallest among the `k` active elements (always at `minHeap.top()`).
* Let `curMax` be the largest among the `k` active elements (tracked explicitly as we push initial elements and advance).
* The current window containing at least one element from every list is **`[curMin, curMax]`** of length `curMax - curMin`!

To shrink the range `[curMin, curMax]`, we **must increase `curMin`** (raising `curMax` can only widen the range). So we:
1. Pop `curMin` from `listIdx` at `elemIdx`.
2. Check if `curMax - curMin` improves upon `bestRangeEnd - bestRangeStart` (using strict `<` so ties keep the smaller `a`).
3. If `elemIdx + 1 == nums[listIdx].size()`, **list `listIdx` is exhausted**—no future window can include an element from `listIdx`, so **`break` immediately**!
4. Otherwise push `nextVal = nums[listIdx][elemIdx + 1]`, advance `curMax = max(curMax, nextVal)`, and repeat.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `[[4,10,15,24,26],[0,9,12,20],[5,18,22,30]]`:
* Initial active set: `4` (L0), `0` (L1), `5` (L2) $\implies$ `curMin = 0, curMax = 5`, range `[0, 5]` (len 5).
* Pop `0` (L1) $\to$ push `9` (L1), `curMax = max(5, 9) = 9`. Active: `4, 9, 5` $\implies$ `[4, 9]` (len 5; `4 < 0`? no, keep `[0, 5]`).
* Pop `4` (L0) $\to$ push `10` (L0), `curMax = 10` $\implies$ `[5, 10]` (len 5).
* Pop `5` (L2) $\to$ push `18` (L2), `curMax = 18` $\implies$ `[9, 18]` (len 9).
* ...continuing until L1 hits `20` and L0 hits `24` $\to$ **`[20, 24]`** (len 4) is found, and when `20` (L1) is popped, L1 has no more elements so we stop!

---

## 4. C++ Solution ($O(N \log k)$ Time, $O(k)$ Space)

```cpp
#include <vector>
#include <queue>
#include <algorithm>
#include <limits>
using namespace std;

class Solution {
private:
    struct Elem {
        int val;
        int listIdx;
        int elemIdx;

        bool operator>(const Elem& other) const {
            return val > other.val;
        }
    };

public:
    vector<int> smallestRange(vector<vector<int>>& nums) {
        int k = static_cast<int>(nums.size());
        priority_queue<Elem, vector<Elem>, greater<Elem>> minHeap;

        int curMax = numeric_limits<int>::min();
        for (int i = 0; i < k; ++i) {
            int firstVal = nums[i][0];
            minHeap.push({firstVal, i, 0});
            curMax = max(curMax, firstVal);
        }

        long long bestStart = minHeap.top().val;
        long long bestEnd = curMax;

        while (!minHeap.empty()) {
            Elem cur = minHeap.top();
            minHeap.pop();

            long long curStart = cur.val;
            long long curEnd = curMax;

            if ((curEnd - curStart < bestEnd - bestStart) ||
                (curEnd - curStart == bestEnd - bestStart && curStart < bestStart)) {
                bestStart = curStart;
                bestEnd = curEnd;
            }

            // Once any list runs out, we can no longer cover all `k` lists
            if (cur.elemIdx + 1 >= static_cast<int>(nums[cur.listIdx].size())) {
                break;
            }

            int nextVal = nums[cur.listIdx][cur.elemIdx + 1];
            minHeap.push({nextVal, cur.listIdx, cur.elemIdx + 1});
            curMax = max(curMax, nextVal);
        }

        return {static_cast<int>(bestStart), static_cast<int>(bestEnd)};
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log k)$ where $N$ is the total count of elements across all k lists — each element is pushed at most once into a heap of size k.

**Space Complexity:** $O(k)$ for the min-heap.

## 6. Common Mistakes to Avoid

- **Forgetting to stop (break) when a list is exhausted:** If a list has no next element, you cannot replace its popped element while keeping coverage across all k lists
- **Using <= instead of < on curEnd - curStart <= bestEnd - bestStart:** Overwrites a smaller bestStart tie when range lengths are equal.

## 7. Interview Follow-Ups & Q&A

**Q:** Why can't we use a maxHeap to find curMax in $O(\log k)$ instead of just an int curMax variable?

**A:** Because we only ever need the maximum across the active set (never popping the maximum to advance it—we only advance the minimum!), an int curMax updated on each push runs in $O(1)$ time

---

Reply **`next`** for the next batch of **Heaps / K-Way Merge** guides (**Ugly Number II (LC 264)**, **Super Ugly Number (LC 313)**, and **Pattern C2: Top-K / Frequency / Median Heaps**)!
