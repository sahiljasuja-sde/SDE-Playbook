---
title: Linked List Cycle – LeetCode 141 (Easy)
order: 2
subsection: DSA
---

# Linked List Cycle – LeetCode 141 (Easy)

* **LeetCode Link:** [LeetCode 141 – Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/)
* **Section & Pattern:** Section A – Linked List | Pattern A1 – Fast & Slow Pointers
* **Difficulty:** Easy
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Apple, Bloomberg, Adobe, Goldman Sachs

---

## 1. Problem Statement
You are given the `head` of a singly linked list. Determine whether the linked list contains a **cycle**.

A cycle exists if there is some node in the list that can be reached again by continuously following the `next` pointer (i.e., the tail node's `next` pointer points back to an earlier node instead of `nullptr`). Return `true` if there is a cycle, or `false` otherwise.

### Examples
* **Example 1:** `3 -> 2 -> 0 -> -4` where `-4` points back to `2` $\rightarrow$ Output: `true`
* **Example 2:** `1 -> 2` where `2` points back to `1` $\rightarrow$ Output: `true`
* **Example 3:** `1 -> nullptr` $\rightarrow$ Output: `false`

---

## 2. Node Structure in C++
```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};
```

Notice that `next` stores the memory address of the next `ListNode`, not a copy of the node.

## 3. Approach 1: Hash Set (Brute Force / Extra Space)

### Intuition

Record the memory address (`ListNode*`) of every visited node in an `unordered_set<ListNode*>`. While traversing:

If `curr == nullptr`, we reached the end of the list $\rightarrow$ no cycle (`false`).

If `curr` is already in `visited`, we have looped back to a previously visited address $\rightarrow$ cycle exists (`true`).

Otherwise insert `curr` into `visited` and advance `curr = curr->next`.

### C++ Code

```cpp
#include <unordered_set>
using namespace std;

class Solution {
public:
    bool hasCycle(ListNode *head) {
        unordered_set<ListNode*> visited;
        ListNode* curr = head;

        while (curr != nullptr) {
            if (visited.find(curr) != visited.end()) {
                return true;
            }
            visited.insert(curr);
            curr = curr->next;
        }

        return false;
    }
};

```

**Time Complexity:** $O(N)$ — visits each node at most once.

**Space Complexity:** $O(N)$ — stores up to $N$ node pointers in the hash set.

## 4. Approach 2: Floyd's Cycle Detection (Optimal $O(1)$ Space)

### Intuition

Use two pointers starting at `head`:

- `slow` advances 1 node per step (`slow = slow->next`).
- `fast` advances 2 nodes per step (`fast = fast->next->next`).

If there is no cycle, `fast` reaches `nullptr` (or the final node whose `next` is `nullptr`).

If a cycle exists, both pointers eventually enter the loop. Inside the loop, `fast` closes the gap to `slow` by $2 - 1 = 1$ node per step, so `fast` cannot skip over `slow` and must collide with `slow` (`slow == fast`).

### Detailed Step-by-Step Walkthrough

Consider `1 -> 2 -> 3 -> 4 -> 5`, where node 5 points back to node 3.

The pointers meet after `slow` reaches node 4 and `fast` loops from node 5 back to node 4.

### Pointer Walkthrough

- Initially, both pointers are at node 1.
- After one iteration, `slow` is at node 2 and `fast` is at node 3.
- After two iterations, `slow` is at node 3 and `fast` is at node 5.
- On the next iteration, both pointers meet at node 4.

### Optimal C++ Code

```cpp
class Solution {
public:
    bool hasCycle(ListNode *head) {
        ListNode* slow = head;
        ListNode* fast = head;

        while (fast != nullptr && fast->next != nullptr) {
            slow = slow->next;
            fast = fast->next->next;

            if (slow == fast) {
                return true;
            }
        }

        return false;
    }
};

```

### Line-by-Line Explanation

`while (fast != nullptr && fast->next != nullptr)`: Because `fast` dereferences `fast->next->next`, both `fast` and `fast->next` must be non-null to prevent a segmentation fault on acyclic lists.

`if (slow == fast)`: Compares pointer addresses (not `slow->val == fast->val`), confirming both pointers point to the exact same node in memory.

## Complexity Analysis

**Time Complexity:** $O(N)$ — slow traverses at most the non-cyclic tail plus one full pass around the cycle before fast catches up.

**Space Complexity:** $O(1)$ — uses only two pointer variables.

## 5. Interview Follow-Ups & Q&A

**Q:** Why does fast never jump right over slow without landing on it?

**A:** In each iteration, fast moves $+2$ positions and slow moves $+1$ position. Relative to slow, fast advances by $+1$ node per turn, so the forward distance from fast to slow decreases by $1$ each step ($d \to d-1 \to \dots \to 1 \to 0$).

**Q:** What if fast moved 3 steps at a time instead of 2?

**A:** Relative speed becomes $3 - 1 = 2$ nodes per step. If the cycle length $C$ is even and the initial gap inside the cycle is odd, fast could repeatedly step over slow for multiple laps before landing on it (and takes more pointer dereferences fast->next->next->next), making speed 2 cleaner and strictly minimal.

**Q:** Why compare slow == fast rather than slow->val == fast->val?

**A:** Distinct nodes in a linked list can hold duplicate values; only pointer equality verifies they occupy the same memory address.

**Q:** What is the natural follow-up problem?

**A:** LeetCode 142 (Linked List Cycle II)—returning the exact node where the cycle starts.
---
