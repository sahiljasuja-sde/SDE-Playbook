---
title: Path In Zigzag Labelled Binary Tree
order: 62
subsection: Construction, Serialization, and Encodings
difficulty: Medium
leetcode: https://leetcode.com/problems/path-in-zigzag-labelled-binary-tree/
tags: [dsa, cpp, trees, math, bit-manipulation]
---

# LeetCode 1104 — Path In Zigzag Labelled Binary Tree

**LeetCode:** [Path In Zigzag Labelled Binary Tree](https://leetcode.com/problems/path-in-zigzag-labelled-binary-tree/)

## Problem

In an infinite binary tree where nodes are labelled `1, 2, 3, ...` in **zigzag** row order (even rows `0, 2, 4...` go left-to-right; odd rows `1, 3, 5...` go right-to-left), given the `label` of a node, return the labels in the path from the root (`1`) down to `label`.

**Example:**
```text
Input:  label = 14
Output: {1, 3, 4, 14}
Explanation: Row 3 spans [8..15] right-to-left; mirroring 14 gives 8 + 15 - 14 = 9 -> parent 9 / 2 = 4.
```

---

## Optimal Approach: $O(\log N)$ Level-Boundary Reflection (`parent = (levelMin + levelMax - label) / 2`)

### 1. Core Intuition

In a standard (non-zigzag) 1-indexed complete binary tree, the parent of node `x` is simply `x / 2`. Because every row `d` (`0`-indexed) contains exact integer labels `[2^d, 2^(d + 1) - 1]` and alternates direction relative to its parent row:
1. Find the `0`-indexed depth `level` where `(1 << level) <= label < (1 << (level + 1))`.
2. Let `levelMin = 1 << level` and `levelMax = (1 << (level + 1)) - 1`.
3. Reflecting `label` horizontally across row `level` maps it to its un-flipped counterpart `mirrored = levelMin + levelMax - label`, whose parent in row `level - 1` is:
   $$\text{parent} = \frac{\text{levelMin} + \text{levelMax} - \text{label}}{2}$$
4. Repeat upward until `label == 1`, then reverse the collected path.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> pathInZigZagTree(int label) {
        int level = 0;
        while ((1 << (level + 1)) <= label) {
            ++level;
        }

        vector<int> path;
        while (label >= 1) {
            path.push_back(label);
            int levelMin = 1 << level;
            int levelMax = (1 << (level + 1)) - 1;
            label = (levelMin + levelMax - label) / 2;
            --level;
        }

        reverse(path.begin(), path.end());
        return path;
    }
};
```

### 3. Detailed Dry Run

**Input:** `label = 14`

- `level = 3` (`[8, 15]`):
  - Push `14` $\rightarrow$ `label = (8 + 15 - 14) / 2 = 9 / 2 = 4`, `level = 2`.
- `level = 2` (`[4, 7]`):
  - Push `4` $\rightarrow$ `label = (4 + 7 - 4) / 2 = 7 / 2 = 3`, `level = 1`.
- `level = 1` (`[2, 3]`):
  - Push `3` $\rightarrow$ `label = (2 + 3 - 3) / 2 = 2 / 2 = 1`, `level = 0`.
- `level = 0` (`[1, 1]`):
  - Push `1` $\rightarrow$ `label = 0`, loop terminates.
- `reverse(path)` $\rightarrow$ `{1, 3, 4, 14}`.

**Final Output:** `{1, 3, 4, 14}`

### 4. Why This Works

Every consecutive pair of levels reverses orientation relative to each other, so the `levelMin + levelMax - label` reflection formula applies uniformly at **every** level regardless of whether `level` is odd or even.

### 5. Important Edge Cases

- **Root node (`label = 1`):** `level = 0`, pushes `1`, `label` becomes `(1 + 1 - 1) / 2 = 0`, returns `{1}`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(\log(\text{label}))$ | Halves `label` on every iteration (at most 20 steps for `label <= 10^6`). |
| **Space** | $O(\log(\text{label}))$ | Output path stores $O(\log(\text{label}))$ ancestor labels. |

> **Interview Pattern:** Binary Heap Level Reflection (`parent = (2^d + 2^(d+1) - 1 - x) / 2`). Solves implicit infinite-tree ancestry in logarithmic time with zero tree construction.
