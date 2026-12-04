---
title: Rotate List – LeetCode 61 (Medium)
order: 6
subsection: DSA
---

# Rotate List – LeetCode 61 (Medium)

* **LeetCode Link:** [LeetCode 61 – Rotate List](https://leetcode.com/problems/rotate-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal / Circular Ring Rotation
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg, Apple

---

## 1. Problem Statement
Given the `head` of a linked list, **rotate the list to the right by `k` places**, and return the new head.

Rotating right by `1` step moves the last node to the front of the list. Note that `k` can be **greater than or equal to** the length `N` of the list.

### Examples
* **Example 1:** `head = [1, 2, 3, 4, 5], k = 2` $\rightarrow$ Output: `[4, 5, 1, 2, 3]`
* **Example 2:** `head = [0, 1, 2], k = 4` $\rightarrow$ rotating by `4 % 3 = 1` gives `[2, 0, 1]`

---

## 2. Key Intuition: Circular Ring + Break at `N - (k % N)`

Instead of shifting one node at a time $k \bmod N$ times:
1. Compute the list length `N` and locate the current `tail` node in one pass.
2. Reduce effective rotations to `rotations = k % N`. If `rotations == 0`, the list is unchanged $\rightarrow$ return `head`.
3. Connect `tail->next = head` to turn the list into a **circular ring** of length `N`.
4. To rotate **right** by `rotations` steps, the **new tail** sits **`N - rotations - 1` steps** after `head` (so the **new head** sits `N - rotations` steps after `head`, i.e., `rotations` steps before the old tail).
5. Walk `stepsToNewTail = N - rotations - 1` forward from `head` to `newTail`, set `newHead = newTail->next`, and break the ring with `newTail->next = nullptr`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4 -> 5`, `k = 2`:
1. Length `N = 5`, `tail = 5`.
2. `rotations = 2 % 5 = 2`.
3. Form ring: `5->next = 1` (`1 -> 2 -> 3 -> 4 -> 5 -> 1 -> ...`).
4. `stepsToNewTail = 5 - 2 - 1 = 2`. Starting at `1`:
   * Move 1 step $\rightarrow$ `2`
   * Move 2 steps $\rightarrow$ `3` (`newTail = 3`)
5. `newHead = 3->next` (`4`), break ring: `3->next = nullptr`.
6. Result: **`4 -> 5 -> 1 -> 2 -> 3 -> nullptr`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* rotateRight(ListNode* head, int k) {
        if (head == nullptr || head->next == nullptr || k == 0) {
            return head;
        }

        // 1. Find length `n` and `tail`
        int n = 1;
        ListNode* tail = head;
        while (tail->next != nullptr) {
            tail = tail->next;
            ++n;
        }

        int rotations = k % n;
        if (rotations == 0) {
            return head;
        }

        // 2. Make it a circular list
        tail->next = head;

        // 3. Advance (n - rotations - 1) steps from `head` to find `newTail`
        int stepsToNewTail = n - rotations - 1;
        ListNode* newTail = head;
        for (int i = 0; i < stepsToNewTail; ++i) {
            newTail = newTail->next;
        }

        ListNode* newHead = newTail->next;
        newTail->next = nullptr;

        return newHead;
    }
};

```

### Line-by-Line Explanation

int rotations = k % n; if (rotations == 0) return head;: Handles k >= n and avoids unnecessary ring construction when k is a multiple of n.tail->next = head;: Converts linear traversal into circular wrap-around so moving past index n - 1 naturally continues at head.newTail->next = nullptr;: Terminates the rotated list properly so it doesn't remain a cycle.

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — at most $1.5N$ pointer hops across counting length and locating newTail.

**Space Complexity:** $O(1)$ — constant pointer variables.

## 6. Common Mistakes to Avoid

- **Forgetting k % n:** Causes out-of-range step counts or TLE if shifting node-by-node when k is large
- **Forgetting to set newTail->next = nullptr;:** Leaves a cycle in the returned list.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you rotate left by k steps instead of right?

**A:** Rotating left by rotations = k % n is equivalent to rotating right by (n - rotations) % n, so newTail is simply rotations - 1 steps from head (when rotations > 0)

---
