---
title: Middle of the Linked List – LeetCode 876 (Easy)
order: 4
subsection: DSA
---

# Middle of the Linked List – LeetCode 876 (Easy)

* **LeetCode Link:** [LeetCode 876 – Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Google, Microsoft, Meta, Adobe, Apple

---

## 1. Problem Statement
Given the `head` of a singly linked list, return the **middle node** of the linked list.
If there are **two middle nodes** (i.e., the list has an even number of nodes), return the **second middle node**.

### Examples
* **Example 1 (Odd length):** `1 -> 2 -> 3 -> 4 -> 5` $\rightarrow$ Output: Node `3` (`[3, 4, 5]`)
* **Example 2 (Even length):** `1 -> 2 -> 3 -> 4 -> 5 -> 6` $\rightarrow$ Output: Node `4` (`[4, 5, 6]`)

---

## 2. Key Intuition

Instead of counting total nodes $N$ in Pass 1 and walking $N/2$ steps in Pass 2:
* Initialize `slow = head` and `fast = head`.
* In every iteration, `fast` moves **2 steps** while `slow` moves **1 step**.
* When `fast` reaches the end (`fast == nullptr` for even $N$, or `fast->next == nullptr` for odd $N$), `slow` has covered half as many edges and rests at index $\lfloor N/2 \rfloor$ (0-indexed)—which is the exact middle for odd $N$, and the **second middle** for even $N$.

---

## 3. Detailed Step-by-Step Walkthrough

### Case 

**A:** Odd Length (`1 -> 2 -> 3 -> 4 -> 5`)
| Iteration | `slow` | `fast` | Loop Condition `fast && fast->next` |
| :--- | :--- | :--- | :--- |
| Initial | `1` | `1` | True (`1` and `2` exist) |
| 1 | `2` | `3` | True (`3` and `4` exist) |
| 2 | `3` | `5` | **False** (`fast->next == nullptr`) $\rightarrow$ return `3` |

### Case B: Even Length (`1 -> 2 -> 3 -> 4 -> 5 -> 6`)
| Iteration | `slow` | `fast` | Loop Condition `fast && fast->next` |
| :--- | :--- | :--- | :--- |
| Initial | `1` | `1` | True (`1` and `2` exist) |
| 1 | `2` | `3` | True (`3` and `4` exist) |
| 2 | `3` | `5` | True (`5` and `6` exist) |
| 3 | `4` | `nullptr` | **False** (`fast == nullptr`) $\rightarrow$ return `4` |

---

## 4. C++ Solution

```cpp
class Solution {
public:
    ListNode* middleNode(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }

        return slow;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — performs $\lfloor N/2 \rfloor$ iterations in a single pass.

**Space Complexity:** $O(1)$ — constant pointer storage.

## 6. Interview Follow-Ups & Q&A

**Q:** How do you modify this if the interviewer asks for the first middle node on an even-length list (e.g., node 3 for [1,2,3,4,5,6])?

**A:** Start fast = head->next (after checking if (!head) return nullptr;), or check while (fast->next != nullptr && fast->next->next != nullptr). That stops slow one step earlier on even-length lists, which is essential when cutting a list into two halves (such as in LC 143 Reorder List or LC 148 Sort List).

**Q:** How is this primitive reused in harder problems?

**A:** It is Step 1 of LC 234 (Palindrome Linked List), LC 143 (Reorder List), LC 2130 (Maximum Twin Sum), and LC 148 (Merge Sort on Linked List).
---
