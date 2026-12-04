---
title: Snapshot Array
order: 66
subsection: Hash-Based Data Structures
difficulty: Medium
leetcode: https://leetcode.com/problems/snapshot-array/
tags: [dsa, cpp, hashing, binary-search, design]
---

# LeetCode 1146 — Snapshot Array

**LeetCode:** [Snapshot Array](https://leetcode.com/problems/snapshot-array/)

## Problem

Implement a `SnapshotArray` supporting:
- `SnapshotArray(int length)`: Initializes an array-like structure of `length` with every element equal to `0`.
- `void set(int index, int val)`: Sets the element at `index` to `val`.
- `int snap()`: Takes a snapshot of the array and returns `snap_id` (total calls to `snap()` minus `1`).
- `int get(int index, int snap_id)`: Returns the value at `index` at the time snapshot `snap_id` was taken.

**Example:**
```text
Input:  SnapshotArray(3), set(0, 5), snap(), set(0, 6), get(0, 0)
Output: 0, 5
Explanation: At snap_id = 0, index 0 held value 5 before being overwritten with 6.
```

---

## Optimal Approach: Sparse Per-Index Change Log + `upper_bound`

### 1. Core Intuition

Cloning the entire array of size `length` (`<= 5 * 10^4`) on every `snap()` (`<= 5 * 10^4`) would consume $O(N \cdot S) = 2.5 \times 10^9$ memory and TLE.

Instead, record **only incremental mutations** per index in `vector<vector<pair<int, int>>> history`:
1. Initialize each `history[i]` with `{{0, 0}}` (default value `0` at `snap_id = 0`).
2. **`set(index, val)` ($O(1)$):** If `history[index].back().first == currSnap`, overwrite `history[index].back().second = val` (collapsing multiple updates within the same snapshot); otherwise `emplace_back(currSnap, val)`.
3. **`snap()` ($O(1)$):** Simply return `currSnap++`!
4. **`get(index, snap_id)` ($O(\log K)$):** Use `upper_bound` to find the first record with `record.first > snap_id`, and return `prev(it)->second`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <iterator>
#include <utility>
#include <vector>
using namespace std;

class SnapshotArray {
    int currSnap = 0;
    vector<vector<pair<int, int>>> history;

public:
    SnapshotArray(int length) : history(length, {{0, 0}}) {}

    void set(int index, int val) {
        auto& log = history[index];
        if (log.back().first == currSnap) {
            log.back().second = val;
        } else {
            log.emplace_back(currSnap, val);
        }
    }

    int snap() {
        return currSnap++;
    }

    int get(int index, int snap_id) {
        const auto& log = history[index];
        auto it = upper_bound(
            log.begin(), log.end(), snap_id,
            [](int targetSnap, const pair<int, int>& entry) {
                return targetSnap < entry.first;
            }
        );
        return prev(it)->second;
    }
};
```

### 3. Detailed Dry Run

- `SnapshotArray(3)`: `history[0..2] = {{{0, 0}}}`, `currSnap = 0`.
- `set(0, 5)`: `log.back().first == 0 == currSnap` $\rightarrow$ `history[0] = {{0, 5}}`.
- `snap()`: returns `0`, `currSnap` becomes `1`.
- `set(0, 6)`: `log.back().first (0) != 1` $\rightarrow$ `history[0] = {{0, 5}, {1, 6}}`.
- `get(0, 0)`: `upper_bound(0)` points to `{1, 6}`; `prev` is `{0, 5}` $\rightarrow$ returns `5`.

### 4. Why This Works

Copy-on-write per index guarantees `snap()` runs in $O(1)$ time and space while each index's change log stays strictly sorted by `snap_id`.

### 5. Important Edge Cases

- **Unmodified index (`get(2, 5)`):** Seeding every index with `{0, 0}` ensures `prev(upper_bound(snap_id))` always resolves to `{0, 0}` without bounds checks.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | `set`/`snap`: $O(1)$, `get`: $O(\log U)$ | Where $U$ is the number of `set` mutations on `index`. |
| **Space** | $O(N + U)$ | Initial sentinel per index plus one entry per distinct `(index, snap_id)` write. |

> **Interview Pattern:** Sparse Copy-on-Write Change Log. Never copy whole arrays on `snap()`; store `{snap_id, val}` deltas per index and query via `prev(upper_bound(snap_id))`.
