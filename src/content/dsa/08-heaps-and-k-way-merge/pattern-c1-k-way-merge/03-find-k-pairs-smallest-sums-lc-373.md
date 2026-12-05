---
title: Find K Pairs with Smallest Sums – LeetCode 373 (Medium)
order: 4
subsection: DSA
---

# Find K Pairs with Smallest Sums – LeetCode 373 (Medium)

* **LeetCode Link:** [LeetCode 373 – Find K Pairs with Smallest Sums](https://leetcode.com/problems/find-k-pairs-with-smallest-sums/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – Sorted Matrix / K-List Pair Frontier
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg

---

## 1. Problem Statement
You are given two integer arrays `nums1` and `nums2` **sorted in non-decreasing order** and an integer `k`.

Define a pair `(u, v)` which consists of one element from `nums1` and one element from `nums2`.

Return the **`k` pairs `(u_1, v_1), (u_2, v_2), ..., (u_k, v_k)` with the smallest sums** (or fewer if `nums1.length * nums2.length < k`).

### Examples
* **Example 1:** `nums1 = [1, 7, 11], nums2 = [2, 4, 6], k = 3` $\rightarrow$ Output: `[[1, 2], [1, 4], [1, 6]]` (sums `3, 5, 7`).
* **Example 2:** `nums1 = [1, 1, 2], nums2 = [1, 2, 3], k = 2` $\rightarrow$ Output: `[[1, 1], [1, 1]]`.

---

## 2. Key Intuition: `M` Sorted Streams `(nums1[i] + nums2[j])` Without Duplicate Visits

Think of each `i` (`0 <= i < min(m, k)`) as defining a sorted stream of sums:
$$\text{stream}_i = \bigl[\, \text{nums1}[i] + \text{nums2}[0], \; \text{nums1}[i] + \text{nums2}[1], \; \text{nums1}[i] + \text{nums2}[2], \; \dots \,\bigr]$$

Because `nums2` is sorted, each `stream_i` is **already sorted**!
1. Seed the min-heap with `(nums1[i] + nums2[0], i, 0)` for `i = 0 .. min(m, k) - 1`.
2. Pop `k` times (or until heap is empty):
   * Pop `(sum, i, j)` and record `{nums1[i], nums2[j]}`.
   * If `j + 1 < n`, push `(nums1[i] + nums2[j + 1], i, j + 1)`.

Because each `stream_i` advances **only along `j -> j + 1`**, every `(i, j)` pair is reached via a **unique** path—no `visited` set needed!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums1 = [1, 7, 11], nums2 = [2, 4, 6], k = 3`:
1. Seed `(3, i=0, j=0)`, `(9, i=1, j=0)`, `(13, i=2, j=0)`.
2. Pop `(3, 0, 0)` $\to$ add `[1, 2]`, push `(5, 0, 1)`.
3. Pop `(5, 0, 1)` $\to$ add `[1, 4]`, push `(7, 0, 2)`.
4. Pop `(7, 0, 2)` $\to$ add `[1, 6]`, `j + 1 == 3 == n` (stop advancing stream 0).
5. Collected `3` pairs: **`[[1, 2], [1, 4], [1, 6]]`**.

---

## 4. C++ Solution ($O(k \log(\min(m, k)))$ Time, $O(\min(m, k))$ Space)

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
private:
    struct PairSum {
        long long sum;
        int i;
        int j;

        bool operator>(const PairSum& other) const {
            return sum > other.sum;
        }
    };

public:
    vector<vector<int>> kSmallestPairs(vector<int>& nums1, vector<int>& nums2, int k) {
        vector<vector<int>> ans;
        if (nums1.empty() || nums2.empty() || k <= 0) {
            return ans;
        }

        int m = static_cast<int>(nums1.size());
        int n = static_cast<int>(nums2.size());

        priority_queue<PairSum, vector<PairSum>, greater<PairSum>> minHeap;
        int limit = min(m, k);
        for (int i = 0; i < limit; ++i) {
            minHeap.push({static_cast<long long>(nums1[i]) + nums2[0], i, 0});
        }

        while (!minHeap.empty() && static_cast<int>(ans.size()) < k) {
            PairSum cur = minHeap.top();
            minHeap.pop();

            ans.push_back({nums1[cur.i], nums2[cur.j]});

            if (cur.j + 1 < n) {
                minHeap.push({static_cast<long long>(nums1[cur.i]) + nums2[cur.j + 1], cur.i, cur.j + 1});
            }
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(k \log(\min(m, k)))$ — heap size never exceeds min(m, k), and at most k elements are popped.

**Space Complexity:** $O(\min(m, k))$ for the min-heap (excluding output ans).

## 6. Common Mistakes to Avoid

Pushing both (i + 1, j) and (i, j + 1) without deduplication: Causes duplicate (i + 1, j + 1) pairs unless guarded by a hash set.

## 7. Interview Follow-Ups & Q&A

**Q:** Why do we only need to seed i up to min(m, k) - 1?

**A:** Because nums1 and nums2 are non-decreasing, any pair with i >= k has nums1[i] >= nums1[k - 1] and would be preceded by at least k pairs starting from smaller i or j if k pairs exist.
---
