---
title: Reverse Nodes in k-Group
order: 52
subsection: "Linked Lists"
difficulty: Hard
leetcode: https://leetcode.com/problems/reverse-nodes-in-k-group/
tags: [dsa, cpp, faang-160, linked-list]
---

# LeetCode 25 — Reverse Nodes in k-Group

**LeetCode:** [Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/)

## Problem

Given the `head` of a linked list, reverse the nodes of the list `k` at a time and return the modified list. `k` is a positive integer less than or equal to the length of the linked list. If the number of nodes is not a multiple of `k`, left-out nodes at the end should **remain as-is**. Solve in **$O(1)$ extra memory**.

**Example:**
```text
Input:  head = 1 -> 2 -> 3 -> 4 -> 5, k = 2
Output: 2 -> 1 -> 4 -> 3 -> 5
Explanation: Full groups {1, 2} and {3, 4} are reversed in-place; trailing {5} (< k nodes) stays untouched.
```

---

## Optimal Approach: Iterative Chunk Lookahead + In-Place Segment Reversal ($O(1)$ Space)

### 1. Core Intuition

Use a stack-allocated `ListNode dummy(0, head)` and maintain `prevGroupTail` (the last node of the previously finalized group):
1. **Lookahead availability check:** Walk `kth` forward `k` steps starting from `prevGroupTail`. If `kth == nullptr`, fewer than `k` nodes remain—`break` immediately!
2. **Reverse `k` nodes in-place:** Save `nextGroupHead = kth->next`. Initialize `prev = nextGroupHead` and `curr = prevGroupTail->next`, then flip links until `curr == nextGroupHead`—this simultaneously reverses the group **and** links its new tail directly to `nextGroupHead`!
3. **Reconnect group boundaries:**
   - Save `reversedTail = prevGroupTail->next` (the group's original head, now its tail).
   - Link `prevGroupTail->next = kth` (now the group's new head).
   - Advance `prevGroupTail = reversedTail` for the next iteration.

### 2. Optimal C++ Solution

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode* next) : val(x), next(next) {}
};

class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        if (head == nullptr || k <= 1) return head;

        ListNode dummy(0, head);
        ListNode* prevGroupTail = &dummy;

        while (true) {
            ListNode* kth = prevGroupTail;
            for (int i = 0; i < k && kth != nullptr; ++i) {
                kth = kth->next;
            }
            if (kth == nullptr) break;

            ListNode* nextGroupHead = kth->next;
            ListNode* prev = nextGroupHead;
            ListNode* curr = prevGroupTail->next;

            while (curr != nextGroupHead) {
                ListNode* nxt = curr->next;
                curr->next = prev;
                prev = curr;
                curr = nxt;
            }

            ListNode* reversedTail = prevGroupTail->next;
            prevGroupTail->next = kth;
            prevGroupTail = reversedTail;
        }

        return dummy.next;
    }
};
```

### 3. Detailed Dry Run

**Input:** `1 -> 2 -> 3 -> 4 -> 5`, `k = 3`

- Init: `dummy -> 1 -> 2 -> 3 -> 4 -> 5`, `prevGroupTail = dummy`.
- **Group 1:**
  - `kth` advances 3 steps to `3`; `nextGroupHead = 4`.
  - Reverse `1 -> 2 -> 3` with initial `prev = 4` $\rightarrow$ `3 -> 2 -> 1 -> 4 -> 5`.
  - `reversedTail = 1`, `dummy->next = 3`, `prevGroupTail = 1`.
- **Group 2:**
  - `kth` advances 2 steps (`4 -> 5`), 3rd step hits `nullptr` $\rightarrow$ `break`!
- Returns `dummy.next` (`3 -> 2 -> 1 -> 4 -> 5`).

**Final Output:** `3 -> 2 -> 1 -> 4 -> 5`

### 4. Why This Works

Seeding `prev = nextGroupHead` before reversing the $k$-node segment automatically wires the reversed chunk's tail (`reversedTail`) to the start of the next group, avoiding a separate tail-stitching pass and achieving strict $O(1)$ space (unlike recursion, which uses $O(n / k)$ stack frames).

### 5. Important Edge Cases & Follow-Ups

- **`k == 1` or `k == n`:** When `k == 1`, returns `head` immediately; when `k == n`, reverses the entire list once and stops on the next lookahead check.
- **Follow-up — Reverse trailing remainder (`< k` nodes) as well:** Replace `if (kth == nullptr) break;` by stopping `kth` at the final non-null node whenever `prevGroupTail->next != nullptr`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Each node is visited once during lookahead and once during pointer reversal ($2n$ steps total). |
| **Space** | $O(1)$ | Iterative chunk reversal uses constant stack memory. |

> **Interview Pattern:** Lookahead + `prev = nextGroupHead` Segment Reversal. Seeding `prev` with `nextGroupHead` handles both internal reversal and forward group reconnection in one loop.
