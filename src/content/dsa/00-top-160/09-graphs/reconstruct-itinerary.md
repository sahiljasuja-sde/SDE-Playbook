---
title: Reconstruct Itinerary
order: 100
subsection: "Graphs"
difficulty: Hard
leetcode: https://leetcode.com/problems/reconstruct-itinerary/
tags: [dsa, cpp, faang-160, graphs, eulerian-path, dfs, heap]
---

# LeetCode 332 — Reconstruct Itinerary

**LeetCode:** [Reconstruct Itinerary](https://leetcode.com/problems/reconstruct-itinerary/)

## Problem

You are given a list of airline `tickets` where `tickets[i] = [from_i, to_i]` represent the departure and arrival airports of one flight. Reconstruct the itinerary in order and return it. All tickets belong to a man who departs from `"JFK"`, so the itinerary must begin with `"JFK"`. If there are multiple valid itineraries, return the itinerary that has the **smallest lexical order** when read as a single string. You must use **all tickets once and only once**.

**Example:**
```text
Input:  tickets = {{"MUC", "LHR"}, {"JFK", "MUC"}, {"SFO", "SJC"}, {"LHR", "SFO"}}
Output: {"JFK", "MUC", "LHR", "SFO", "SJC"}
Explanation: Hierholzer's post-order Eulerian trail traversal consumes lexicographically smallest outgoing edges first.
```

---

## Optimal Approach: Hierholzer's Eulerian Path Algorithm with Per-Node Min-Heap

### 1. Core Intuition

Finding a path that traverses **every directed edge exactly once** starting at `"JFK"` is the classic **Eulerian Trail** problem:
1. Build an adjacency map `unordered_map<string, priority_queue<string, vector<string>, greater<string>>> adj` so every airport's outgoing flights are popped in **lexicographically smallest** order.
2. Run **Hierholzer's DFS** starting from `"JFK"`:
   - While `adj[airport]` is non-empty, pop the smallest destination `nextAirport` (`adj[airport].pop()`) and recursively call `dfs(nextAirport)`.
   - **Post-order recording:** Once `airport` has **no remaining outgoing edges** (meaning any dead-end spur has been fully traversed and we are stuck at the final destination), append `airport` to `itinerary`.
3. Reverse `itinerary` at the end to obtain the forward flight order from `"JFK"` to the final destination.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <functional>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class Solution {
    using MinHeap = priority_queue<string, vector<string>, greater<string>>;
    unordered_map<string, MinHeap> adj;
    vector<string> itinerary;

    void dfs(const string& airport) {
        auto& destinations = adj[airport];
        while (!destinations.empty()) {
            string nextAirport = destinations.top();
            destinations.pop();
            dfs(nextAirport);
        }
        itinerary.push_back(airport);
    }

public:
    vector<string> findItinerary(vector<vector<string>>& tickets) {
        adj.clear();
        itinerary.clear();
        itinerary.reserve(tickets.size() + 1);

        for (const auto& t : tickets) {
            adj[t[0]].push(t[1]);
        }

        dfs("JFK");
        reverse(itinerary.begin(), itinerary.end());
        return itinerary;
    }
};
```

### 3. Detailed Dry Run

**Input:** `tickets = {{"JFK", "KUL"}, {"JFK", "NRT"}, {"NRT", "JFK"}}`

- `adj["JFK"] = {"KUL", "NRT"}`, `adj["NRT"] = {"JFK"}`.
- `dfs("JFK")` pops `"KUL"` (lexicographically `< "NRT"`):
  - `dfs("KUL")` has no outgoing edges $\rightarrow$ pushes `"KUL"` first (`itinerary = {"KUL"}`).
- Back in `dfs("JFK")`, pops `"NRT"`:
  - `dfs("NRT")` pops `"JFK"`:
    - `dfs("JFK")` has no edges left $\rightarrow$ pushes `"JFK"` (`itinerary = {"KUL", "JFK"}`).
  - `dfs("NRT")` finishes $\rightarrow$ pushes `"NRT"` (`itinerary = {"KUL", "JFK", "NRT"}`).
- Outer `dfs("JFK")` finishes $\rightarrow$ pushes `"JFK"` (`itinerary = {"KUL", "JFK", "NRT", "JFK"}`).
- `reverse(itinerary)` $\rightarrow$ `{"JFK", "NRT", "JFK", "KUL"}`!

**Final Output:** `{"JFK", "NRT", "JFK", "KUL"}`

### 4. Why This Works

Even when the greedy smallest edge `"JFK" -> "KUL"` leads into a dead end before all tickets are spent, post-order recording places `"KUL"` at the *end* of the final itinerary while unwinding back to `"JFK"` to traverse the `"JFK" -> "NRT" -> "JFK"` cycle first—achieving $O(E \log E)$ without exponential backtracking!

### 5. Important Edge Cases & Follow-Ups

- **Duplicate tickets between the same pair of airports (`{{"JFK", "SFO"}, {"JFK", "SFO"}}`):** `priority_queue` naturally preserves duplicate edges as distinct entries.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(E \log E)$ | Inserts and pops each of the $E$ tickets once in a min-heap of size $\le E$. |
| **Space** | $O(V + E)$ | Adjacency heaps store $E$ strings and recursion depth is bounded by $E + 1$. |

> **Interview Pattern:** Hierholzer's Post-Order Eulerian Trail (`while (!adj[u].empty()) { v = pop(); dfs(v); } route.push_back(u); reverse(route);`). Never use exponential backtracking on Eulerian edge-visitation problems.
