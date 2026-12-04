---
title: Time Based Key-Value Store
order: 65
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/time-based-key-value-store/
tags: [dsa, cpp, hashing, binary-search, design]
---

# LeetCode 981 — Time Based Key-Value Store

**LeetCode:** [Time Based Key-Value Store](https://leetcode.com/problems/time-based-key-value-store/)

## Problem

Design a time-based key-value data structure `TimeMap`:
- `set(string key, string value, int timestamp)`: Stores `key` with `value` at `timestamp`. All `set` calls have **strictly increasing** `timestamp`s.
- `get(string key, int timestamp)`: Returns a value previously set for `key` with the largest `timestamp_prev <= timestamp`, or `""` if none exists.

**Example:**
```text
Input:  set("foo", "bar", 1), get("foo", 1), get("foo", 3), set("foo", "bar2", 4), get("foo", 4), get("foo", 5)
Output: "bar", "bar", "bar2", "bar2"
```

---

## Optimal Approach: `unordered_map<string, vector<pair<int, string>>>` + `upper_bound`

### 1. Core Intuition

Because `timestamp`s in `set` are guaranteed to be **strictly increasing**, appending `{timestamp, value}` via `emplace_back` automatically maintains a **sorted vector** per key in $O(1)$ amortized time—no balanced tree overhead required!

For `get(key, timestamp)`:
1. Look up `vec = store[key]` in $O(1)$ average time.
2. Find the first entry with `entry.first > timestamp` using `upper_bound`.
3. If `it == vec.begin()`, every stored timestamp is strictly greater than `timestamp`—return `""`.
4. Otherwise, `prev(it)->second` holds the value at the largest `timestamp_prev <= timestamp`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <iterator>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class TimeMap {
    unordered_map<string, vector<pair<int, string>>> store;

public:
    TimeMap() = default;

    void set(string key, string value, int timestamp) {
        store[key].emplace_back(timestamp, std::move(value));
    }

    string get(string key, int timestamp) {
        auto mapIt = store.find(key);
        if (mapIt == store.end()) return "";

        const auto& history = mapIt->second;
        auto it = upper_bound(
            history.begin(), history.end(), timestamp,
            [](int ts, const pair<int, string>& entry) {
                return ts < entry.first;
            }
        );

        if (it == history.begin()) return "";
        return prev(it)->second;
    }
};
```

### 3. Detailed Dry Run

- `set("foo", "bar", 1)` $\rightarrow$ `store["foo"] = {{1, "bar"}}`.
- `get("foo", 3)` $\rightarrow$ `upper_bound(3)` returns `end()`; `prev(end())` is `{1, "bar"}` $\rightarrow$ returns `"bar"`.
- `set("foo", "bar2", 4)` $\rightarrow$ `store["foo"] = {{1, "bar"}, {4, "bar2"}}`.
- `get("foo", 4)` $\rightarrow$ `upper_bound(4)` returns `end()`; `prev(end())` is `{4, "bar2"}` $\rightarrow$ returns `"bar2"`.
- `get("foo", 0)` $\rightarrow$ `upper_bound(0)` returns `begin()` $\rightarrow$ returns `""`.

### 4. Why This Works

Monotonic append-only timestamps allow cache-friendly contiguous `std::vector` storage with $O(1)$ `set` and $O(\log V)$ binary search `get`.

### 5. Important Edge Cases

- **Key never inserted (`get("unknown", 5)`):** `mapIt == store.end()` returns `""` without inserting an empty vector into `store`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | `set`: $O(1)$, `get`: $O(\log V)$ | Amortized vector append; binary search over $V$ versions of `key`. |
| **Space** | $O(N)$ | Stores $N$ total `{timestamp, value}` records. |

> **Interview Pattern:** Append-Only Version Vector + `upper_bound`. When timestamps arrive monotonically, store `{timestamp, val}` in a `vector` and locate `<= ts` via `prev(upper_bound(ts))`.
