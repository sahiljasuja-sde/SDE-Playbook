---
title: Reorder List – LeetCode 143 (Medium)
order: 6
subsection: DSA
---

# Reorder List – LeetCode 143 (Medium)

* **LeetCode Link:** [LeetCode 143 – Reorder List](https://leetcode.com/problems/reorder-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers + Reversal + Merge
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, Apple, ByteDance

---

## 1. Problem Statement
You are given the `head` of a singly linked list:
$$L_0 \to L_1 \to \dots \to L_{n-1} \to L_n$$
Reorder the list in-place to follow the interleaved pattern:
$$L_0 \to L_n \to L_1 \to L_{n-1} \to L_2 \to L_{n-2} \to \dots$$
You may **not** modify the values in the list's nodes—only the `next` pointers themselves may be changed.

### Examples
* **Example 1:** `1 -> 2 -> 3 -> 4` $\rightarrow$ Output: `1 -> 4 -> 2 -> 3`
* **Example 2:** `1 -> 2 -> 3 -> 4 -> 5` $\rightarrow$ Output: `1 -> 5 -> 2 -> 4 -> 3`

---

## 2. Key Intuition

This problem combines **three classic linked-list building blocks** into one clean $O(N)$ time, $O(1)$ space pipeline:
1. **Find the First Middle & Split (`fast = head->next`):**
   * On `1 -> 2 -> 3 -> 4`, `slow` stops at `2` (first middle). Setting `second = slow->next` (`3 -> 4`) and cutting `slow->next = nullptr` produces two halves of size 2 (`1 -> 2` and `3 -> 4`).
   * On `1 -> 2 -> 3 -> 4 -> 5`, `slow` stops at `3`. Cutting `slow->next = nullptr` gives first half `1 -> 2 -> 3` (size 3) and second half `4 -> 5` (size 2).
2. **Reverse the Second Half:**
   * Reversing `second` turns `3 -> 4` into `4 -> 3` (or `4 -> 5` into `5 -> 4`), allowing forward traversal from $L_n$ inward!
3. **Alternating Merge (Zipper Interleave):**
   * Alternate splicing one node from `first` and one node from `second` until `second` is exhausted.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4 -> 5`:

1. **Step 1: Find Middle & Split**
   * Init: `slow = 1`, `fast = 2`.
   * Iter 1: `slow = 2`, `fast = 4`.
   * Iter 2: `slow = 3`, `fast = nullptr` $\rightarrow$ loop stops with `slow` at node `3`.
   * Split: `second = slow->next` (`4 -> 5`), `slow->next = nullptr` (`first` is `1 -> 2 -> 3`).
2. **Step 2: Reverse `second` (`4 -> 5`)**
   * `second` becomes `5 -> 4 -> nullptr`.
3. **Step 3: Interleave `first` (`1 -> 2 -> 3`) and `second` (`5 -> 4`)**
   * **Iter 1:** Save `tmp1 = 2`, `tmp2 = 4`. Link `1 -> 5`, `5 -> 2`. Advance `first = 2`, `second = 4`. List so far: `1 -> 5 -> 2 -> 3`.
   * **Iter 2:** Save `tmp1 = 3`, `tmp2 = nullptr`. Link `2 -> 4`, `4 -> 3`. Advance `first = 3`, `second = nullptr`.
   * `second == nullptr` $\rightarrow$ loop ends! Final list: **`1 -> 5 -> 2 -> 4 -> 3`**.

---

## 4. C++ Solution (Optimal $O(1)$ Space)

```cpp
class Solution {
private:
    ListNode* reverseList(ListNode* head) {
        ListNode* prev = nullptr;
        ListNode* curr = head;
        while (curr != nullptr) {
            ListNode* nextTemp = curr->next;
            curr->next = prev;
            prev = curr;
            curr = nextTemp;
        }
        return prev;
    }

public:
    void reorderList(ListNode* head) {
        if (head == nullptr || head->next == nullptr) {
            return;
        }

        // Step 1: Find first middle node
        ListNode* slow = head;
        ListNode* fast = head->next;
        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }

        // Split the list into two halves
        ListNode* second = reverseList(slow->next);
        slow->next = nullptr;

        // Step 2: Interleave first half and reversed second half
        ListNode* first = head;
        while (second != nullptr) {
            ListNode* tmp1 = first->next;
            ListNode* tmp2 = second->next;

            first->next = second;
            second->next = tmp1;

            first = tmp1;
            second = tmp2;
        }
    }
};

```

### Line-by-Line Explanation

ListNode* fast = head->next;: Stops slow at the first middle on even-length lists so first and second have equal lengths ($N/2$ and $N/2$), and on odd-length lists first has $\lceil N/2 \rceil$ nodes while second has $\lfloor N/2 \rfloor$ nodes.slow->next = nullptr;: Essential cut! Without severing slow->next, first's tail still points into second, creating a cycle during interleaving.while (second != nullptr): Because first is always at least as long as second, second always finishes first (or simultaneously).

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each of the three phases (find middle, reverse, interleave) makes a single linear pass.

**Space Complexity:** $O(1)$ — rewires pointers in-place.

## 6. Common Mistakes to Avoid

- **Forgetting slow->next = nullptr;:** Produces a cycle and causes a Time Limit Exceeded or heap-buffer/cycle error in the judge
- **Not saving tmp1 = first->next and tmp2 = second->next before rewiring:** Overwriting first->next = second loses the rest of first if tmp1 wasn't saved first.

## 7. Interview Follow-Ups & Q&A

**Q:**
- **Could you solve this with a std:** :deque<
- **ListNode*> or std:** :vector<ListNode*>?

**A:** Yes—pushing all node pointers into a vector and using two indices l = 0, r = n - 1 takes $O(N)$ time, but uses $O(N)$ auxiliary space, whereas the 3-step pointer approach achieves $O(1)$ space

---
