---
title: Top K Frequent Elements – LeetCode 347 (Medium)
order: 2
subsection: DSA
---

# Top K Frequent Elements – LeetCode 347 (Medium)

* **LeetCode Link:** [LeetCode 347 – Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Frequency Map + Bounded Min-Heap
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, TikTok, Uber

---

## 1. Problem Statement
Given an integer array `nums` and an integer `k`, **return the `k` most frequent elements**. You may return the answer in **any order**.

Your algorithm's time complexity must be **better than $O(N \log N)$**, where `n` is the array's size.

### Examples
* **Example 1:** `nums = [1, 1, 1, 2, 2, 3], k = 2` $\rightarrow$ Output: `[1, 2]` (or `[2, 1]`).
* **Example 2:** `nums = [1], k = 1` $\rightarrow$ Output: `[1]`.

---

## 2. Key Intuition: Count Frequencies + Keep Top `k` in a Min-Heap of Size `k`

1. Count the frequency of every element in `nums` using `unordered_map<int, int> freq`.
2. Push `{count, val}` pairs into a **min-heap** (`greater<pair<int, int>>`):
   * Whenever `minHeap.size() > k`, pop `minHeap.top()`—which is the element with the **smallest frequency** among the current `k + 1` entries.
3. After scanning all distinct elements, the `k` pairs remaining in `minHeap` are the **`k` most frequent elements**!
   * Total cost is **$O(N + U \log k)$** where $U \le N$ is the number of distinct elements—strictly faster than $O(N \log N)$ when $k$ is small.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `nums = [1, 1, 1, 2, 2, 3], k = 2`:
1. Frequencies: `1 -> 3`, `2 -> 2`, `3 -> 1`.
2. Push `{3, 1}` $\to$ heap size `1` (`[{3, 1}]`).
3. Push `{2, 2}` $\to$ heap size `2` (`[{2, 2}, {3, 1}]`).
4. Push `{1, 3}` $\to$ heap size `3 > 2` $\to$ pop `{1, 3}` (smallest frequency)! Heap has `[{2, 2}, {3, 1}]`.
5. Extract values: **`[2, 1]`** (or `[1, 2]`).

---

## 4. C++ Solution ($O(N + U \log k)$ Time, $O(U)$ Space)

```cpp
#include <vector>
#include <unordered_map>
#include <queue>
#include <utility>
using namespace std;

class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        unordered_map<int, int> freq;
        freq.reserve(nums.size());
        for (int num : nums) {
            ++freq[num];
        }

        // Min-heap of {frequency, value} keeping at most `k` highest-frequency elements
        priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> minHeap;

        for (const auto& [val, count] : freq) {
            minHeap.push({count, val});
            if (static_cast<int>(minHeap.size()) > k) {
                minHeap.pop();
            }
        }

        vector<int> ans;
        ans.reserve(k);
        while (!minHeap.empty()) {
            ans.push_back(minHeap.top().second);
            minHeap.pop();
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N + U \log k)$ where $U$ is the number of unique elements ($U \le N$) — satisfies better than $O(N \log N)$ whenever $k < N$.

**Space Complexity:** $O(U)$ for freq and at most $O(k)$ for minHeap.

## 6. Common Mistakes to Avoid

Ordering pair<int, int> as {val, count} instead of {count, val}: pair comparison compares .first first, so .first must be the frequency count.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you solve this in strict $O(N)$ worst-case time?

**A:** Use bucket sort where index f (1 <= f <= n) stores all numbers with frequency f, then iterate f from n down to 1 collecting elements until k items are gathered.
---
