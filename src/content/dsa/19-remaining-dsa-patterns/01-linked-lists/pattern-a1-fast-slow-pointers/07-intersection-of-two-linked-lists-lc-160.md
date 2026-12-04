---
title: Intersection of Two Linked Lists – LeetCode 160 (Easy)
order: 8
subsection: DSA
---

# Intersection of Two Linked Lists – LeetCode 160 (Easy)

* **LeetCode Link:** [LeetCode 160 – Intersection of Two Linked Lists](https://leetcode.com/problems/intersection-of-two-linked-lists/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Two Pointers / Path Equalization
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, Goldman Sachs

---

## 1. Problem Statement
Given the heads of two singly linked-lists `headA` and `headB`, return the **node at which the two lists intersect**. If the two linked lists have no intersection at all, return `nullptr`.

* The lists must retain their original structure after the function returns.
* Note: Intersection is defined by **node reference (memory address)**, not node value.
* **Follow-up:** Solve in **$O(M + N)$ time** and **$O(1)$ memory**.

### Examples
* **Example 1:** List 

**A:** `4 -> 1 -> [8 -> 4 -> 5]`, List B: `5 -> 6 -> 1 -> [8 -> 4 -> 5]` $\rightarrow$ Output: Node `8`
* **Example 2:** List 

**A:** `2 -> 6 -> 4`, List B: `1 -> 5` $\rightarrow$ Output: `nullptr`

---

## 2. Key Intuition: Path-Length Equalization (`A + B` vs. `B + A`)

Why don't two pointers `pA = headA` and `pB = headB` meet directly on the first pass? Because the prefix before the intersection may have **different lengths**:
* Let List A have unique prefix length $a$ and shared suffix length $c$ (total length $M = a + c$).
* Let List B have unique prefix length $b$ and shared suffix length $c$ (total length $N = b + c$).

If `pA` traverses **List A followed by List B**, and `pB` traverses **List B followed by List A**:
* Distance traveled by `pA` to reach the intersection = $(a + c) + b = a + b + c$.
* Distance traveled by `pB` to reach the intersection = $(b + c) + a = a + b + c$.

**Both pointers travel the exact same number of steps ($a + b + c$) and collide at the intersection node!**
What if there is **no intersection** ($c = 0$)?
* `pA` travels $M + N$ steps and lands on `nullptr`.
* `pB` travels $N + M$ steps and lands on `nullptr` at the **exact same iteration** (`pA == pB == nullptr`), exiting the loop cleanly!

---

## 3. Detailed Step-by-Step Walkthrough

Consider List 

**A:** `4 -> 1 -> 8 -> 4 -> 5` ($a = 2, c = 3$) and List B: `5 -> 6 -> 1 -> 8 -> 4 -> 5` ($b = 3, c = 3$):

| Step | `pA` | `pB` | Notes |
| :--- | :--- | :--- | :--- |
| Init | `4` (A) | `5` (B) | Start at respective heads |
| 1 | `1` (A) | `6` (B) | Advance both |
| 2 | `8` (shared) | `1` (B) | Advance both |
| 3 | `4` (shared) | `8` (shared) | Advance both |
| 4 | `5` (shared) | `4` (shared) | Advance both |
| 5 | `nullptr` | `5` (shared) | `pA` reaches end of A |
| 6 | `5` (B) | `nullptr` | `pA` switches to `headB`; `pB` reaches end of B |
| 7 | `6` (B) | `4` (A) | `pB` switches to `headA` |
| 8 | `1` (B) | `1` (A) | Advance both |
| 9 | **`8` (shared)** | **`8` (shared)** | **`pA == pB`** $\rightarrow$ return node `8`! |

---

## 4. C++ Solution (Optimal $O(M + N)$ Time, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode *getIntersectionNode(ListNode *headA, ListNode *headB) {
        if (headA == nullptr || headB == nullptr) {
            return nullptr;
        }

        ListNode* pA = headA;
        ListNode* pB = headB;

        while (pA != pB) {
            pA = (pA == nullptr) ? headB : pA->next;
            pB = (pB == nullptr) ? headA : pB->next;
        }

        return pA;
    }
};

```

### Line-by-Line Explanation

pA = (pA == nullptr) ? headB : pA->next;:Notice that pA must pass through nullptr for one step before jumping to headB! That nullptr step ensures non-intersecting lists meet at nullptr == nullptr after $M + N$ steps instead of looping infinitely.

## 5. Complexity Analysis

**Time Complexity:** $O(M + N)$ — each pointer visits at most $M + N$ nodes.

**Space Complexity:** $O(1)$ — uses only two pointer variables.

## 6. Common Mistakes to Avoid

- **Switching pA when pA->next == nullptr instead of pA == nullptr:** If the two lists do not intersect and have different lengths, skipping the nullptr state causes pA and pB to cycle back and forth forever (while (p
- **A != pB) becomes an infinite loop!).

Comparing pA->val == pB->val:** Two lists can share identical integer values before actually merging into the same physical node.

## 7. Interview Follow-Ups & Q&A

**Q:** How could you also solve this by measuring list lengths explicitly?

**A:** Compute lengths lenA and lenB, advance the pointer of the longer list by |lenA - lenB| steps so both pointers sit equidistant from the tail, then walk both together until pA == pB. Both approaches are $O(M + N)$ time and $O(1)$ space, though the two-pointer switch is half as much code.

**Q:** What if one or both lists could contain a cycle?

**A:** First run Floyd's cycle entry detection (LC 142) on both lists. If one has a cycle and the other doesn't, they cannot intersect; if neither has a cycle, run LC 160; if both have cycles, check whether entryA is reachable around entryB's cycle

---
