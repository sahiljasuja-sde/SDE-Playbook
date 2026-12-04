---
title: Copy List with Random Pointer
order: 50
subsection: "Linked Lists"
difficulty: Medium
leetcode: https://leetcode.com/problems/copy-list-with-random-pointer/
tags: [dsa, cpp, faang-160, linked-list, hash-map]
---

# LeetCode 138 — Copy List with Random Pointer

**LeetCode:** [Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/)

## Problem

A linked list of length $n$ is given where each node contains an additional `random` pointer that can point to any node in the list or `nullptr`. Construct a **deep copy** of the list and return the head of the copied linked list.

**Example:**
```text
Input:  [[7, null], [13, 0], [11, 4], [10, 2], [1, 0]]
Output: Deep-copied list with identical next/random topology and completely new Node instances.
```

---

## Optimal Approach: Three-Pass Interleaved In-Place Node Duplication ($O(1)$ Auxiliary Space)

### 1. Core Intuition

Instead of storing `unordered_map<Node*, Node*> clones` ($O(n)$ extra space), temporarily interleave each cloned node `A'` immediately after its original node `A` (`A -> A' -> B -> B' -> ...`) so that `curr->next` acts as an implicit $O(1)$ lookup map:
1. **Pass 1 (Interleave clones):** For each original node `curr`, insert `clone = new Node(curr->val)` right after `curr`.
2. **Pass 2 (Assign `random` pointers):** For each original node `curr`, if `curr->random != nullptr`, its clone's random target is `curr->random->next` (`curr->next->random = curr->random->next`).
3. **Pass 3 (Demux lists):** Unweave the interleaved chain back into the intact original list and the standalone deep-copied list.

### 2. Optimal C++ Solution

```cpp
class Node {
public:
    int val;
    Node* next;
    Node* random;

    Node(int _val) : val(_val), next(nullptr), random(nullptr) {}
};

class Solution {
public:
    Node* copyRandomList(Node* head) {
        if (head == nullptr) return nullptr;

        // Pass 1: Insert cloned nodes immediately after originals (A -> A' -> B -> B')
        for (Node* curr = head; curr != nullptr; curr = curr->next->next) {
            Node* clone = new Node(curr->val);
            clone->next = curr->next;
            curr->next = clone;
        }

        // Pass 2: Wire random pointers using curr->next as O(1) clone lookup
        for (Node* curr = head; curr != nullptr; curr = curr->next->next) {
            if (curr->random != nullptr) {
                curr->next->random = curr->random->next;
            }
        }

        // Pass 3: Separate original list and cloned list
        Node dummy(0);
        Node* cloneTail = &dummy;
        for (Node* curr = head; curr != nullptr; curr = curr->next) {
            Node* clone = curr->next;
            curr->next = clone->next;
            cloneTail->next = clone;
            cloneTail = clone;
        }

        return dummy.next;
    }
};
```

### 3. Detailed Dry Run

**Input:** `A(val=7, rand=null) -> B(val=13, rand=A)`

1. **Pass 1:** `A -> A' -> B -> B' -> nullptr`.
2. **Pass 2:**
   - `curr = A`: `A->random == nullptr` $\rightarrow$ `A'->random = nullptr`.
   - `curr = B`: `B->random == A` $\rightarrow$ `B'->random = A->next = A'`.
3. **Pass 3:**
   - `curr = A`: `A->next = B`, `cloneTail->next = A'`, advances `curr = B`.
   - `curr = B`: `B->next = nullptr`, `cloneTail->next = B'`, advances `curr = nullptr`.
   - Original: `A -> B`; Clone: `A' -> B'` with `B'->random == A'`.

### 4. Why This Works

Interleaving `A'` right after `A` embeds the `orig -> clone` bijection directly into the list's `next` pointers, achieving $O(1)$ auxiliary space while restoring the original list untouched.

### 5. Important Edge Cases & Follow-Ups

- **Empty list (`head == nullptr`) or self-looping `random` (`A->random == A`):** `curr->next->random = curr->random->next` sets `A'->random = A'`, pointing cleanly to the clone rather than the original node.
- **Follow-up — Read-only input list:** If mutating `head` temporarily is prohibited, fall back to a two-pass `unordered_map<Node*, Node*>` in $O(n)$ time and $O(n)$ auxiliary space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Three linear passes over the $n$ nodes. |
| **Space** | $O(1)$ auxiliary | Uses no hash map or recursion stack beyond the $n$ newly allocated output nodes. |

> **Interview Pattern:** Topological Interleaving (`A -> A' -> B -> B'`). Classic technique to replace an $O(n)$ node-mapping hash table with temporary structural adjacency.
