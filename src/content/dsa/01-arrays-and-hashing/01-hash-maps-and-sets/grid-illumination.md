---
title: Grid Illumination
order: 52
subsection: Hash Maps and Sets
difficulty: Hard
leetcode: https://leetcode.com/problems/grid-illumination/
tags: [dsa, cpp, hashing, hash-map, hash-set]
---

# LeetCode 1001 — Grid Illumination

**LeetCode:** [Grid Illumination](https://leetcode.com/problems/grid-illumination/)

## Problem

On an `n x n` grid (`n <= 10^9`), you are given `lamps` where `lamps[i] = {row, col}`. Each active lamp illuminates its entire **row**, **column**, and **both diagonals**. For each `queries[j] = {r, c}`:
1. Record `1` if `(r, c)` is currently illuminated, else `0`.
2. **Turn off** any active lamp at `(r, c)` or any of its **8 adjacent cells** (the `3 x 3` neighborhood centered at `(r, c)`).

**Example:**
```text
Input:  n = 5, lamps = {{0, 0}, {4, 4}}, queries = {{1, 1}, {1, 0}}
Output: {1, 0}
Explanation: (1, 1) is lit by both diagonal lamps; querying (1, 1) turns off (0, 0), leaving (1, 0) dark.
```

---

## Optimal Approach: 4 Line-Frequency Hash Maps + 64-Bit Lamp Set

### 1. Core Intuition

Since `n` can be $10^9$, we cannot allocate an `n x n` matrix. Notice that every line passing through cell `(r, c)` has a unique scalar invariant:
- **Row:** `r`
- **Column:** `c`
- **Main Diagonal (`\`):** `r - c`
- **Anti-Diagonal (`/`):** `r + c`

Maintain:
1. `unordered_set<long long> activeLamps` storing packed coordinates `(r << 32) | c` (crucial because `lamps` can contain duplicate coordinates!).
2. Four `unordered_map<int, int>` frequency tables: `rowCnt`, `colCnt`, `diag1Cnt` (`r - c`), and `diag2Cnt` (`r + c`).
3. On each query `(r, c)`: check if any of the 4 line counts at `(r, c)` is `> 0`, then iterate `dr, dc in {-1, 0, 1}` and erase any active lamp in `activeLamps`, decrementing all 4 line counts!

### 2. Optimal C++ Solution

```cpp
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

class Solution {
    static long long encode(int r, int c) {
        return (static_cast<long long>(r) << 32) | static_cast<unsigned int>(c);
    }

public:
    vector<int> gridIllumination(int n, vector<vector<int>>& lamps,
                                 vector<vector<int>>& queries) {
        unordered_set<long long> activeLamps;
        unordered_map<int, int> rowCnt, colCnt, diag1Cnt, diag2Cnt;

        for (const auto& lamp : lamps) {
            int r = lamp[0], c = lamp[1];
            if (activeLamps.insert(encode(r, c)).second) {
                ++rowCnt[r];
                ++colCnt[c];
                ++diag1Cnt[r - c];
                ++diag2Cnt[r + c];
            }
        }

        vector<int> ans;
        ans.reserve(queries.size());

        for (const auto& q : queries) {
            int r = q[0], c = q[1];
            bool lit = (rowCnt[r] > 0) || (colCnt[c] > 0) ||
                       (diag1Cnt[r - c] > 0) || (diag2Cnt[r + c] > 0);
            ans.push_back(lit ? 1 : 0);

            // Turn off all active lamps in the 3x3 neighborhood
            for (int dr = -1; dr <= 1; ++dr) {
                for (int dc = -1; dc <= 1; ++dc) {
                    int nr = r + dr;
                    int nc = c + dc;
                    if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;

                    if (activeLamps.erase(encode(nr, nc))) {
                        --rowCnt[nr];
                        --colCnt[nc];
                        --diag1Cnt[nr - nc];
                        --diag2Cnt[nr + nc];
                    }
                }
            }
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `n = 5`, `lamps = {{0, 0}, {4, 4}}`, `queries = {{1, 1}, {1, 0}}`

1. **Setup:** `activeLamps = {(0,0), (4,4)}`, `diag1Cnt[0] = 2`, `rowCnt[0]=1, colCnt[0]=1, rowCnt[4]=1, colCnt[4]=1`.
2. **Query `(1, 1)`:** `diag1Cnt[1 - 1] = 2 > 0` $\rightarrow$ push `1`.
   - 3x3 sweep finds `(0, 0)` in `activeLamps` $\rightarrow$ erase `(0, 0)` and decrement `rowCnt[0]=0, colCnt[0]=0, diag1Cnt[0]=1, diag2Cnt[0]=0`.
3. **Query `(1, 0)`:** `rowCnt[1]=0, colCnt[0]=0, diag1Cnt[1]=0, diag2Cnt[1]=0` $\rightarrow$ push `0`.

**Final Output:** `{1, 0}`

### 4. Why This Works

Separating `activeLamps` (which tracks exact lamp coordinates) from the 4 line-frequency maps prevents double-counting duplicate lamps in the input and allows $O(1)$ line illumination queries and $O(9) = O(1)$ 3x3 extinction updates.

### 5. Important Edge Cases

- **Duplicate entries in `lamps`:** `if (activeLamps.insert(...).second)` ensures each physical lamp increments the 4 line counts at most once.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L + Q)$ | $O(L)$ to register lamps and $O(9Q) = O(Q)$ across all queries. |
| **Space** | $O(L)$ | Stores at most $L$ active lamps and their 4 line projections. |

> **Interview Pattern:** Sparse Grid Line-Projection Hashing (`r`, `c`, `r - c`, `r + c`). Track queen/lamp coverage on huge grids via 4 invariant hash maps paired with a coordinate hash set.
