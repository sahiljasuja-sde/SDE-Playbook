---
title: Kth Smallest Element in a Sorted Matrix – LeetCode 378 (Medium)
order: 3
subsection: DSA
---

# Kth Smallest Element in a Sorted Matrix – LeetCode 378 (Medium)

* **LeetCode Link:** [LeetCode 378 – Kth Smallest Element in a Sorted Matrix](https://leetcode.com/problems/kth-smallest-element-in-a-sorted-matrix/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – K-Way Row Frontier
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg

---

## 1. Problem Statement
Given an `n x n` `matrix` where each of the **rows and columns is sorted in ascending order**, return the **`k`-th smallest element** in the matrix (`1`-indexed).

Note that it is the **`k`-th smallest element in the sorted order**, not the `k`-th distinct element.

### Examples
* **Example 1:**
  ```text
  matrix = [
    [ 1,  5,  9],
    [10, 11, 13],
    [12, 13, 15]
  ], k = 8
  ```

Sorted elements: [1, 5, 9, 10, 11, 12, 13, 13, 15] $\rightarrow$ 8th element is 13.

Example 2: matrix = [[-5]], k = 1 $\rightarrow$ Output: -5.

## 2. Key Intuition: Treat Each Row as a Sorted List in a Min-Heap

Each row r (0 <= r < min(n, k)) is sorted in ascending order, so we have min(n, k) sorted lists:

Push {matrix[r][0], r, 0} for r = 0 .. min(n, k) - 1 into a min-heap.

Pop k times:

The k-th popped value is the k-th smallest element in the matrix.

Whenever we pop {val, r, c} and c + 1 < n, push {matrix[r][c + 1], r, c + 1}.

## 3. Detailed Step-by-Step Walkthrough

Consider Example 1 (k = 8):Seed rows 0, 1, 2 at column 0: 1 (0,0), 10 (1,0), 12 (2,0).

Pop 1: 1 (0,0) $\to$ push 5 (0,1).

Pop 2: 5 (0,1) $\to$ push 9 (0,2).

Pop 3: 9 (0,2) $\to$ row 0 done.

Pop 4: 10 (1,0) $\to$ push 11 (1,1).

Pop 5: 11 (1,1) $\to$ push 13 (1,2).

Pop 6: 12 (2,0) $\to$ push 13 (2,1).

Pop 7: 13 (1,2) $\to$ row 1 done.

Pop 8: 13 (2,1) $\to$ return 13.

## 4. C++ Solution ($O(k \log(\min(n, k)))$ Time, $O(\min(n, k))$ Space)

```cpp
#include <vector>
#include <queue>
#include <algorithm>
using namespace std;

class Solution {
private:
    struct Cell {
        int val;
        int row;
        int col;

        bool operator>(const Cell& other) const {
            return val > other.val;
        }
    };

public:
    int kthSmallest(vector<vector<int>>& matrix, int k) {
        int n = static_cast<int>(matrix.size());
        priority_queue<Cell, vector<Cell>, greater<Cell>> minHeap;

        int initialRows = min(n, k);
        for (int r = 0; r < initialRows; ++r) {
            minHeap.push({matrix[r][0], r, 0});
        }

        int ans = 0;
        for (int step = 0; step < k; ++step) {
            Cell cur = minHeap.top();
            minHeap.pop();
            ans = cur.val;

            if (cur.col + 1 < n) {
                minHeap.push({matrix[cur.row][cur.col + 1], cur.row, cur.col + 1});
            }
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(k \log(\min(n, k)))$ — heap has at most min(n, k) items and performs k pops.

**Space Complexity:** $O(\min(n, k))$ for the min-heap.

## 6. Common Mistakes to Avoid

Returning the k-th distinct value instead of the k-th element: Duplicate values (like 13 appearing twice) must each count toward k.

## 7. Interview Follow-Ups & Q&A

**Q:** What is the alternative binary-search approach when k is close to $n^2$?

**A:** Binary search on the value range [matrix[0][0], matrix[n-1][n-1]] and count how many elements are <= mid using a staircase scan from bottom-left ((n - 1, 0)) in $O(n \log(\text{maxVal} - \text{minVal}))$ time and $O(1)$ space.
---
