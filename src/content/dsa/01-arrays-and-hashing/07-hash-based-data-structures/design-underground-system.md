---
title: Design Underground System
order: 64
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/design-underground-system/
tags: [dsa, cpp, hashing, hash-map, design]
---

# LeetCode 1396 — Design Underground System

**LeetCode:** [Design Underground System](https://leetcode.com/problems/design-underground-system/)

## Problem

Implement an `UndergroundSystem` class tracking customer travel times:
- `checkIn(int id, string stationName, int t)`: Customer `id` checks into `stationName` at time `t`.
- `checkOut(int id, string stationName, int t)`: Customer `id` checks out at `stationName` at time `t`.
- `getAverageTime(string startStation, string endStation)`: Return the average travel time across all completed trips directly from `startStation` to `endStation`.

**Example:**
```text
Input:  checkIn(45, "Leyton", 3), checkOut(45, "Waterloo", 15), getAverageTime("Leyton", "Waterloo")
Output: 12.0
Explanation: Single trip took 15 - 3 = 12 units; average is 12.0.
```

---

## Optimal Approach: Active-Trip Map (`id -> {station, t}`) + Route Aggregate Map (`route -> {sum, count}`)

### 1. Core Intuition

Split state into two decoupled hash maps:
1. `unordered_map<int, pair<string, int>> activeTrips`: stores `{startStation, startTime}` for each currently checked-in passenger `id`.
2. `unordered_map<string, pair<long long, int>> routeStats`: maps canonical route key `startStation + "#" + endStation` to `{totalDuration, tripCount}`.
   *(Using `'#'` delimiter avoids boundary ambiguity such as `"AB" + "C"` vs `"A" + "BC"`.)*

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <unordered_map>
#include <utility>
using namespace std;

class UndergroundSystem {
    unordered_map<int, pair<string, int>> activeTrips;
    unordered_map<string, pair<long long, int>> routeStats;

    static string makeRouteKey(const string& start, const string& end) {
        return start + "#" + end;
    }

public:
    UndergroundSystem() = default;

    void checkIn(int id, string stationName, int t) {
        activeTrips[id] = {std::move(stationName), t};
    }

    void checkOut(int id, string stationName, int t) {
        auto it = activeTrips.find(id);
        string routeKey = makeRouteKey(it->second.first, stationName);
        int duration = t - it->second.second;

        auto& stats = routeStats[routeKey];
        stats.first += duration;
        ++stats.second;

        activeTrips.erase(it);
    }

    double getAverageTime(string startStation, string endStation) {
        const auto& stats = routeStats[makeRouteKey(startStation, endStation)];
        return static_cast<double>(stats.first) / stats.second;
    }
};
```

### 3. Detailed Dry Run

- `checkIn(10, "Leyton", 3)`: `activeTrips[10] = {"Leyton", 3}`.
- `checkOut(10, "Paradise", 8)`: `routeKey = "Leyton#Paradise"`, `duration = 5`, `routeStats["Leyton#Paradise"] = {5, 1}`, erase `10`.
- `checkIn(5, "Leyton", 10)` $\rightarrow$ `checkOut(5, "Paradise", 16)`: `duration = 6`, `routeStats["Leyton#Paradise"] = {11, 2}`.
- `getAverageTime("Leyton", "Paradise")`: `11.0 / 2 = 5.5`.

### 4. Why This Works

Erasing `id` from `activeTrips` on checkout bounds memory to currently in-transit passengers while maintaining incremental running totals per directed station pair.

### 5. Important Edge Cases

- **Directed routes (`A -> B` vs `B -> A`):** `makeRouteKey(start, end)` preserves directionality so `A#B` and `B#A` stay distinct.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(1)$ average | Constant-time hash map insertions, lookups, and updates (with station length $\le 10$). |
| **Space** | $O(P + R)$ | Where $P$ is concurrent active passengers and $R$ is distinct directed routes. |

> **Interview Pattern:** Two-Stage Event Join + Delimited Composite Key (`start + "#" + end`). Join `start` and `end` events by session ID, then aggregate into a delimiter-separated composite route key.
