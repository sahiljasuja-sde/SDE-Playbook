---
title: Linked List Cycle II – LeetCode 142 (Medium)
order: 3
subsection: DSA
---

# Linked List Cycle II – LeetCode 142 (Medium)

* **LeetCode Link:** [LeetCode 142 – Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, ByteDance, Goldman Sachs

---

## 1. Problem Statement
Given the `head` of a linked list, return the **node where the cycle begins**. If there is no cycle, return `nullptr`.

Do **not** modify the linked list, and solve it using **$O(1)$ extra memory**.

### Examples
* **Example 1:** `3 -> 2 -> 0 -> -4` (where `-4` points back to `2`) $\rightarrow$ Output: Node with value `2` (index 1).
* **Example 2:** `1 -> 2` (where `2` points back to `1`) $\rightarrow$ Output: Node with value `1` (index 0).
* **Example 3:** `1 -> nullptr` $\rightarrow$ Output: `nullptr`.

---

## 2. Key Intuition & Mathematical Proof

Suppose the list has:
* Non-cyclic prefix length from `head` to cycle entry = $F$.
* Distance from cycle entry to the first collision point = $a$.
* Remaining distance from the collision point back to cycle entry = $b$.
* Total cycle length $C = a + b$.

When `slow` (1 step/turn) and `fast` (2 steps/turn) meet inside the cycle:
* `slow` has walked $F + a$ steps.
* `fast` has walked $F + a + kC$ steps (having completed $k \ge 1$ full cycles).

Since `fast` moves twice as fast as `slow`:
$$2(F + a) = F + a + kC$$
$$F + a = kC$$
$$F = kC - a = (k - 1)C + (C - a) = (k - 1)C + b$$

**What does $F = (k - 1)C + b$ mean?**
If we place a pointer `entry` at `head` and leave `slow` at the meeting point, and advance **both by 1 step at a time**:
* After $F$ steps, `entry` reaches the **cycle start**.
* After $F = (k - 1)C + b$ steps, `slow` completes $(k - 1)$ full loops plus $b$ remaining steps—landing **at the exact same cycle start node**!

---

## 3. Detailed Step-by-Step Walkthrough

Consider `3 -> 2 -> 0 -> -4` where `-4 -> 2`:
* Here $F = 1$ (`3 -> 2`), cycle length $C = 3$ (`2 -> 0 -> -4 -> 2`).

### Phase 1: Detect Collision
| Iteration | `slow` | `fast` | Action |
| :--- | :--- | :--- | :--- |
| Initial | `3` | `3` | Both at `head` |
| 1 | `2` | `0` | `slow: 3->2`, `fast: 3->2->0` |
| 2 | `0` | `2` | `slow: 2->0`, `fast: 0->-4->2` |
| 3 | `-4` | `-4` | `slow: 0->-4`, `fast: 2->0->-4` $\rightarrow$ **Collision at `-4`!** ($a = 2, b = 1$) |

### Phase 2: Find Cycle Entry
Initialize `entry = head` (`3`), keep `slow` at `-4`. Move both 1 step at a time:
| Step | `entry` | `slow` | `entry == slow`? |
| :--- | :--- | :--- | :--- |
| Initial | `3` | `-4` | No |
| 1 | `2` | `2` | **Yes!** Both meet at node `2` $\rightarrow$ return node `2` |

---

## 4. C++ Solution (Optimal $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode *detectCycle(ListNode *head) {
        ListNode *slow = head, *fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;

            if (slow == fast) {
                ListNode* entry = head;
                while (entry != slow) {
                    entry = entry->next;
                    slow = slow->next;
                }
                return entry;
            }
        }

        return nullptr;
    }
};

```

### Line-by-Line Explanation

while (fast != nullptr && fast->next != nullptr): Safely advances slow by 1 and fast by 2 until either fast hits nullptr (acyclic) or slow == fast.

ListNode* entry = head; while (entry != slow): Both pointers advance 1 node per step (entry = entry->next; slow = slow->next;) until their addresses match at the cycle entry.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — Phase 1 takes at most $N$ steps; Phase 2 takes $F < N$ steps.

**Space Complexity:** $O(1)$ — only three pointer variables (slow, fast, entry).

## 6. Common Mistakes to Avoid

- **Checking if (slow == fast) before moving pointers in the first iteration:** Both start at head, so checking before advancing immediately triggers a false positive!
- **Always advance first, then compare.

Not returning nullptr when while terminates:** If no cycle exists, fast reaches the end and the function must return nullptr.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you find the length of the cycle once slow == fast?

**A:** Keep fast fixed at the meeting node and advance slow = slow->next while incrementing len until slow == fast again. That takes $O(C)$ time and $O(1)$ space.

**Q:** Where is this exact algorithm applied outside linked lists?

**A:** LeetCode 287 (Find the Duplicate Number) treats an array nums of $n + 1$ integers in $[1, n]$ as a functional graph i -> nums[i], finding the duplicate entry point in $O(N)$ time and $O(1)$ space without mutating the array

---
