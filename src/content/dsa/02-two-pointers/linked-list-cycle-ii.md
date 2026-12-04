---
title: Linked List Cycle II
order: 11
subsection: Two Pointers
difficulty: Medium
tags: [dsa, cpp, two-pointers, linked-list, math]
---

# LeetCode 142 — Linked List Cycle II

**LeetCode:** [#142 Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/) · Medium

## Problem

Given the `head` of a linked list, return the node where the cycle begins. If there is no cycle, return `nullptr`. Do not modify the linked list.

**Example:**
```text
Input:  head = [3, 2, 0, -4], tail connects to node index 1 (value 2)
Output: Node with value 2
Explanation: There is a cycle in the linked list, where tail connects to the second node.
```

---

## Optimal Approach: Two-Phase Floyd's Cycle Detection

### 1. Core Intuition

Let:
- $L$ = distance from `head` to the cycle entry node.
- $d$ = distance from the cycle entry node to the first collision point of `slow` and `fast`.
- $C$ = total length of the cycle.

At the moment `slow` and `fast` collide:
- Distance traveled by `slow`: $D_{\text{slow}} = L + d$
- Distance traveled by `fast`: $D_{\text{fast}} = L + d + kC$ (for some integer $k \ge 1$)

Since `fast` moves at twice the speed of `slow`:
$$2(L + d) = L + d + kC \implies L + d = kC \implies L = (k - 1)C + (C - d)$$

This equation means: **the distance $L$ from `head` to the cycle start equals the remaining distance $C - d$ from the collision point forward to the cycle start** (modulo full laps $C$). Resetting `slow = head` and advancing both `slow` and `fast` by **1 step** at a time makes them meet at the exact cycle entry!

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

        // Phase 1: Detect if a cycle exists and find the collision point
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;

            if (slow == fast) {
                // Phase 2: Reset slow to head and advance both 1 step at a time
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

- **Phase 1 (Find Collision):**
  - Start: `slow = 3, fast = 3`
  - Step 1: `slow = 2, fast = 0`
  - Step 2: `slow = 0, fast = 2`
  - Step 3: `slow = -4, fast = -4` $\rightarrow$ collision at `-4` ($d = 2$ steps past `2`).
- **Phase 2 (Locate Cycle Entry):**
  - Reset `slow = 3`, keep `fast = -4`.
  - Step 1: `slow` moves `3 -> 2` ($L = 1$ step); `fast` moves `-4 -> 2` ($C - d = 3 - 2 = 1$ step).
  - `slow == fast == Node(2)` $\rightarrow$ return `Node(2)`.

### 4. Why This Works

Phase 1 proves a cycle exists and stops at a meeting node offset by $d$ from the entry. Because $L \equiv -d \pmod C$, walking $L$ steps from `head` and $L$ steps from the meeting node lands both pointers at the cycle start node simultaneously.

### 5. Important Edge Cases

- **Cycle starts at `head` ($L = 0$):** `1 -> 2 -> 1` $\rightarrow$ `slow` and `fast` collide right at `Node(1)`; Phase 2's `while (slow != fast)` immediately exits and returns `Node(1)`.
- **No cycle:** `fast` hits `nullptr` in Phase 1 and returns `nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Phase 1 takes at most $2n$ steps; Phase 2 takes $L &lt; n$ steps. |
| **Space** | $O(1)$ | No hash set or node modification required. |

&gt; **Interview Pattern:** Two-Phase Floyd's Cycle Entry. Always know the $2(L + d) = L + d + kC \implies L = (k-1)C + (C - d)$ derivation—interviewers frequently ask you to prove why resetting `slow = head` lands on the cycle start.
