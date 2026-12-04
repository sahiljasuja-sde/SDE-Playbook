---
title: "Shortest Path to Get All Keys – LeetCode 864 (Hard)"
order: 2019
difficulty: Hard
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Uber]
leetcode: https://leetcode.com/problems/shortest-path-to-get-all-keys/
---
# Shortest Path to Get All Keys – LeetCode 864 (Hard)

* **LeetCode Link:** [LeetCode 864 – Shortest Path to Get All Keys](https://leetcode.com/problems/shortest-path-to-get-all-keys/)
* **Priority:** **P3 – Advanced** *(Harder problem & specialized algorithm)*
* **Topic & Difficulty:** BFS with Bitmasks / State-Space Search on Grid — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Uber

---

## 1. Topic Explanation: State-Space BFS with Bitmasks `(row, col, keyMask)`
In a normal grid BFS, your state is just `(row, col)`. Here, a cell `(nr, nc)` containing a **lock** `'A'..'F'` can only be entered if you have already collected the matching **key** `'a'..'f'`. Furthermore, **you may need to walk back through an already-visited cell** after picking up a new key to reach a previously locked area!

Because there are at most `6` keys (`'a'` through `'f'`), we represent the set of collected keys as a **6-bit integer `mask`** (`0` to `(1 << totalKeys) - 1`):
* Picking up key `ch` (`'a' <= ch <= 'f'`) sets bit `idx = ch - 'a'`: `nextMask = mask | (1 << idx)`.
* Passing through lock `ch` (`'A' <= ch <= 'F'`) is valid **only if** bit `idx = ch - 'a'` is already set: `(mask & (1 << idx)) != 0`.
* Target condition: `nextMask == (1 << totalKeys) - 1` (all keys collected!).

---

## 2. Problem Explanation
You are given an $m \times n$ grid `grid` where:
* `'.'` is an empty cell.
* `'#'` is a wall.
* `'@'` is your starting point (occurs once).
* Lowercase letters (`'a'`–`'f'`) are **keys** and uppercase letters (`'A'`–`'F'`) are **locks**.

You can move up, down, left, or right within grid bounds without stepping on `'#'` or a lock for which you do not yet have the corresponding key. Return the **lowest number of moves** to acquire all keys, or `-1` if impossible.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
grid = ["@.a..","###.#","b.A.B"]
```
* `totalKeys = 2` (`'a'` = bit `0`, `'b'` = bit `1`; `targetMask = (1 << 2) - 1 = 3` (`11` in binary)).
* Start at `'@'` (`mask = 0`, `steps = 0`).
* Collect `'a'` (`mask = 1`), then `'b'` (`mask = 3`), and cross lock `'A'` (bit `0` is set in `mask = 3`) to reach all keys in minimum moves.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <queue>
#include <cctype>
using namespace std;

class Solution {
public:
    int shortestPathAllKeys(vector<string>& grid) {
        int m = static_cast<int>(grid.size());
        int n = static_cast<int>(grid[0].size());

        int startR = -1, startC = -1;
        int totalKeys = 0;

        for (int r = 0; r < m; ++r) {
            for (int c = 0; c < n; ++c) {
                char ch = grid[r][c];
                if (ch == '@') {
                    startR = r;
                    startC = c;
                } else if (ch >= 'a' && ch <= 'f') {
                    ++totalKeys;
                }
            }
        }

        int fullMask = (1 << totalKeys) - 1;
        if (fullMask == 0) return 0;

        // visited[r][c][mask]
        vector<vector<vector<bool>>> visited(
            m, vector<vector<bool>>(n, vector<bool>(1 << totalKeys, false))
        );

        queue<tuple<int, int, int, int>> q; // {r, c, mask, steps}
        q.push({startR, startC, 0, 0});
        visited[startR][startC][0] = true;

        int dr[4] = {-1, 1, 0, 0};
        int dc[4] = {0, 0, -1, 1};

        while (!q.empty()) {
            auto [r, c, mask, steps] = q.front();
            q.pop();

            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d];
                int nc = c + dc[d];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;

                char cell = grid[nr][nc];
                if (cell == '#') continue;

                // If cell is a lock 'A'..'F', check if we have the key
                if (cell >= 'A' && cell <= 'F') {
                    int bit = cell - 'A';
                    if ((mask & (1 << bit)) == 0) {
                        continue; // Missing key
                    }
                }

                int nextMask = mask;
                if (cell >= 'a' && cell <= 'f') {
                    nextMask |= (1 << (cell - 'a'));
                }

                if (nextMask == fullMask) {
                    return steps + 1;
                }

                if (!visited[nr][nc][nextMask]) {
                    visited[nr][nc][nextMask] = true;
                    q.push({nr, nc, nextMask, steps + 1});
                }
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`fullMask = (1 << totalKeys) - 1;`:** A bitmask where each of the `totalKeys` lowest bits is `1`.
* **3D `visited[r][c][mask]`:** Allows revisiting `(r, c)` when `mask` changes (i.e., after acquiring a new key), while still preventing redundant cycles in the **same** `(r, c, mask)` state.
* **Lock & Key bit operations:** `(mask & (1 << (cell - 'A'))) == 0` tests whether the key bit is missing; `nextMask |= (1 << (cell - 'a'))` turns on the newly collected key's bit.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Encode dynamic inventory state inside the BFS vertex `(r, c, keyMask)` so shortest-path BFS remains exact even when paths must backtrack after picking up keys.

### Complexity Analysis
* **Time Complexity:** $O(M \cdot N \cdot 2^K)$ where $K \le 6$ is the number of keys (`2^6 = 64` masks).
* **Space Complexity:** $O(M \cdot N \cdot 2^K)$ for the 3D `visited` array and BFS queue.

---

## 7. Common Mistakes to Avoid
* **Using a 2D `visited[r][c]` array:** Prevents walking back through a corridor after picking up a key needed to unlock a door.
* **Operator precedence bug in bitwise check:** Always parenthesize `(mask & (1 << bit)) == 0` because `==` has higher precedence than `&`.

---

## 8. Follow-Up Questions
1. **Why is $K \le 6$ in the problem constraints?** Because $2^6 = 64$ keeps $M \cdot N \cdot 2^K$ well within standard time/memory limits for grids up to $30 \times 30$.
2. **What if you can also break through locks at a cost of 1 extra move instead of finding the key?** That generalizes to a weighted / 0-1 shortest-path search over `(r, c, mask)`.
