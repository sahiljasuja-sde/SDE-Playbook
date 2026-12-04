---
title: Maximum Twin Sum of a Linked List – LeetCode 2130 (Medium)
order: 7
subsection: DSA
---

# Maximum Twin Sum of a Linked List – LeetCode 2130 (Medium)

* **LeetCode Link:** [LeetCode 2130 – Maximum Twin Sum of a Linked List](https://leetcode.com/problems/maximum-twin-sum-of-a-linked-list/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal + Fast/Slow Pointers
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg

---

## 1. Problem Statement
In a linked list of **even size `n`**, for each `i` (`0 <= i <= (n / 2) - 1`), the `i`-th node (`0`-indexed) is the **twin** of the `(n - 1 - i)`-th node.
For example, if `n = 4`, node `0` is the twin of node `3`, and node `1` is the twin of node `2`.

The **twin sum** is defined as the sum of a node and its twin. Return the **maximum twin sum** of the linked list.

### Examples
* **Example 1:** `5 -> 4 -> 2 -> 1` $\rightarrow$ twins are `(5, 1)` sum `6` and `(4, 2)` sum `6` $\rightarrow$ Output: `6`
* **Example 2:** `4 -> 2 -> 2 -> 3` $\rightarrow$ twins are `(4, 3)` sum `7` and `(2, 2)` sum `4` $\rightarrow$ Output: `7`

---

## 2. Key Intuition

Because `n` is guaranteed to be **even**, the first half (`0 .. n/2 - 1`) and second half (`n/2 .. n - 1`) have **exact equal length `n/2`**, and the `i`-th element of the second half reversed is the exact twin of the `i`-th element of the first half:
1. Use fast (`2x`) and slow (`1x`) pointers to reach the midpoint (`slow` starts at `n/2`).
2. Reverse the second half starting from `slow` in-place to get `revHead`.
3. Walk `p1` from `head` and `p2` from `revHead` simultaneously (`while (p2 != nullptr)`), computing `maxSum = max(maxSum, p1->val + p2->val)`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `4 -> 2 -> 2 -> 3`:
1. Fast/slow finds middle at 3rd node (`2`).
2. Reverse second half (`2 -> 3`) $\rightarrow$ `3 -> 2 -> nullptr` (`p2 = 3`).
3. Pairwise sum with `p1 = 4`:
   * Step 1: `4 + 3 = 7` (`maxSum = 7`); `p1 = 2`, `p2 = 2`.
   * Step 2: `2 + 2 = 4` (`maxSum = 7`); `p1 = 2`, `p2 = nullptr`.
4. Return `maxSum =` **`7`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
#include <algorithm>
using namespace std;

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
    int pairSum(ListNode* head) {
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;
        }

        ListNode* secondHalf = reverseList(slow);
        ListNode* firstHalf = head;
        int maxTwinSum = 0;

        while (secondHalf != nullptr) {
            maxTwinSum = max(maxTwinSum, firstHalf->val + secondHalf->val);
            firstHalf = firstHalf->next;
            secondHalf = secondHalf->next;
        }

        return maxTwinSum;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — single passes to locate midpoint, reverse second half, and compute twin sums.

**Space Complexity:** $O(1)$ — constant extra memory.

## 6. Common Mistakes to Avoid

- **Using an int initial maxTwinSum if node values can be negative:** Here constraints guarantee positive values, though initializing max
- **TwinSum = numeric_limits<int>:** :min() is safer in general.

## 7. Interview Follow-Ups & Q&A

**Q:** How is this structurally similar to LeetCode 234 (Palindrome Linked List)?

**A:** Both split at the midpoint, reverse the second half in-place in $O(1)$ space, and pair elements from both ends inward—LC 234 checks equality (a == b), while LC 2130 maximizes sum (a + b)

---
