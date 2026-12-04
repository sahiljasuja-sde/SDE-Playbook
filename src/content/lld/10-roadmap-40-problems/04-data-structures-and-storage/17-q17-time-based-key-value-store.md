---
title: "Q17: Time-Based Key-Value Store"
order: 2117
difficulty: Medium
tags: [lld, cpp, data-structures, binary-search, timestamp, kv-store]
subsection: "LLD - Data Structures and Storage"
---

# Q17: Time-Based Key-Value Store

A **Time-Based Key-Value Store** (`TimeMap`) maps each `key` to a chronological list of `(timestamp, value)` entries and answers `get(key, timestamp)` in **$O(\log M)$** time (where $M$ is versions for that `key`) using binary search (`std::upper_bound`) to find the largest timestamp $\le$ the queried `timestamp`.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a key-value store supporting set (key, value, timestamp) and get (key, timestamp), returning the value associated with the largest timestamp <= requested target.

### 2. Basic Requirements
1. `set(key, value, timestamp)` records a timestamped value for `key`.
2. `get(key, timestamp)` returns the value with the largest recorded `t <= timestamp` for `key`, or empty/not-found if no entry exists at or before `timestamp`.
3. Achieve $O(1)$ average key lookup and $O(\log M)$ binary search lookup across timestamps for that key.
4. Support range queries, out-of-order writes, and retention pruning as follow-up extensions.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `TimestampedValue` | Holds `long long timestamp` and `string value` |
| `TimeMap` | Stores `unordered_map<string, vector<TimestampedValue>>` and performs binary search via `upper_bound` |

### 4. Concepts from Your Roadmap
- **HashMap + Binary Search:** Direct key lookup plus `std::upper_bound` on non-decreasing timestamps gives $O(\log M)$ point-in-time queries.
- **Timestamp Invariants:** Assuming non-decreasing timestamps per key makes `push_back` $O(1)$ and `upper_bound` exact.

### 5. Your First Task (Before Coding)
1. If entries for `"cfg"` exist at timestamps `10`, `20`, and `30`, what should `get("cfg", 25)` return vs. `get("cfg", 5)`?
2. Why does `std::upper_bound` with a custom comparator on `timestamp` help us locate the largest entry with `t <= targetTimestamp`?
3. What happens if a write arrives with a timestamp *earlier* than the last timestamp for that key in a strict append-only `vector`?
4. How can we retrieve all updates for a key within `[startTs, endTs]`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Key-to-Timeline Layout

```text
store["release_flag"]:
  [ (t=10, "false"), (t=25, "canary"), (t=40, "true") ]
                               ▲
      get("release_flag", 30) ─┘ (upper_bound(30) points to t=40 -> step back 1 -> t=25 "canary")
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

class TimeMap {
private:
    struct Entry {
        long long ts;
        string val;
    };

    unordered_map<string, vector<Entry>> timelineByKey;

public:
    void set(const string& key, const string& value, long long timestamp) {
        auto& vec = timelineByKey[key];
        if (!vec.empty() && timestamp < vec.back().ts) {
            // Keep sorted order even if out-of-order timestamp arrives
            auto pos = upper_bound(vec.begin(), vec.end(), timestamp,
                                   [](long long t, const Entry& e) { return t < e.ts; });
            vec.insert(pos, Entry{timestamp, value});
            return;
        }
        vec.push_back(Entry{timestamp, value});
    }

    optional<string> get(const string& key, long long timestamp) const {
        auto keyIt = timelineByKey.find(key);
        if (keyIt == timelineByKey.end() || keyIt->second.empty()) {
            return nullopt;
        }

        const auto& vec = keyIt->second;
        // First element with e.ts > timestamp
        auto it = upper_bound(vec.begin(), vec.end(), timestamp,
                              [](long long t, const Entry& e) { return t < e.ts; });

        if (it == vec.begin()) {
            return nullopt; // All entries have ts > timestamp
        }
        --it; // Largest entry with ts <= timestamp
        return it->val;
    }

    vector<pair<long long, string>> getRange(const string& key, long long startTs, long long endTs) const {
        vector<pair<long long, string>> result;
        if (startTs > endTs) return result;

        auto keyIt = timelineByKey.find(key);
        if (keyIt == timelineByKey.end()) return result;

        const auto& vec = keyIt->second;
        auto lo = lower_bound(vec.begin(), vec.end(), startTs,
                              [](const Entry& e, long long t) { return e.ts < t; });
        auto hi = upper_bound(vec.begin(), vec.end(), endTs,
                              [](long long t, const Entry& e) { return t < e.ts; });

        for (auto it = lo; it != hi; ++it) {
            result.push_back({it->ts, it->val});
        }
        return result;
    }
};

// ---------- Demo ----------

int main() {
    TimeMap tm;
    tm.set("mode", "safe", 10);
    tm.set("mode", "fast", 20);

    cout << "get(mode, 5): " << tm.get("mode", 5).value_or("<none>") << "\n";   // <none>
    cout << "get(mode, 10): " << tm.get("mode", 10).value_or("<none>") << "\n"; // safe
    cout << "get(mode, 15): " << tm.get("mode", 15).value_or("<none>") << "\n"; // safe
    cout << "get(mode, 25): " << tm.get("mode", 25).value_or("<none>") << "\n"; // fast

    auto range = tm.getRange("mode", 10, 25);
    cout << "Range [10..25] count: " << range.size() << "\n";
    return 0;
}
```

**Output:**
```text
get(mode, 5): <none>
get(mode, 10): safe
get(mode, 15): safe
get(mode, 25): fast
Range [10..25] count: 2
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. How `upper_bound` Finds the Largest Timestamp $\le$ Target
`std::upper_bound` finds the first element with `e.ts > timestamp`. If that iterator equals `vec.begin()`, no timestamp is $\le$ `timestamp` (`nullopt`); otherwise stepping back one iterator (`--it`) lands directly on the latest entry with `e.ts <= timestamp` in $O(\log M)$ time.

### 2. Complexity Table
Let $M$ be the number of versions for a given key:
- `set()` (in-order append): **$O(1)$** amortized time; **$O(\log M + M)$** if out-of-order insertion shifts vector elements.
- `get()` / `getRange()`: **$O(\log M + K)$** where $K$ is returned range items.

### 3. Limitations & Improvements
- Repeated out-of-order writes into a `std::vector` incur $O(M)$ shifts; for frequent out-of-order writes or automatic TTL pruning, a `std::map<long long, string>` (red-black tree) per key gives $O(\log M)$ inserts and range bounds (`lower_bound`/`upper_bound`).

---

## Part 4: Revision Strategy & Interview Tips
- **Trace the `it == vec.begin()` Boundary:** Interviewers love testing queries earlier than the very first timestamp for a key.
- **Clarify Duplicate Timestamps:** Explain how `upper_bound` behaves if two writes share the exact same timestamp (`--it` picks the later one in insertion order).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle out-of-order timestamp writes efficiently?
**Answer:** Use `std::map<long long, string>` (or `std::set` / red-black tree) per key so out-of-order insertions run in $O(\log M)$ without shifting a contiguous array.

### Follow-Up 2: How do you purge old timestamps past a retention window to save RAM?
**Answer:** Run a periodic cleanup/compaction step that erases entries with `ts < cutoffTs` (e.g., `nowTs - retentionWindowSec`).

### Follow-Up 3: How do you retrieve all key updates between a start and end timestamp?
**Answer:** Use `std::lower_bound` for `startTs` and `std::upper_bound` for `endTs`, iterating `[lo, hi)` (as shown in `getRange()`).

### Follow-Up 4: How do you support deleting a key at a timestamp?
**Answer:** Record a tombstone value/marker (e.g., `optional<string>` = `nullopt` or a sentinel) at that timestamp so historical queries before deletion still see prior values.

### Follow-Up 5: How do you make `TimeMap` thread-safe?
**Answer:** Guard `set()` with a `std::unique_lock<std::shared_mutex>` and `get()`/`getRange()` with a `std::shared_lock<std::shared_mutex>`.

### Follow-Up 6: What happens if a key has millions of versions over days?
**Answer:** Partition/segment timelines into time chunks or compact older versions into snapshots so binary search stays fast and memory stays bounded.

### Follow-Up 7: Why return `optional<string>` instead of `""`?
**Answer:** Returning `optional<string>` distinguishes a missing key / pre-history timestamp (`nullopt`) from a legitimate empty-string value (`""`).

### Follow-Up 8: How do you memory-optimize large repeated values across versions?
**Answer:** Store `std::shared_ptr<const string>` in each `Entry` so multiple timestamped versions pointing to the same payload share memory without copying strings.
