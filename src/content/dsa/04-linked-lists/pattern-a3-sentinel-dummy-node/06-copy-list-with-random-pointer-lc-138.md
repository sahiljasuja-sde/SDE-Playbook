---
title: Copy List with Random Pointer – LeetCode 138 (Medium)
order: 7
subsection: DSA
---

# Copy List with Random Pointer – LeetCode 138 (Medium)

* **LeetCode Link:** [LeetCode 138 – Copy List with Random Pointer](https://leetcode.com/problems/copy-list-with-random-pointer/)
* **Section & Pattern:** Section A – Linked List | Pattern A3 – Deep Copy with Pointer Mapping (`unordered_map` / Interleaving)
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Bloomberg, Apple, Uber

---

## 1. Problem Statement
A linked list of length `n` is given such that each node contains an additional `random` pointer, which could point to **any node in the list, or `nullptr`**.

Construct a **deep copy** of the list. The deep copy should consist of `n` **brand new** nodes, where each new node has its value set to the corresponding original node's value. Both the `next` and `random` pointers of the new nodes should point to **new nodes in the copied list** such that the pointers in the original list and copied list represent the **same list state** (none of the pointers in the new list should point to nodes in the original list).

Return the `head` of the copied linked list.

---

## 2. Key Intuition: Two Approaches

### Approach 1: Hash Map (`unordered_map<Node*, Node*>`) — Clean & General
1. **Pass 1:** Walk `curr = head` and allocate `cloneMap[curr] = new Node(curr->val)` for every original node.
2. **Pass 2:** Walk `curr = head` again and wire pointers on the cloned node `copy = cloneMap[curr]`:
   * `copy->next = curr->next ? cloneMap[curr->next] : nullptr;`
   * `copy->random = curr->random ? cloneMap[curr->random] : nullptr;`
3. Return `cloneMap[head]`.

### Approach 2: Interleaved Nodes — $O(1)$ Extra Space
1. Insert each cloned node `A'` immediately after original node `A` (`A -> A' -> B -> B' -> nullptr`).
2. Assign `A'->random = A->random ? A->random->next : nullptr;`.
3. Unweave / extract the cloned list `A' -> B' -> ...` while restoring original `A -> B -> ...`.

---

## 3. Detailed Step-by-Step Walkthrough (Hash Map Approach)

Consider `7 -> 13 -> 11` where `13->random` points to `7` and `11->random` points to `13`:
1. **Pass 1:** Create clones `7'`, `13'`, `11'`; map `7 -> 7'`, `13 -> 13'`, `11 -> 11'`.
2. **Pass 2:**
   * `7'->next = 13'`, `7'->random = nullptr`.
   * `13'->next = 11'`, `13'->random = 7'`.
   * `11'->next = nullptr`, `11'->random = 13'`.
3. Return `7'`.

---

## 4. C++ Solutions

### Approach 1: Hash Map Mapping (`O(N)` Time, `O(N)` Space)
```cpp
#include <unordered_map>
using namespace std;

class Node {
public:
    int val;
    Node* next;
    Node* random;

    Node(int _val) {
        val = _val;
        next = nullptr;
        random = nullptr;
    }
};

class Solution {
public:
    Node* copyRandomList(Node* head) {
        if (head == nullptr) {
            return nullptr;
        }

        unordered_map<Node*, Node*> cloneMap;
        Node* curr = head;
        while (curr != nullptr) {
            cloneMap[curr] = new Node(curr->val);
            curr = curr->next;
        }

        curr = head;
        while (curr != nullptr) {
            Node* copy = cloneMap[curr];
            copy->next = (curr->next != nullptr) ? cloneMap[curr->next] : nullptr;
            copy->random = (curr->random != nullptr) ? cloneMap[curr->random] : nullptr;
            curr = curr->next;
        }

        return cloneMap[head];
    }
};
// Approach 2: Interleaved In-Place (O(N) Time, O(1) Auxiliary Space)
class SolutionO1Space {
public:
    Node* copyRandomList(Node* head) {
        if (head == nullptr) return nullptr;

        // 1. Interleave cloned nodes right after each original node
        Node* curr = head;
        while (curr != nullptr) {
            Node* copy = new Node(curr->val);
            copy->next = curr->next;
            curr->next = copy;
            curr = copy->next;
        }

        // 2. Wire `random` pointers for cloned nodes
        curr = head;
        while (curr != nullptr) {
            if (curr->random != nullptr) {
                curr->next->random = curr->random->next;
            }
            curr = curr->next->next;
        }

        // 3. Separate copied list from original list
        Node dummy(0);
        Node* copyTail = &dummy;
        curr = head;

        while (curr != nullptr) {
            Node* copy = curr->next;
            Node* nextOrig = copy->next;

            copyTail->next = copy;
            copyTail = copy;

            curr->next = nextOrig;
            curr = nextOrig;
        }

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

Hash Map Approach: Time $O(N)$, Space $O(N)$.

Interleaved Approach: Time $O(N)$, Space $O(1)$ excluding output nodes.

## 6. Common Mistakes to Avoid

- **Pointing copy->random directly to curr->random:** Shares nodes with the original list instead of performing a deep copy
- **Forgetting to restore curr->next = nextOrig in the interleaving approach:** Mutates the caller's original list permanently.

## 7. Interview Follow-Ups & Q&A

**Q:** Why is the hash map solution often preferred in interviews unless $O(1)$ space is explicitly required?

**A:** It avoids mutating the input list even temporarily (making it safer under concurrent read access) and is much easier to read and audit

---
