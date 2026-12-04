---
title: "Keys and Rooms – LeetCode 841 (Medium)"
order: 1902
difficulty: Medium
subsection: "Graph Fundamentals: BFS and DFS"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Goldman Sachs, Atlassian]
leetcode: https://leetcode.com/problems/keys-and-rooms/
---
# Keys and Rooms – LeetCode 841 (Medium)

* **LeetCode Link:** [LeetCode 841 – Keys and Rooms](https://leetcode.com/problems/keys-and-rooms/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Fundamentals (BFS / DFS / Reachability on Adjacency List) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Goldman Sachs, Atlassian

---

## 1. Topic Explanation: Graph Reachability via Adjacency Lists
A set of rooms with keys inside each room is a **directed graph** where:
* Each room `0 .. n-1` is a **vertex**.
* Each key `k` found inside room `u` is a **directed edge** `u -> k` (unlocking room `k` if you reach room `u`).

Unlike an $n \times n$ adjacency matrix, `rooms` is already given as an **adjacency list** (`vector<vector<int>>`), so we only iterate over the keys present in each visited room—yielding **$O(V + E)$** time instead of $O(n^2)$.

---

## 2. Problem Explanation
There are `n` rooms labeled `0` to `n - 1`. All rooms except **room `0`** are initially locked. Your goal is to visit every room.

* You start in **room `0`** (`visited[0] = true`).
* When you enter a room `u`, you may collect all the keys in `rooms[u]`. Each key has a number indicating which room it unlocks, and you can pick it up and use it to enter any room (including rooms you might visit later).
* Return `true` if you can visit **all** `n` rooms, or `false` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (All Rooms Reachable)
```text
rooms = [[1], [2], [3], []]
```
* Room `0` has key `1` $\rightarrow$ enter Room `1`.
* Room `1` has key `2` $\rightarrow$ enter Room `2`.
* Room `2` has key `3` $\rightarrow$ enter Room `3`.
* Room `3` has no keys `[]`.
* All 4 rooms (`0, 1, 2, 3`) are visited $\rightarrow$ **`true`**.

### Example 2 (Locked Room Unreachable)
```text
rooms = [[1, 3], [3, 0, 1], [2], [0]]
```
* Start at Room `0` (keys `1, 3`):
  * Visit Room `1` (keys `3, 0, 1`; `3` and `1` already seen, `0` is start).
  * Visit Room `3` (key `0`; already seen).
* Room `2` requires a key only obtainable inside another room that points to `2`, which doesn't exist here.
* Room `2` is never visited $\rightarrow$ **`false`**.

#### Step-by-Step BFS Dry Run on Example 2
Initially: `visited = [true, false, false, false]`, `q = [0]`, `visitedCount = 1`.

1. Pop `0`: keys in `rooms[0]` are `1, 3`.
   * `1` not visited $\rightarrow$ `visited[1] = true`, `q.push(1)`, `visitedCount = 2`.
   * `3` not visited $\rightarrow$ `visited[3] = true`, `q.push(3)`, `visitedCount = 3`.
2. Pop `1`: keys `3, 0, 1` are all already `visited` $\rightarrow$ nothing pushed.
3. Pop `3`: key `0` is already `visited` $\rightarrow$ nothing pushed.
4. Queue is empty; `visitedCount (3) != n (4)` $\rightarrow$ return **`false`**.

---

## 4. C++ Code Solutions

### Approach 1: Breadth-First Search (BFS)
```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool canVisitAllRooms(vector<vector<int>>& rooms) {
        int n = static_cast<int>(rooms.size());
        vector<bool> visited(n, false);
        queue<int> q;

        visited[0] = true;
        q.push(0);
        int visitedCount = 1;

        while (!q.empty()) {
            int room = q.front();
            q.pop();

            for (int key : rooms[room]) {
                if (!visited[key]) {
                    visited[key] = true;
                    ++visitedCount;
                    q.push(key);
                }
            }
        }

        return visitedCount == n;
    }
};
```

### Approach 2: Depth-First Search (DFS)
```cpp
#include <vector>
using namespace std;

class SolutionDFS {
public:
    void dfs(int room, const vector<vector<int>>& rooms, vector<bool>& visited, int& visitedCount) {
        visited[room] = true;
        ++visitedCount;

        for (int key : rooms[room]) {
            if (!visited[key]) {
                dfs(key, rooms, visited, visitedCount);
            }
        }
    }

    bool canVisitAllRooms(vector<vector<int>>& rooms) {
        int n = static_cast<int>(rooms.size());
        vector<bool> visited(n, false);
        int visitedCount = 0;

        dfs(0, rooms, visited, visitedCount);
        return visitedCount == n;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`visited[0] = true; q.push(0);`:** Room `0` starts unlocked, so it is our single source vertex.
* **Key as edge `for (int key : rooms[room])`:** Every key inside `rooms[room]` is a candidate next room `key`. A key can reference a room index out of bounds? LeetCode guarantees `0 <= key < n`, and self-keys (`key == room`) or duplicate keys are ignored cleanly because `visited[key]` is already `true`.
* **Counting reachable rooms (`visitedCount == n`):** Instead of scanning `visited` at the end, incrementing `visitedCount` whenever we mark a new room `visited` lets us check `visitedCount == n` in $O(1)$ at the end.

---

## 6. Key Intuition & Complexity

### Key Intuition
* You don't need to "hold onto keys in an inventory" explicitly—finding a key `k` while in an already-visited room immediately means room `k` is reachable.
* The problem reduces directly to: **Is every vertex `0 .. n-1` reachable from vertex `0` in a directed graph?**

### Complexity Analysis
* **Time Complexity:** $O(V + E)$, where $V = n$ is the number of rooms and $E$ is the total number of keys across all rooms.
* **Space Complexity:** $O(V)$ for `visited` plus the BFS queue or DFS call stack.

---

## 7. Common Mistakes to Avoid
* **Forgetting that keys found later can unlock rooms encountered earlier:** Once you're in a room, its keys are available whenever you want them; simple reachability from `0` already captures this.
* **Marking `visited` when popping instead of when pushing in BFS:** Can enqueue the same room multiple times if multiple rooms hold its key.
* **Using an outer `0 .. n-1` loop:** Unlike *Number of Provinces*, you cannot start from an unvisited room `i > 0` because rooms `> 0` start locked!

---

## 8. Follow-Up Questions
1. **What if each room has a key that can only be picked up if you have a specific "bag capacity" or "key limit"?** That turns reachability into a state-space search over `(room, keyMask / inventory)`.
2. **What if entering room `u` requires *all* keys pointing to `u` (AND dependency instead of OR)?** That becomes in-degree / topological unlock tracking rather than standard graph reachability.
3. **How do you output the exact order in which rooms were first entered?** Record each newly `visited` room into a `vector<int> visitOrder` when pushing/entering it.
