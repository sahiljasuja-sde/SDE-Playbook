---
title: Find the Duplicate Number
order: 49
subsection: In-Place Hashing and Index Placement
difficulty: Medium
leetcode: https://leetcode.com/problems/find-the-duplicate-number/
tags: [dsa, cpp, hashing, cycle-detection, two-pointers]
---

# LeetCode 287 — Find the Duplicate Number

**LeetCode:** [Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/)

## Problem

Given an array of integers `nums` containing `n + 1` integers where each integer is in `[1, n]`, prove that at least one duplicate number must exist and return it **without modifying `nums`** and using only **$O(1)$ extra space**.

**Example:**
```text
Input:  nums = {1, 3, 4, 2, 2}
Output: 2
Explanation: Treating index -> nums[index] as a functional graph creates a cycle whose entry node is 2.
```

---

## Optimal Approach: Floyd's Tortoise & Hare Cycle Detection on Index Graph

### 1. Core Intuition

Because the problem forbids mutating `nums`, in-place negation is disallowed. Instead, treat `nums` as a directed functional graph where each node `i` points to `nums[i]`:
- Since all values lie in `[1, n]`, index `0` has **in-degree 0** (no pointer ever points back to `0`) and lies outside any cycle.
- Because `n + 1` nodes point into `{1..n}`, at least two indices point to the same duplicate value `D`—making `D` the **exact entry point of a cycle**!
- **Phase 1:** Advance `slow = nums[slow]` and `fast = nums[nums[fast]]` from `0` until `slow == fast`.
- **Phase 2:** Reset `slow = 0` and advance both `slow = nums[slow]` and `fast = nums[fast]` one step at a time; they meet at the cycle entrance `D`.

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = nums[0];
        int fast = nums[nums[0]];

        // Phase 1: Find intersection point inside the cycle
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[nums[fast]];
        }

        // Phase 2: Find cycle entry point (the duplicate number)
        slow = 0;
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[fast];
        }

        return slow;
    }
};
```

### 3. Detailed Dry Run

**Input:** `nums = {1, 3, 4, 2, 2}`  
**Graph:** `0 -> 1 -> 3 -> 2 -> 4 -> 2` (cycle `2 <-> 4` entered at `2`)

- **Phase 1:**
  - Init: `slow = 1`, `fast = 3`.
  - Step 1: `slow = 3`, `fast = nums[2] = 4`.
  - Step 2: `slow = 2`, `fast = nums[2] = 4`.
  - Step 3: `slow = 4`, `fast = nums[2] = 4` $\rightarrow$ meet at `4`.
- **Phase 2 (`slow = 0, fast = 4`):**
  - Step 1: `slow = 1`, `fast = 2`.
  - Step 2: `slow = 3`, `fast = 4`.
  - Step 3: `slow = 2`, `fast = 2` $\rightarrow$ meet at `2`.

**Final Output:** `2`

### 4. Why This Works

If the distance from `0` to the cycle entry `D` is $F$, the cycle length is $C$, and the Phase 1 meeting point is $a$ steps past $D$, then $2(F + a) - (F + a) = kC \implies F = kC - a$, so walking $F$ steps from `0` and $F$ steps from the meeting point reaches `D` simultaneously.

### 5. Important Edge Cases

- **Duplicate appears more than twice (`{2, 2, 2, 2, 2}`):** Graph points `0 -> 2 -> 2` (self-loop at `2`); Phase 1 meets at `2` and Phase 2 returns `2`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Phase 1 and Phase 2 each take at most `n` pointer hops. |
| **Space** | $O(1)$ | Read-only access to `nums` with two integer pointers. |

> **Interview Pattern:** Index-as-Pointer Cycle Detection (`Linked List Cycle II` on Array). When `nums` has `n + 1` values in `[1, n]` and cannot be modified, interpret `i -> nums[i]` as a linked list with a cycle.
