---
title: Linked List Cycle
order: 10
subsection: Two Pointers
difficulty: Easy
tags: [dsa, cpp, two-pointers, linked-list]
---

# LeetCode 141 — Linked List Cycle

**LeetCode:** [#141 Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) · Easy

## Problem

Given `head`, the head of a linked list, determine if the linked list has a cycle in it. Return `true` if there is a cycle in the linked list; otherwise, return `false`.

Solve it using $O(1)$ (constant) memory.

**Example:**
```text
Input:  head = [3, 2, 0, -4], tail connects to node index 1 (value 2)
Output: true
Explanation: There is a cycle in the linked list, where the tail connects to the 1st node (0-indexed).
```

---

## Optimal Approach: Floyd's Tortoise and Hare (Fast &amp; Slow Pointers)

### 1. Core Intuition

Storing visited `ListNode*` pointers in an `unordered_set` takes $O(n)$ space. Instead, move two pointers at different speeds:
- `slow` advances **1 node** per step (`slow = slow->next`).
- `fast` advances **2 nodes** per step (`fast = fast->next->next`).

If the list terminates (`fast == nullptr` or `fast->next == nullptr`), there is no cycle. If there is a cycle, both pointers enter the loop and `fast` closes the gap to `slow` by $2 - 1 = 1$ node per iteration until they collide (`slow == fast`).

### 2. Optimal C++ Solution

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};

class Solution {
public:
    bool hasCycle(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;

            if (slow == fast) {
                return true;
            }
        }

        return false;
    }
};
```

### 3. Detailed Dry Run

**Input:** `3 -> 2 -> 0 -> -4 -> (back to 2)`  
**Initially:** `slow = 3`, `fast = 3`

- **Iteration 1:**
  - `slow` moves `3 -> 2`.
  - `fast` moves `3 -> 2 -> 0`.
  - `slow (2) != fast (0)`.
- **Iteration 2:**
  - `slow` moves `2 -> 0`.
  - `fast` moves `0 -> -4 -> 2`.
  - `slow (0) != fast (2)`.
- **Iteration 3:**
  - `slow` moves `0 -> -4`.
  - `fast` moves `2 -> 0 -> -4`.
  - `slow (-4) == fast (-4)` $\rightarrow$ collision detected! Immediately return `true`.

### 4. Why This Works

Suppose a cycle of length $C$ exists. Once `slow` enters the cycle, `fast` is already inside the cycle at some clockwise distance $d \in [0, C - 1]$ behind `slow`. On every step, `fast` moves 2 nodes and `slow` moves 1 node, reducing the distance from $d$ to $(d - 1) \bmod C$. After at most $C$ steps, the distance reaches $0$ and `slow == fast`.

### 5. Important Edge Cases

- **Empty list:** `head == nullptr` $\rightarrow$ `while` condition fails immediately and returns `false` without null dereference.
- **Single node without cycle:** `head = [1]` $\rightarrow$ `fast->next == nullptr` terminates cleanly and returns `false`.
- **Single node self-loop:** `1 -> 1` $\rightarrow$ after 1 step `slow = 1, fast = 1`, returns `true`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | `slow` travels at most $n$ nodes before entering the cycle and at most $C \le n$ steps inside it. |
| **Space** | $O(1)$ | Only two pointer variables (`slow` and `fast`) are used. |

&gt; **Interview Pattern:** Floyd's Fast &amp; Slow Pointers. Whenever you need to detect a loop or find the midpoint of a linked structure in $O(1)$ space, advance two pointers at a $1:2$ speed ratio.
