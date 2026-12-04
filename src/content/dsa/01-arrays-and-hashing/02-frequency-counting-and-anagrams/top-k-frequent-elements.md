---
title: Top K Frequent Elements
order: 12
subsection: Frequency Counting and Anagrams
difficulty: Medium
leetcode: https://leetcode.com/problems/top-k-frequent-elements/
tags: [dsa, cpp, hashing, bucket-sort, heap]
---

# LeetCode 347 — Top K Frequent Elements

**LeetCode:** [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)

## Problem

Given an integer array `nums` and an integer `k`, return the `k` most frequent elements. You may return the answer in **any order**. Your algorithm's time complexity must be better than $O(n \log n)$.

**Example:**
```text
Input:  nums = {1, 1, 1, 2, 2, 3}, k = 2
Output: {1, 2}
Explanation: 1 appears 3 times and 2 appears 2 times; both are the top 2 most frequent elements.
```

---

## Optimal Approach: Frequency Hash Map + Frequency Bucket Sort ($O(n)$ Time)

### 1. Core Intuition

A min-heap of size `k` takes $O(n \log k)$ time. Because any element's frequency in an array of length `n` is bounded by `[1, n]`, we can achieve **$O(n)$ linear time** using **Bucket Sort indexed by frequency**:
1. Count occurrences of every distinct number in `unordered_map<int, int> freq`.
2. Create `vector<vector<int>> buckets(n + 1)` where `buckets[f]` stores all numbers that appeared `f` times.
3. Walk `f` downward from `n` to `1`, collecting elements from `buckets[f]` until `res.size() == k`.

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

        for (int x : nums) {
            ++freq[x];
        }

        // buckets[f] holds all numbers with exact frequency f (1 <= f <= n)
        vector<vector<int>> buckets(n + 1);
        for (const auto& [val, count] : freq) {
            buckets[count].push_back(val);
        }

        vector<int> res;
        res.reserve(k);

        for (int f = n; f >= 1 && static_cast<int>(res.size()) < k; --f) {
            for (int val : buckets[f]) {
                res.push_back(val);
                if (static_cast<int>(res.size()) == k) break;
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 1, 1, 2, 2, 3}`, `k = 2` (`n = 6`)

1. **`freq` map:** `{1: 3, 2: 2, 3: 1}`.
2. **`buckets` (`0..6`):**
   - `buckets[1] = {3}`
   - `buckets[2] = {2}`
   - `buckets[3] = {1}`
   - `buckets[4..6] = {}`
3. **Reverse scan (`f = 6` down to `1`):**
   - `f = 3`: push `1` (`res = {1}`).
   - `f = 2`: push `2` (`res = {1, 2}`, `res.size() == 2 == k` $\rightarrow$ stop).

**Final Output:** `{1, 2}`

### 4. Why This Works

Since frequencies are integers in `[1, n]`, indexing buckets directly by frequency sorts all distinct elements by multiplicity without comparison sorting.

### 5. Important Edge Cases

- **All elements unique (`k == n`):** Every element sits in `buckets[1]`, returning all `n` elements in $O(n)$ time.
- **Negative values in `nums`:** `freq` keys can be negative, while bucket indices `count` are always positive (`1 <= count <= n`).

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Counting, bucketing, and scanning each run in linear time (beats $O(n \log k)$ heap). |
| **Space** | $O(n)$ | `freq` map and `buckets` together store at most $O(n)$ integers. |

> **Interview Pattern:** Frequency Bucket Sort (`buckets[freq].push_back(val)`). Whenever sorting items by frequency/count bounded by $N$, bucket-index by frequency for guaranteed $O(n)$ runtime.
