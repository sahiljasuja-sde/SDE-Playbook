---
title: Contains Duplicate
order: 8
subsection: Hash Maps and Sets
difficulty: Easy
leetcode: https://leetcode.com/problems/contains-duplicate/
tags: [dsa, cpp, hashing, hash-set, array]
---

# LeetCode 217 — Contains Duplicate

**LeetCode:** [Contains Duplicate](https://leetcode.com/problems/contains-duplicate/)

## Problem

Given an integer array `nums`, return `true` if any value appears **at least twice** in the array, and return `false` if every element is distinct.

**Example:**
```text
Input:  nums = {1, 2, 3, 1}
Output: true
Explanation: 1 appears at indices 0 and 3.
```

---

## Optimal Approach: Early-Exit Hash Set Insertion

### 1. Core Intuition

Insert elements one by one into an `unordered_set<int> seen`. `seen.insert(x).second` returns `false` if `x` already exists in the set—allowing an immediate early return without scanning the rest of the array.

### 2. Optimal C++ Solution

```cpp
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {
        unordered_set<int> seen;
        seen.reserve(nums.size());

        for (int x : nums) {
            if (!seen.insert(x).second) {
                return true;
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 2, 3, 1}`

- **`x = 1`:** `seen.insert(1).second == true` $\rightarrow$ `seen = {1}`.
- **`x = 2`:** `seen.insert(2).second == true` $\rightarrow$ `seen = {1, 2}`.
- **`x = 3`:** `seen.insert(3).second == true` $\rightarrow$ `seen = {1, 2, 3}`.
- **`x = 1`:** `seen.insert(1).second == false` $\rightarrow$ immediately return `true`.

### 4. Why This Works

Checking `seen.insert(x).second` performs both the membership check and the insertion in a **single hash lookup**, avoiding double hashing (`count` followed by `insert`).

### 5. Important Edge Cases

- **Single-element array:** Loop runs once and returns `false`.
- **Negative numbers:** Handled identically by `std::hash<int>`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Single pass with $O(1)$ average hash set insertion and early exit on first duplicate. |
| **Space** | $O(n)$ | Stores up to `n` distinct integers when all elements are unique. |

> **Interview Pattern:** Single-Lookup Hash Set Insertion (`!seen.insert(x).second`). Idiomatic C++ way to detect duplicates in one hash probe instead of `if (seen.count(x)) ... seen.insert(x)`.
