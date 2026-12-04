---
title: Pattern 5: Greedy Algorithms — Concept Guide
order: 1
subsection: DSA
---

# Pattern 5: Greedy Algorithms — Concept Guide

* **Section:** Pattern 5 – Greedy Algorithms
* **Priority:** **P1 – Must Do** (8 High-Yield Questions from Cheat Sheet)
* **Target Companies:** Google, Amazon, Meta, Microsoft, Apple, Bloomberg, Uber, LinkedIn
* **Key Techniques:** Reachability Frontier Tracking, Implicit BFS Jumps, Net-Gain Reset, Frequency / Deadline / Ordered-Map Selection

---

## 1. Core Concept & Intuition

A **greedy algorithm** makes the **locally best decision at each step** without backtracking, valid whenever a problem exhibits **greedy-choice property** and **optimal substructure**:

1. **Reachability Range (`maxReach`):** Track the farthest index reachable so far (`maxReach = max(maxReach, i + nums[i])`). If `i > maxReach`, you are stuck before index `i`.
2. **Implicit BFS Levels (`currentEnd` & `farthest`):** Group reachable indices into jump "levels"—when `i == currentEnd`, advance `jumps` and set `currentEnd = farthest`.
3. **Net Gain / Surplus Reset:** Track `totalSurplus` and `currSurplus`; whenever `currSurplus < 0`, no starting point in `[start .. i]` can work, so reset `start = i + 1` and `currSurplus = 0`.
4. **Bottleneck / Frequency / Window Ordering:** Schedule highest-frequency items first, extend partition boundaries to `lastOccurrence[ch]`, or match consecutive card groups from the smallest available value.

---

## 2. Standard C++ Template (Reachability Frontier)
```cpp
#include <vector>
#include <algorithm>
using namespace std;

bool canReachEnd(const vector<int>& nums) {
    int n = static_cast<int>(nums.size());
    int maxReach = 0;

    for (int i = 0; i < n; ++i) {
        if (i > maxReach) {
            return false;
        }
        maxReach = max(maxReach, i + nums[i]);
    }
    return true;
}

```

## 3. Master Problem Checklist (Pattern 5: Greedy)

| # | Problem | LeetCode | Difficulty | Core variation |
| ---: | --- | ---: | --- | --- |
| 1 | Jump Game | LC 55 | Medium | Track maxReach; fail if i > maxReach |
| 2 | Jump Game II | LC 45 | Medium | Implicit BFS jump levels (currentEnd and farthest) |
| 3 | Gas Station | LC 134 | Medium | Total gas >= total cost check + reset start = i + 1 when currTank < |
| 4 | Task Scheduler | LC 621 | Medium | Max-frequency frame (maxFreq - 1) * (n + 1) + maxFreqCount vs tasks.size() |
| 5 | Partition Labels | LC 763 | Medium | Track lastIdx[ch]; cut partition when i == endIdx |
| 6 | Reorganize String | LC 767 | Medium | Max-heap by frequency (or even/odd index placement) to avoid adjacent duplicates |
| 7 | Candy | LC 135 | Hard | Two passes (left-to-right ascending slope, right-to-left descending slope) + max |
| 8 | Hand of Straights | LC 846 | Medium | Sorted frequency map (std::map<int, int>); repeatedly consume groupSize consecutive values |

## 4. Common Pitfalls & Interview Tips

Assuming greedy works without proving exchange/dominance: Always verify whether a locally optimal choice could block a better global structure (when in doubt, check DP or counterexamples).
---
