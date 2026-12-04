---
title: Group Anagrams
order: 21
subsection: Frequency Counting and Anagrams
difficulty: Medium
leetcode: https://leetcode.com/problems/group-anagrams/
tags: [dsa, cpp, hashing, canonical-key, string]
---

# LeetCode 49 — Group Anagrams

**LeetCode:** [Group Anagrams](https://leetcode.com/problems/group-anagrams/)

## Problem

Given an array of strings `strs`, group the **anagrams** together. You can return the answer in **any order**.

**Example:**
```text
Input:  strs = {"eat", "tea", "tan", "ate", "nat", "bat"}
Output: {{"bat"}, {"nat", "tan"}, {"ate", "eat", "tea"}}
Explanation: Strings sharing the exact same sorted character multiset map to the same hash bucket.
```

---

## Optimal Approach: Canonical Key Hash Map (`unordered_map<string, vector<string>>`)

### 1. Core Intuition

Two strings belong to the same anagram equivalence class **if and only if they produce the same canonical signature**:
- **Sorted-String Key ($O(K \log K)$ per word):** Sorting a copy of `s` turns `"eat"`, `"tea"`, and `"ate"` all into `"aet"`.
- **Frequency-Encoded Key ($O(K)$ per word for long strings):** Count character frequencies in `array<int, 26>` and serialize as `#c0#c1...#c25`.

Insert each original string `s` into `groups[key]` and move each bucket into the final result vector.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<string>> groupAnagrams(vector<string>& strs) {
        unordered_map<string, vector<string>> groups;
        groups.reserve(strs.size());

        for (string& s : strs) {
            string key = s;
            sort(key.begin(), key.end());
            groups[key].push_back(std::move(s));
        }

        vector<vector<string>> result;
        result.reserve(groups.size());
        for (auto& [key, bucket] : groups) {
            result.push_back(std::move(bucket));
        }

        return result;
    }
};
```

### 3. Detailed Dry Run

**Input:** `strs = {"eat", "tea", "tan", "ate", "nat", "bat"}`

- `"eat"` $\rightarrow$ key `"aet"` $\rightarrow$ `groups["aet"] = {"eat"}`.
- `"tea"` $\rightarrow$ key `"aet"` $\rightarrow$ `groups["aet"] = {"eat", "tea"}`.
- `"tan"` $\rightarrow$ key `"ant"` $\rightarrow$ `groups["ant"] = {"tan"}`.
- `"ate"` $\rightarrow$ key `"aet"` $\rightarrow$ `groups["aet"] = {"eat", "tea", "ate"}`.
- `"nat"` $\rightarrow$ key `"ant"` $\rightarrow$ `groups["ant"] = {"tan", "nat"}`.
- `"bat"` $\rightarrow$ key `"abt"` $\rightarrow$ `groups["abt"] = {"bat"}`.

**Final Output:** `{{"abt": "bat"}, {"ant": "tan", "nat"}, {"aet": "eat", "tea", "ate"}}`

### 4. Why This Works

Sorting induces a canonical representative for every anagram permutation class, reducing equivalence-class partitioning to $O(1)$ average hash map bucket insertion.

### 5. Important Edge Cases

- **Empty strings (`{"", ""}`):** Both sort to `""` and group together into `{{"", ""}}`.
- **Move semantics (`std::move`):** Moving strings into buckets and buckets into `result` avoids deep-copying string heap buffers.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot K \log K)$ | Sorting $N$ strings of max length $K$ (or $O(N \cdot K)$ using a 26-count serialized key). |
| **Space** | $O(N \cdot K)$ | Stores all $N$ strings of length $K$ across the hash map buckets. |

> **Interview Pattern:** Canonical Equivalence Key Hashing. Whenever asked to group objects that are equivalent under a transformation (anagrams, cyclic shifts, isomorphic patterns), map each object to a unique canonical string key.
