---
title: Section B – Pattern B3: Monotonic Deque & Sliding Window — Concept Guide
order: 1
subsection: DSA
---

# Section B – Pattern B3: Monotonic Deque & Sliding Window — Concept Guide

* **Section:** Section B – Monotonic Stack
* **Pattern:** Pattern B3 – Monotonic Deque & Sliding Window
* **Priority:** **P1 – Must Do** (2 Core Problems + Generalizations)
* **Target Companies:** Amazon, Google, Meta, Microsoft, Apple, Bloomberg, ByteDance
* **Key Data Structure:** `std::deque<int>` storing **indices** in monotonic order of values

---

## 1. Core Concept & Intuition

A **monotonic stack** only pushes and pops from **one end** (`back()`), which works well when older elements expire globally or when we only care about future elements.

In a **sliding window** `[L .. R]` of fixed size `k` (or variable window bounded by `max - min <= limit`):
* Elements can **expire from the front** (`front()`) as the window slides forward (`front() <= i - k`).
* Elements that can **never again be the maximum** (because a newer, larger element arrived later at index `i > dq.back()` with `nums[i] >= nums[dq.back()]`) are **popped from the back** (`back()`).

Using a **`std::deque<int>` of indices** gives **$O(1)$** access and removal at **both** ends (`pop_front()`, `pop_back()`, `push_back()`, `front()`, `back()`), achieving **$O(N)$ amortized time** across the entire array!

---

## 2. Standard C++ Template (Sliding Window Maximum — Size `k`)
```cpp
#include <vector>
#include <deque>
using namespace std;

vector<int> slidingWindowMax(const vector<int>& nums, int k) {
    deque<int> dq; // Decreasing values; stores indices
    vector<int> ans;
    ans.reserve(nums.size());

    for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
        // 1. Evict indices outside current window `[i - k + 1 .. i]`
        while (!dq.empty() && dq.front() <= i - k) {
            dq.pop_front();
        }

        // 2. Maintain decreasing value order from front to back
        while (!dq.empty() && nums[i] >= nums[dq.back()]) {
            dq.pop_back();
        }

        dq.push_back(i);

        // 3. Record window max once first full window of size `k` is formed
        if (i >= k - 1) {
            ans.push_back(nums[dq.front()]);
        }
    }

    return ans;
}

```

## 3. Master Problem Checklist (Pattern B3)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Sliding Window Maximum | LC 239 | Hard | Monotonic decreasing deque of indices + i - k front eviction |
| 2 | Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit | LC 1438 | Medium | Two deques (maxDq decreasing, minDq increasing) + sliding window left shrink |

## 4. Common Pitfalls & Interview Tips

- **Storing values instead of indices in dq:** Without indices, you cannot tell whether dq.front() has scrolled out of the window [i - k + 1 .. i]
- **Using if instead of while when evicting from the front:** Always use while (!dq.empty() && dq.front() <= i - k) for safety

---
