---
title: Merge k Sorted Lists
order: 51
subsection: "Linked Lists"
difficulty: Hard
leetcode: https://leetcode.com/problems/merge-k-sorted-lists/
tags: [dsa, cpp, faang-160, linked-list, heap, divide-and-conquer]
---

# LeetCode 23 — Merge k Sorted Lists

**LeetCode:** [Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)

## Problem

You are given an array of `k` linked-lists `lists`, each sorted in ascending order. Merge all the linked-lists into one sorted linked-list and return its head.

**Example:**
```text
Input:  lists = {1 -> 4 -> 5, 1 -> 3 -> 4, 2 -> 6}
Output: 1 -> 1 -> 2 -> 3 -> 4 -> 4 -> 5 -> 6
Explanation: A Min Heap of size at most k tracks the smallest active frontier node across all k lists.
```

---

## Optimal Approach: Min-Heap K-Way Frontier Merge

### 1. Core Intuition

At any moment, the next global smallest node must be the current head of one of the $k$ lists:
1. Push the non-null head of each of the $k$ lists into a Min Heap (`priority_queue` with comparator `a->val > b->val`).
2. Maintain a stack-allocated `ListNode dummy(0)` and `tail = &dummy`.
3. While `!minHeap.empty()`:
   - Pop `smallest = minHeap.top()`, attach `tail->next = smallest`, and advance `tail = tail->next`.
   - If `smallest->next != nullptr`, push `smallest->next` into `minHeap`.
4. Return `dummy.next`.

### 2. Optimal C++ Solution

```cpp
#include <queue>
#include <vector>
using namespace std;

struct ListNode {
    int val;
    ListNode* next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode* next) : val(x), next(next) {}
};

class Solution {
public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        auto cmp = [](const ListNode* a, const ListNode* b) {
            return a->val > b->val;
        };
        priority_queue<ListNode*, vector<ListNode*>, decltype(cmp)> minHeap(cmp);

        for (ListNode* head : lists) {
            if (head != nullptr) {
                minHeap.push(head);
            }
        }

        ListNode dummy(0);
        ListNode* tail = &dummy;

        while (!minHeap.empty()) {
            ListNode* smallest = minHeap.top();
            minHeap.pop();

            tail->next = smallest;
            tail = tail->next;

            if (smallest->next != nullptr) {
                minHeap.push(smallest->next);
            }
        }

        return dummy.next;
    }
};
```

### 3. Detailed Dry Run

**Input:** `lists = {1a -> 4 -> 5, 1b -> 3 -> 4, 2 -> 6}`

- Init `minHeap = {1a, 1b, 2}`.
- Pop `1a` $\rightarrow$ push `4` (`minHeap = {1b, 2, 4}`).
- Pop `1b` $\rightarrow$ push `3` (`minHeap = {2, 3, 4}`).
- Pop `2` $\rightarrow$ push `6` (`minHeap = {3, 4, 6}`).
- Pop `3` $\rightarrow$ push `4` (`minHeap = {4, 4, 6}`).
- Pop `4, 4` $\rightarrow$ push `5` (`minHeap = {5, 6}`).
- Pop `5, 6` $\rightarrow$ heap empty!

**Final Output:** `1 -> 1 -> 2 -> 3 -> 4 -> 4 -> 5 -> 6`

### 4. Why This Works

Because each list only ever contributes **one** active frontier node to the heap at a time, the heap size never exceeds $k$, bounding every push and pop to $O(\log k)$.

### 5. Important Edge Cases & Follow-Ups

- **Empty `lists` (`{}`) or `lists` containing `nullptr` (`{{}, {1}}`):** Guarding `if (head != nullptr)` skips empty lists safely.
- **Follow-up — $O(1)$ auxiliary space Divide & Conquer:** Pairwise merge adjacent lists (`0` with `1`, `2` with `3`, ...) across $\lceil \log_2 k \rceil$ rounds in $O(N \log k)$ time and $O(1)$ extra space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \log k)$ | Each of the $N$ total nodes is pushed and popped once from a heap of size $\le k$. |
| **Space** | $O(k)$ | Min Heap holds at most one node per non-empty list. |

> **Interview Pattern:** K-Way Priority Queue Merge (`a->val > b->val`). Reusable across k sorted linked lists, k sorted arrays, and external merge sort.
