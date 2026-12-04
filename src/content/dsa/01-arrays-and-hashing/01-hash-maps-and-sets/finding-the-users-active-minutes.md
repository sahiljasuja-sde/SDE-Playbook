---
title: Finding the Users Active Minutes
order: 35
subsection: Hash Maps and Sets
difficulty: Medium
leetcode: https://leetcode.com/problems/finding-the-users-active-minutes/
tags: [dsa, cpp, hashing, hash-map, hash-set]
---

# LeetCode 1817 — Finding the Users Active Minutes

**LeetCode:** [Finding the Users Active Minutes](https://leetcode.com/problems/finding-the-users-active-minutes/)

## Problem

You are given `logs`, where `logs[i] = {ID_i, time_i}` indicates that user `ID_i` performed an action at minute `time_i`. Multiple actions by the same user during the **same minute** count only **once** toward that user's **Users Active Minutes (UAM)**.

Return a **1-indexed** array `answer` of size `k` such that `answer[j]` (`1 <= j <= k`) is the number of users whose UAM equals `j`.

**Example:**
```text
Input:  logs = {{0, 5}, {1, 2}, {0, 2}, {0, 5}, {1, 3}}, k = 5
Output: {0, 2, 0, 0, 0}
Explanation: User 0 was active at minutes {2, 5} (UAM = 2); User 1 was active at {2, 3} (UAM = 2). Two users have UAM = 2.
```

---

## Optimal Approach: Nested Hash Map to Hash Set (`user_id -> set<minute>`)

### 1. Core Intuition

1. Group action timestamps per user inside `unordered_map<int, unordered_set<int>> userMinutes` so duplicate `(user_id, minute)` logs are automatically deduplicated.
2. Allocate `vector<int> answer(k, 0)`.
3. For each user entry `[id, minutes]`, let `uam = minutes.size()`. If `1 <= uam <= k`, increment `++answer[uam - 1]` (converting 1-based UAM `j` to 0-based index `j - 1`).

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findingUsersActiveMinutes(vector<vector<int>>& logs, int k) {
        unordered_map<int, unordered_set<int>> userMinutes;
        userMinutes.reserve(logs.size());

        for (const auto& entry : logs) {
            userMinutes[entry[0]].insert(entry[1]);
        }

        vector<int> answer(k, 0);
        for (const auto& [userId, minutes] : userMinutes) {
            int uam = static_cast<int>(minutes.size());
            if (uam >= 1 && uam <= k) {
                ++answer[uam - 1];
            }
        }

        return answer;
    }
};
```

### 3. Detailed Dry Run

**Input:** `logs = {{0, 5}, {1, 2}, {0, 2}, {0, 5}, {1, 3}}`, `k = 5`

1. **Deduplicate per user:**
   - `userMinutes[0] = {5, 2}` $\rightarrow$ `uam = 2`.
   - `userMinutes[1] = {2, 3}` $\rightarrow$ `uam = 2`.
2. **Histogram (`answer` of size 5):**
   - User `0`: `++answer[2 - 1]` (`answer[1] = 1`).
   - User `1`: `++answer[2 - 1]` (`answer[1] = 2`).

**Final Output:** `{0, 2, 0, 0, 0}`

### 4. Why This Works

Composing `unordered_map<Key, unordered_set<Event>>` enforces per-entity uniqueness in $O(1)$ average time per log record before aggregating into the frequency histogram.

### 5. Important Edge Cases

- **1-indexed output mapping:** UAM `1` maps to `answer[0]`, and UAM `k` maps to `answer[k - 1]`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N + k)$ | $O(N)$ log insertions across $N$ entries plus $O(\text{users} + k)$ aggregation. |
| **Space** | $O(N)$ | Stores at most $N$ unique `(userId, minute)` pairs across the hash sets. |

> **Interview Pattern:** Entity-to-Unique-Event Aggregation (`unordered_map<ID, unordered_set<Event>>`). Whenever counting distinct events per user/entity from raw logs, nest an `unordered_set` inside an `unordered_map`.
