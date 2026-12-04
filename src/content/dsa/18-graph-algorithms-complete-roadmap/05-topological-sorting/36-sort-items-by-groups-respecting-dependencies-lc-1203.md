---
title: "Sort Items by Groups Respecting Dependencies – LeetCode 1203 (Hard)"
order: 2336
difficulty: Hard
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, ByteDance]
leetcode: https://leetcode.com/problems/sort-items-by-groups-respecting-dependencies/
---
# Sort Items by Groups Respecting Dependencies – LeetCode 1203 (Hard)

* **LeetCode Link:** [LeetCode 1203 – Sort Items by Groups Respecting Dependencies](https://leetcode.com/problems/sort-items-by-groups-respecting-dependencies/)
* **Priority:** **P3 – Advanced** *(Harder problem & specialized algorithm)*
* **Topic & Difficulty:** Two-Level Topological Sort (Group-Level DAG + Item-Level DAG) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, ByteDance

---

## 1. Topic Explanation: Hierarchical (Two-Tier) Topological Sorting
We have `n` items (`0 .. n - 1`), where each item `i` belongs to `group[i]` (`-1` means no group), and directed edges `before[i] -> i` (`i` depends on `before[i]`).

To output a valid item ordering where:
1. All item dependencies `u -> v` are respected (`u` before `v`), **AND**
2. All items belonging to the **same group** appear **contiguously** together,

we solve **two separate topological sorts**:
1. **Assign unique group IDs:** Any item with `group[i] == -1` gets its own distinct group ID `m++` so items without a group don't get artificially lumped together.
2. **Group-level topological sort:** For every item dependency `u -> v` where `group[u] != group[v]`, add a directed edge `group[u] -> group[v]`. Topologically sort the `m` groups into `sortedGroups`.
3. **Item-level topological sort:** Run Kahn's topological sort on all `n` items (`u -> v` edges) to get `sortedItems`.
4. **Bucket & assemble:** Group `sortedItems` into buckets `itemsInGroup[g]` preserving their relative topological order, then iterate `g` in `sortedGroups` and emit all items in `itemsInGroup[g]`. If either the group DAG or item DAG has a cycle, return `{}`.

---

## 2. Problem Explanation
There are `n` items each belonging to zero or one of `m` groups where `group[i]` is the group that the `i`-th item belongs to and it's equal to `-1` if the `i`-th item belongs to no group. The items and the groups are zero indexed. A group can have no item belonging to it.

Return a **sorted list of the items** such that:
* The items that belong to the same group are **next to each other** in the sorted list.
* There are some relations between these items where `beforeItems[i]` is a list containing all the items that should come before the `i`-th item in the sorted array.

Return **any** valid answer if there is a solution or return an **empty array `{}`** if there is no solution.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 8, m = 2
group = [-1, -1, 1, 0, 0, 1, 0, -1]
beforeItems = [[], [6], [5], [6], [3, 6], [], [], []]
```
* Notice dependency `6 -> 3` and `6 -> 4`: both `3, 4, 6` belong to group `0`.
* Dependency `5 -> 2`: both `2, 5` belong to group `1`.
* Dependency `6 -> 1`: `6` is in group `0`, `1` gets its own singleton group, so group `0` must precede `1`'s group.
* Valid assembled order keeps items of the same group contiguous and honors every `beforeItems` edge.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> topoSort(int numNodes, const vector<vector<int>>& adj, vector<int>& indegree) {
        queue<int> q;
        for (int i = 0; i < numNodes; ++i) {
            if (indegree[i] == 0) {
                q.push(i);
            }
        }

        vector<int> order;
        order.reserve(numNodes);

        while (!q.empty()) {
            int u = q.front();
            q.pop();
            order.push_back(u);

            for (int v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        if (static_cast<int>(order.size()) != numNodes) {
            return {};
        }
        return order;
    }

    vector<int> sortItems(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
        // 1. Give each ungrouped item (-1) its own unique group ID
        for (int i = 0; i < n; ++i) {
            if (group[i] == -1) {
                group[i] = m++;
            }
        }

        vector<vector<int>> itemAdj(n);
        vector<int> itemIndegree(n, 0);

        vector<vector<int>> groupAdj(m);
        vector<int> groupIndegree(m, 0);

        // 2. Build both item-level and group-level dependency graphs
        for (int curr = 0; curr < n; ++curr) {
            for (int prev : beforeItems[curr]) {
                // prev must come before curr
                itemAdj[prev].push_back(curr);
                ++itemIndegree[curr];

                if (group[prev] != group[curr]) {
                    groupAdj[group[prev]].push_back(group[curr]);
                    ++groupIndegree[group[curr]];
                }
            }
        }

        vector<int> sortedItems = topoSort(n, itemAdj, itemIndegree);
        if (sortedItems.empty()) return {};

        vector<int> sortedGroups = topoSort(m, groupAdj, groupIndegree);
        if (sortedGroups.empty()) return {};

        // 3. Bucket topologically ordered items by group, then emit in group order
        vector<vector<int>> groupBuckets(m);
        for (int item : sortedItems) {
            groupBuckets[group[item]].push_back(item);
        }

        vector<int> answer;
        answer.reserve(n);
        for (int grp : sortedGroups) {
            for (int item : groupBuckets[grp]) {
                answer.push_back(item);
            }
        }

        return answer;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Assigning `group[i] = m++` when `group[i] == -1`:** Ensures two ungrouped items don't falsely force each other to be adjacent if a third grouped item sits between them.
* **Group edge `group[prev] -> group[curr]`:** Whenever item `prev` must precede item `curr` and they belong to different groups, `group[prev]` must finish before `group[curr]` starts.
* **Why `groupBuckets` in `sortedItems` order works:** Within any single group `g`, `groupBuckets[g]` preserves the exact relative order from `sortedItems` (which already satisfies all intra-group item dependencies), while outer iteration over `sortedGroups` satisfies all inter-group dependencies and keeps each group contiguous!

---

## 6. Key Intuition & Complexity

### Key Intuition
* Decouple **inter-group ordering** (`groupAdj`) from **intra-item ordering** (`itemAdj`) using two topological sorts, then stitch them together via group buckets.

### Complexity Analysis
* **Time Complexity:** $O(N + M + E)$ where $N$ is items, $M$ is groups (after assigning unique IDs to `-1` items), and $E$ is total `beforeItems` edges.
* **Space Complexity:** $O(N + M + E)$ for adjacency lists, in-degrees, queues, and buckets.

---

## 7. Common Mistakes to Avoid
* **Treating all `group[i] == -1` items as belonging to a single shared group:** Forces unrelated ungrouped items to stay contiguous when they shouldn't have to.
* **Forgetting to check cycle emptiness on *both* `sortedItems` and `sortedGroups`:** A cycle can exist solely at the group level or solely at the item level.

---

## 8. Follow-Up Questions
1. **Why can't we just greedily place items as they become available in one queue without separating group sort?** Because an item in Group A might unlock an item in Group B before Group A finishes, violating contiguous group grouping if you don't respect `groupAdj` order.
