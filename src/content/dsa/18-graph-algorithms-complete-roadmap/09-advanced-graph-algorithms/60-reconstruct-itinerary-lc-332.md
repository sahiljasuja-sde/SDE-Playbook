---
title: "Reconstruct Itinerary – LeetCode 332 (Hard)"
order: 2760
difficulty: Hard
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber, Airbnb]
leetcode: https://leetcode.com/problems/reconstruct-itinerary/
---
# Reconstruct Itinerary – LeetCode 332 (Hard)

* **LeetCode Link:** [LeetCode 332 – Reconstruct Itinerary](https://leetcode.com/problems/reconstruct-itinerary/)
* **Priority:** **P3 – Advanced** *(Harder problem & specialized algorithm)*
* **Topic & Difficulty:** Hierholzer's Algorithm (Eulerian Path on Directed Graph) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber, Airbnb

---

## 1. Topic Explanation: Eulerian Path & Hierholzer's Algorithm
Every flight ticket `[from, to]` is a **directed edge** that must be used **exact once**. A route using every ticket once starting from `"JFK"` is an **Eulerian path** in a directed graph.

**Hierholzer's Algorithm** finds an Eulerian path cleanly:
1. Build an adjacency list for each airport sorted in **ascending lexical order** (e.g., `multiset<string>` or `vector<string>` sorted in **descending** order so `pop_back()` always gives the **lexicographically smallest** next airport in $O(1)$).
2. Run a post-order DFS `visit(airport)`:
   * While `airport` still has unused outgoing tickets, pop the lexicographically smallest destination `nextAirport` and recurse `visit(nextAirport)`.
   * Once `airport` has **no unused outgoing tickets left**, append `airport` to `route`.
3. Reverse `route` at the end and return it!

Why append on the way *back* (post-order) and reverse? If you enter a sub-cycle before taking the final exit edge out of an airport, finishing the sub-cycle first ensures all edges of the loop are inserted in proper sequence before reversing.

---

## 2. Problem Explanation
You are given a list of airline `tickets` where `tickets[i] = [fromi, toi]` represent the departure and the arrival airports of one flight. Reconstruct the **itinerary in order** and return it.

All of the tickets belong to a man who departs from `"JFK"`, thus, the itinerary **must begin with `"JFK"`**. If there are multiple valid itineraries, you should return the itinerary that has the **smallest lexical order** when read as a single string.

You may assume all tickets form at least one valid itinerary. You must use all the tickets once and only once.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
tickets = [["MUC","LHR"],["JFK","MUC"],["SFO","SJC"],["LHR","SFO"]]
```
* Flight chain: `"JFK" -> "MUC" -> "LHR" -> "SFO" -> "SJC"`.
* All 4 tickets used once $\implies$ return **`["JFK","MUC","LHR","SFO","SJC"]`**.

### Example 2 (Dead-End Loop Handling)
```text
tickets = [["JFK","SFO"],["JFK","ATL"],["SFO","ATL"],["ATL","JFK"],["ATL","SFO"]]
```
* From `"JFK"`, smallest neighbor is `"ATL"`. Exploring `"ATL" -> "JFK" -> "SFO" -> "ATL" -> "SFO"` uses all tickets and yields lexicographically smallest itinerary **`["JFK","ATL","JFK","SFO","ATL","SFO"]`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <algorithm>
using namespace std;

class Solution {
public:
    void dfs(const string& airport,
             unordered_map<string, vector<string>>& adj,
             vector<string>& itinerary) {
        auto& dests = adj[airport];
        while (!dests.empty()) {
            string nextAirport = dests.back();
            dests.pop_back(); // Consume this ticket once
            dfs(nextAirport, adj, itinerary);
        }
        itinerary.push_back(airport);
    }

    vector<string> findItinerary(vector<vector<string>>& tickets) {
        unordered_map<string, vector<string>> adj;
        for (const auto& t : tickets) {
            adj[t[0]].push_back(t[1]);
        }

        // Sort descending so pop_back() yields the lexicographically smallest destination
        for (auto& [src, dests] : adj) {
            sort(dests.begin(), dests.end(), greater<string>());
        }

        vector<string> itinerary;
        itinerary.reserve(tickets.size() + 1);

        dfs("JFK", adj, itinerary);
        reverse(itinerary.begin(), itinerary.end());
        return itinerary;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Sorting descending (`greater<string>()`) + `pop_back()`:** Removing from the back of a `vector<string>` is $O(1)$ amortized (whereas erasing from the front is $O(K)$).
* **Consuming edges (`dests.pop_back()`) before `dfs(...)`:** Guarantees every ticket edge is traversed **exact once**.
* **`itinerary.push_back(airport);` + `reverse(...)`:** Implements Hierholzer's post-order construction of an Eulerian path.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Using every ticket once from `"JFK"` is an **Eulerian path** problem; Hierholzer's post-order DFS with greedy smallest-neighbor consumption produces the lexicographically smallest valid itinerary.

### Complexity Analysis
* **Time Complexity:** $O(E \log E)$ where $E = \text{tickets.size()}$ (sorting outgoing destinations across all airports takes $O(E \log E)$, and each of the $E$ edges is popped and traversed once).
* **Space Complexity:** $O(E)$ for `adj`, `itinerary`, and recursion depth.

---

## 7. Common Mistakes to Avoid
* **Forgetting `reverse(itinerary.begin(), itinerary.end())`:** Post-order push builds the path backward.
* **Marking airports visited instead of consuming edges:** A graph with cycles/repeated airports can visit the same airport multiple times along different tickets.

---

## 8. Follow-Up Questions
1. **How many edges are in a valid itinerary if there are `T` tickets?** Always `T + 1` airports (starting with `"JFK"` and following `T` flights).
