---
title: Find the Duplicate Number
order: 13
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, cycle-detection, array]
---

# LeetCode 287 — Find the Duplicate Number

**LeetCode:** [#287 Find the Duplicate Number](https://leetcode.com/problems/find-the-duplicate-number/) · Medium

## Problem

Given an array of integers `nums` containing `n + 1` integers where each integer is in the range `[1, n]` inclusive, there is only **one repeated number** in `nums`. Return this repeated number.

You must solve the problem **without modifying** the array `nums` and using only **$O(1)$ extra space**.

**Example:**
```text
Input:  nums = {1, 3, 4, 2, 2}
Output: 2
```

---

## Optimal Approach: Functional Graph + Floyd's Cycle Entry

### 1. Core Intuition

Treat `nums` as a directed linked list where index `i` has a next pointer to `nums[i]`:
$$i \rightarrow nums[i]$$

1. Because every value in `nums` lies in `[1, n]`, every index `0..n` points to a valid index in `1..n` (never out of bounds).
2. By the pigeonhole principle ($n + 1$ edges pointing into $n$ destinations `{1..n}`), at least two indices point to the same value `d`—meaning node `d` has **in-degree $\ge 2$** and is the exact **entry point of a cycle**.
3. Index `0` has **in-degree $0$** (since $0 \notin [1, n]$), so starting at `0` guarantees we begin outside the cycle and walk into `d`.

This reduces the problem identically to **Linked List Cycle II**!

### 2. Optimal C++ Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = nums[0];
        int fast = nums[nums[0]];

        // Phase 1: Find collision inside the cycle
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[nums[fast]];
        }

        // Phase 2: Reset slow to start (index 0) and advance both 1 step at a time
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
**Graph transitions:** `0 -> 1 -> 3 -> 2 -> 4 -> 2` (cycle is `2 <-> 4`, entry is `2`)

- **Phase 1 (Find Collision):**
  - Start: `slow = nums[0] = 1`, `fast = nums[nums[0]] = nums[1] = 3`
  - Step 1: `slow = nums[1] = 3`, `fast = nums[nums[3]] = nums[2] = 4`
  - Step 2: `slow = nums[3] = 2`, `fast = nums[nums[4]] = nums[2] = 4`
  - Step 3: `slow = nums[2] = 4`, `fast = nums[nums[4]] = nums[2] = 4` $\rightarrow$ `slow == fast == 4`.
- **Phase 2 (Locate Cycle Entry):**
  - Reset `slow = 0`, keep `fast = 4`.
  - Step 1: `slow = nums[0] = 1`, `fast = nums[4] = 2`.
  - Step 2: `slow = nums[1] = 3`, `fast = nums[2] = 4`.
  - Step 3: `slow = nums[3] = 2`, `fast = nums[4] = 2` $\rightarrow$ `slow == fast == 2`.

**Final Output:** `2`

### 4. Why This Works

Because `nums` is read-only and $O(1)$ auxiliary space is required, sorting (`O(n log n)` + mutates array), negation marking (mutates array), and hash sets (`O(n)` space) are ruled out. Modeling `i -> nums[i]` maps the duplicate value to the unique node with multiple incoming edges, which Floyd's Phase 2 locates in $O(n)$ time.

### 5. Important Edge Cases

- **Duplicate repeated more than twice:** `nums = {2, 2, 2, 2, 2}` $\rightarrow$ `0 -> 2 -> 2`; Phase 1 collides at `2`, Phase 2 walks `0 -> 2` and `2 -> 2`, returning `2`.
- **Minimum size ($n = 1$):** `nums = {1, 1}` $\rightarrow$ `0 -> 1 -> 1`, returns `1`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Both Floyd phases traverse at most $O(n)$ index transitions. |
| **Space** | $O(1)$ | Read-only access to `nums` with two integer pointers. |

&gt; **Interview Pattern:** Array-as-Pointer Cycle Detection. Whenever an array of size $n + 1$ holds values in `[1, n]` and must stay read-only in $O(1)$ space, treat `nums[i]` as a next pointer and run Floyd's cycle-entry algorithm.
