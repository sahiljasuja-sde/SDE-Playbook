---
title: Top K Frequent Elements
order: 70
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/top-k-frequent-elements/
tags: [dsa, cpp, faang-160, heap, bucket-sort, hash-map, arrays]
---

# LeetCode 347 — Top K Frequent Elements

**LeetCode:** [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)

## Problem

Given an integer array `nums` and an integer `k`, return the **`k` most frequent elements** in any order. Your algorithm's time complexity must be better than $O(n \log n)$.

**Example:**
```text
Input:  nums = {1, 1, 1, 2, 2, 3}, k = 2
Output: {1, 2}
Explanation: Frequency-indexed buckets group values by occurrence count in [1..n] for linear-time extraction.
```

---

## Optimal Approach: Frequency-Indexed Bucket Sort ($O(n)$ Time)

### 1. Core Intuition

Every distinct value in an array of length $n$ appears at least `1` time and at most `n` times. Because frequency keys are bounded integers in `[1, n]`, we can bypass $O(n \log k)$ heap comparisons using **Bucket Sort**:
1. Count element frequencies in `unordered_map<int, int> freq`.
2. Allocate `vector<vector<int>> buckets(nums.size() + 1)` and append each `[val, count]` into `buckets[count]`.
3. Sweep `f` downward from `nums.size()` to `1`, collecting elements from `buckets[f]` until `res.size() == k`.

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> topKFrequent(vector<int>& nums, int k) {
        int n = static_cast<int>(nums.size());
        unordered_map<int, int> freq;
        freq.reserve(n);

        for (int num : nums) {
            ++freq[num];
        }

        vector<vector<int>> buckets(n + 1);
        for (const auto& [val, count] : freq) {
            buckets[count].push_back(val);
        }

        vector<int> res;
        res.reserve(k);
        for (int f = n; f >= 1 && static_cast<int>(res.size()) < k; --f) {
            for (int val : buckets[f]) {
                res.push_back(val);
                if (static_cast<int>(res.size()) == k) {
                    return res;
                }
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 2, 2, 3}`, `k = 2` (`n = 6`)

- `freq = {1: 3, 2: 2, 3: 1}`.
- `buckets`:
  - `buckets[3] = {1}`
  - `buckets[2] = {2}`
  - `buckets[1] = {3}`
- Descending sweep:
  - `f = 3`: pushes `1` (`res = {1}`).
  - `f = 2`: pushes `2` (`res = {1, 2}`, `res.size() == 2 == k` $\rightarrow$ returns `{1, 2}`).

**Final Output:** `{1, 2}`

### 4. Why This Works

Indexing directly by frequency `1..n` turns sorting into a linear scan over `buckets`, guaranteeing strict $O(n)$ worst-case time even when all $n$ elements are distinct.

### 5. Important Edge Cases & Follow-Ups

- **Single-element array (`nums = {1}, k = 1`):** `buckets[1] = {1}` returns `{1}` immediately.
- **Follow-up — Min-Heap alternative:** Maintain a size-`k` `priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>>` of `{count, val}` in $O(n \log k)$ time and $O(U + k)$ space (preferred when $k \ll U$ and streaming updates occur).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Counting frequencies, populating buckets, and scanning buckets each visit at most $n$ items. |
| **Space** | $O(n)$ | Hash map and `n + 1` buckets hold at most $n$ distinct keys total. |

> **Interview Pattern:** Bounded-Domain Bucket Sort (`buckets[freq].push_back(val)`). Whenever sort keys are integers bounded by array length $n$, bucket sort beats $O(n \log k)$ heaps in $O(n)$ time.
