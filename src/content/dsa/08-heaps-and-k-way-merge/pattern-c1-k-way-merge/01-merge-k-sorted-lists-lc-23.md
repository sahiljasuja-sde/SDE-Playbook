---
title: Merge k Sorted Lists – LeetCode 23 (Hard)
order: 2
subsection: DSA
---

# Merge k Sorted Lists – LeetCode 23 (Hard)

* **LeetCode Link:** [LeetCode 23 – Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C1 – K-Way Linked List Merge
* **Difficulty:** Hard
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber, Goldman Sachs

---

## 1. Problem Statement
You are given an array of `k` linked-lists `lists`, each linked-list is **sorted in ascending order**.

**Merge all the linked-lists into one sorted linked-list** and return it.

### Examples
* **Example 1:** `lists = [[1,4,5],[1,3,4],[2,6]]` $\rightarrow$ Output: `[1,1,2,3,4,4,5,6]`
* **Example 2:** `lists = []` $\rightarrow$ Output: `[]`
* **Example 3:** `lists = [[]]` $\rightarrow$ Output: `[]`

---

## 2. Key Intuition: Min-Heap Over Active List Heads

At any point during merging, the **smallest remaining node across all `k` lists** must be at the **front (`head`)** of one of the `k` lists:
1. Push every non-null `lists[i]` into a **min-heap** ordered by `node->val`.
2. Maintain a sentinel `ListNode dummy(0)` and `ListNode* tail = &dummy;`.
3. While `!minHeap.empty()`:
   * Pop `ListNode* smallest = minHeap.top(); minHeap.pop();`
   * Attach `tail->next = smallest; tail = smallest;`
   * If `smallest->next != nullptr`, push `smallest->next` back into `minHeap`.
4. Return `dummy.next`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `lists = [1->4->5, 1->3->4, 2->6]`:
1. Initial heap (min on top): `1` (list 0), `1` (list 1), `2` (list 2).
2. Pop `1` (list 0) $\to$ output `[1]`, push `4` (list 0). Heap has `1` (list 1), `2` (list 2), `4` (list 0).
3. Pop `1` (list 1) $\to$ output `[1, 1]`, push `3` (list 1). Heap has `2` (list 2), `3` (list 1), `4` (list 0).
4. Pop `2` (list 2) $\to$ output `[1, 1, 2]`, push `6` (list 2). Heap has `3` (list 1), `4` (list 0), `6` (list 2).
5. Continue popping `3`, `4`, `4`, `5`, `6` and pushing their successors until the heap is empty $\to$ **`1->1->2->3->4->4->5->6`**.

---

## 4. C++ Solution ($O(N \log k)$ Time, $O(k)$ Space)

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
private:
    struct CompareNode {
        bool operator()(const ListNode* a, const ListNode* b) const {
            return a->val > b->val; // Min-heap: smaller `val` has higher priority
        }
    };

public:
    ListNode* mergeKLists(vector<ListNode*>& lists) {
        priority_queue<ListNode*, vector<ListNode*>, CompareNode> minHeap;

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
            tail = smallest;

            if (smallest->next != nullptr) {
                minHeap.push(smallest->next);
            }
        }

        return dummy.next;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log k)$ where $N$ is the total number of nodes across all k lists and $k = \text{lists.size()}$ — each node is pushed and popped once in a heap of size at most k.

**Space Complexity:** $O(k)$ for the min-heap (O(1) extra node allocations since existing nodes are spliced).

## 6. Common Mistakes to Avoid

- **Pushing nullptr into priority_queue:** Dereferencing a->val or b->val inside the comparator causes a null-pointer crash; always guard with if (head != nullptr)
- **Reversing comparator direction (a->val < b->val):** Makes priority_queue a max-heap, popping the largest element first instead of the smallest.

## 7. Interview Follow-Ups & Q&A

**Q:** How does divide-and-conquer pairwise merging compare to the min-heap approach?

**A:** Pairwise merging in rounds (k -> k/2 -> k/4 -> ... -> 1) also runs in $O(N \log k)$ time and uses $O(1)$ extra space (or $O(\log k)$ recursion stack), while the min-heap shines when lists arrive as streaming iterators

---
