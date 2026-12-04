---
title: Linked List Cycle II
order: 47
subsection: "Linked Lists"
difficulty: Medium
leetcode: https://leetcode.com/problems/linked-list-cycle-ii/
tags: [dsa, cpp, faang-160, linked-list, two-pointers]
---

# LeetCode 142 — Linked List Cycle II

**LeetCode:** [Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/)

## Problem

Given the `head` of a linked list, return the **node where the cycle begins**. If there is no cycle, return `nullptr`. Solve it using **$O(1)$ memory**.

**Example:**
```text
Input:  head = 3 -> 2 -> 0 -> -4 (tail connects back to node index 1, value 2)
Output: Node with value 2
Explanation: Once fast and slow intersect inside the cycle, resetting slow to head and advancing both 1x meets at the cycle entry.
```

---

## Optimal Approach: Floyd's Tortoise & Hare Cycle-Entry Convergence

### 1. Core Intuition

Let $L$ be the distance from `head` to the cycle entry, $C$ be the cycle length, and $X$ be the distance from the cycle entry to the first meeting point of `slow` (1 step/turn) and `fast` (2 steps/turn). When they collide:
$$2 \cdot \text{dist}(\text{slow}) = \text{dist}(\text{fast}) \implies 2(L + X) = L + X + kC \implies L = kC - X = (k - 1)C + (C - X)$$

Thus, the distance $L$ from `head` to the cycle start equals the remaining distance around the cycle from the meeting point back to the cycle start!
1. Advance `slow = slow->next` and `fast = fast->next->next` until `slow == fast` (if `fast == nullptr || fast->next == nullptr`, return `nullptr`).
2. Reset `slow = head`, then advance both `slow = slow->next` and `fast = fast->next` at **1x speed** until `slow == fast`.
3. Return `slow`.

### 2. Optimal C++ Solution

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};

class Solution {
public:
    ListNode* detectCycle(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;

            if (slow == fast) {
                slow = head;
                while (slow != fast) {
                    slow = slow->next;
                    fast = fast->next;
                }
                return slow;
            }
        }

        return nullptr;
    }
};
```

### 3. Detailed Dry Run

**Input:** `3 -> 2 -> 0 -> -4 -> (back to 2)` ($L = 1$, $C = 3$)

- Phase 1 (Detection):
  - Step 1: `slow = 2`, `fast = 0`.
  - Step 2: `slow = 0`, `fast = 2`.
  - Step 3: `slow = -4`, `fast = -4` $\rightarrow$ intersection at node `-4` ($X = 2$).
- Phase 2 (Entry Convergence):
  - Reset `slow = head (3)`, keep `fast = -4`.
  - Step 1: `slow = 2`, `fast = 2` $\rightarrow$ `slow == fast`! Returns node `2`.

**Final Output:** Node `2`

### 4. Why This Works

Because `fast` closes the gap with `slow` by 1 node per step inside the cycle, they are guaranteed to meet within at most $C$ steps once `slow` enters the loop, and the algebraic identity $L \equiv -X \pmod C$ aligns both pointers at the cycle entrance.

### 5. Important Edge Cases & Follow-Ups

- **Cycle starts at `head` ($L = 0$):** Both pointers meet at `head`, `slow = head` immediately equals `fast`, and Phase 2 returns `head` in 0 extra steps.
- **Single-node list with no cycle (`1 -> nullptr`):** `fast->next == nullptr` terminates Phase 1 and returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Phase 1 takes at most $L + C \le n$ steps; Phase 2 takes exactly $L < n$ steps. |
| **Space** | $O(1)$ | Uses only two pointers (`slow` and `fast`) without a visited hash set. |

> **Interview Pattern:** Floyd's Cycle Entry Convergence ($L = kC - X$). Same algorithm solves LC 287 (Find the Duplicate Number) in $O(n)$ time and $O(1)$ space.
