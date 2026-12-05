---
title: Reverse Nodes in k-Group – LeetCode 25 (Hard)
order: 4
subsection: DSA
---

# Reverse Nodes in k-Group – LeetCode 25 (Hard)

* **LeetCode Link:** [LeetCode 25 – Reverse Nodes in k-Group](https://leetcode.com/problems/reverse-nodes-in-k-group/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal + Group Boundary Stitching
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, ByteDance, Uber

---

## 1. Problem Statement
Given the `head` of a linked list, **reverse the nodes of the list `k` at a time**, and return the **modified list**.

* `k` is a positive integer and is less than or equal to the length of the linked list.
* If the number of nodes is **not a multiple of `k`**, then **left-out nodes, in the end, should remain as-is** (not reversed).
* You may **not** alter the values in the list's nodes; only nodes themselves may be changed.

### Examples
* **Example 1:** `head = [1, 2, 3, 4, 5], k = 2` $\rightarrow$ Output: `[2, 1, 4, 3, 5]` (node `5` stays unreversed)
* **Example 2:** `head = [1, 2, 3, 4, 5], k = 3` $\rightarrow$ Output: `[3, 2, 1, 4, 5]` (nodes `4, 5` stay `[4, 5]`)

---

## 2. Key Intuition

For each group starting right after `groupPrev` (initially `&dummy`):
1. **Verify `k` nodes exist:** Walk a probe pointer `kth = groupPrev` forward `k` steps (`while (kth != nullptr && count < k)`). If `kth == nullptr`, fewer than `k` nodes remain $\rightarrow$ `break`!
2. **Identify boundaries:**
   * `groupNext = kth->next` (first node of the next group).
   * `prev = groupNext` (initializing `prev` to `groupNext` automatically links the reversed group's new tail directly to `groupNext`!).
   * `curr = groupPrev->next` (first node of current group; will become the new tail after reversal).
3. **Reverse `k` nodes:** While `curr != groupNext`, flip `curr->next = prev` and advance `prev`, `curr`.
4. **Update `groupPrev`:** Connect `groupPrev->next = kth` (which is the new head of the reversed group), then set `groupPrev = curr` (which equals `groupNext`, the node right before the next group) and repeat!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4 -> 5`, `k = 2`:
* **Group 1 (`groupPrev = dummy`):**
  * `kth` advances 2 steps $\rightarrow$ lands on node `2` (`groupNext = 3`).
  * Reverse `1 -> 2` with `prev = 3`: `1->next = 3`, `2->next = 1`.
  * `dummy->next = 2`; `groupPrev` moves to old `1` (now tail of group 1). List: `2 -> 1 -> 3 -> 4 -> 5`.
* **Group 2 (`groupPrev = 1`):**
  * `kth` advances 2 steps $\rightarrow$ lands on node `4` (`groupNext = 5`).
  * Reverse `3 -> 4` with `prev = 5`: `3->next = 5`, `4->next = 3`.
  * `1->next = 4`; `groupPrev` moves to old `3`. List: `2 -> 1 -> 4 -> 3 -> 5`.
* **Group 3 (`groupPrev = 3`):**
  * Only 1 node (`5`) remains; `kth` hits `nullptr` before `k = 2` steps $\rightarrow$ `break`!
* Final list: **`2 -> 1 -> 4 -> 3 -> 5`**.

---

## 4. C++ Solution (Iterative, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* reverseKGroup(ListNode* head, int k) {
        if (head == nullptr || k <= 1) {
            return head;
        }

        ListNode dummy(0);
        dummy.next = head;
        ListNode* groupPrev = &dummy;

        while (true) {
            // 1. Check if at least k nodes remain
            ListNode* kth = groupPrev;
            for (int i = 0; i < k && kth != nullptr; ++i) {
                kth = kth->next;
            }
            if (kth == nullptr) {
                break; // Fewer than k nodes left; leave them untouched
            }

            ListNode* groupNext = kth->next;

            // 2. Reverse k nodes in-place; `prev` starts at `groupNext`
            ListNode* prev = groupNext;
            ListNode* curr = groupPrev->next;

            while (curr != groupNext) {
                ListNode* nextTemp = curr->next;
                curr->next = prev;
                prev = curr;
                curr = nextTemp;
            }

            // 3. Reconnect previous group to new group head (`kth`) and advance `groupPrev`
            ListNode* oldGroupHead = groupPrev->next;
            groupPrev->next = kth;
            groupPrev = oldGroupHead;
        }

        return dummy.next;
    }
};

```

### Line-by-Line Explanation

ListNode* prev = groupNext;: By starting prev at groupNext instead of nullptr, the first node reversed (oldGroupHead) automatically gets oldGroupHead->next = groupNext.groupPrev->next = kth; groupPrev = oldGroupHead;: After reversing [oldGroupHead ... kth], kth is the new head of this group and oldGroupHead is the new tail—so oldGroupHead becomes the groupPrev anchor for the next group.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each node is visited at most a constant number of times (once while finding kth and once during reversal).

**Space Complexity:** $O(1)$ — uses only constant pointer variables.

## 6. Common Mistakes to Avoid

- **Reversing partial tail groups when fewer than k nodes remain:** Always verify kth != nullptr after stepping k times before reversing
- **Setting groupPrev = kth instead of oldGroupHead:** After reversing, kth is at the front of the group, while oldGroupHead is at the back right before groupNext.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you change this if left-over nodes at the end should be reversed too?

**A:** Stop the kth loop when kth->next == nullptr rather than breaking on kth == nullptr, and reverse whatever 1 .. k nodes remain

---
