---
title: Reverse Nodes in Even Groups – LeetCode 2074 (Medium)
order: 8
subsection: DSA
---

# Reverse Nodes in Even Groups – LeetCode 2074 (Medium)

* **LeetCode Link:** [LeetCode 2074 – Reverse Nodes in Even Groups](https://leetcode.com/problems/reverse-nodes-in-even-groups/)
* **Section & Pattern:** Section A – Linked List | Pattern A2 – In-Place Reversal + Group Length Tracking
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Microsoft, Meta

---

## 1. Problem Statement
You are given the `head` of a linked list.

The nodes in the linked list are sequentially assigned to **non-empty groups** whose lengths form the sequence of natural numbers (`1, 2, 3, 4, ...`). The **length** of a group is the number of nodes assigned to it. In other words:
* The 1st node is in the 1st group (target length `1`).
* The 2nd and 3rd nodes are in the 2nd group (target length `2`).
* The 4th, 5th, and 6th nodes are in the 3rd group (target length `3`), and so on.

Note that the **last group may have a length less than or equal to** its target length. **Reverse the nodes in each group with an even length**, and return the `head` of the modified linked list.

### Examples
* **Example 1:** `head = [5, 2, 6, 3, 9, 1, 7, 3, 8, 4]`
  * Group 1 (len 1, odd): `[5]` $\rightarrow$ `[5]`
  * Group 2 (len 2, even): `[2, 6]` $\rightarrow$ `[6, 2]`
  * Group 3 (len 3, odd): `[3, 9, 1]` $\rightarrow$ `[3, 9, 1]`
  * Group 4 (actual len `4` — `7, 3, 8, 4`, even): `[7, 3, 8, 4]` $\rightarrow$ `[4, 8, 3, 7]`
  * Output: `[5, 6, 2, 3, 9, 1, 4, 8, 3, 7]`

---

## 2. Key Intuition: Count Actual Group Size First, Reverse Only If Even

Unlike LeetCode 25 (which only reverses full groups of `k`), here we reverse **whenever the actual node count `actualLen` of the current group is even (`actualLen % 2 == 0`)**, even if `actualLen < groupIdx` on the final tail group:
1. Maintain `prevGroupEnd` (initially `head`, since group 1 has length `1` and is never even) and `groupIdx = 2`.
2. While `prevGroupEnd->next != nullptr`:
   * Count up to `groupIdx` nodes starting at `prevGroupEnd->next` to determine `actualLen` and locate the last node `groupEnd` of this group (`nextGroupStart = groupEnd->next`).
   * If `actualLen % 2 == 0`:
     * Reverse the `actualLen` nodes starting at `groupStart = prevGroupEnd->next` using `prev = nextGroupStart`.
     * Set `prevGroupEnd->next = newGroupHead` (`prev`) and advance `prevGroupEnd = groupStart` (which is now the tail of the reversed even group).
   * Else (`actualLen % 2 == 1`):
     * Leave the group untouched and advance `prevGroupEnd = groupEnd`.
   * Increment `++groupIdx`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `1 -> 1 -> 0 -> 6`:
* Group 1 (`groupIdx = 1`): actual len `1` (odd) $\rightarrow$ `prevGroupEnd = 1` (1st node), `groupIdx = 2`.
* Group 2 (`groupIdx = 2`): nodes `1 -> 0` (`actualLen = 2`, even). Reverse `1 -> 0` with `prev = 6` $\rightarrow$ `0 -> 1 -> 6`. Link `1 -> 0`, set `prevGroupEnd = 1` (old `1`). `groupIdx = 3`.
* Group 3 (`groupIdx = 3`): remaining node is just `6` (`actualLen = 1`, odd). Do not reverse; `prevGroupEnd = 6`.
* Result: **`1 -> 0 -> 1 -> 6`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(1)$ Space)

```cpp
class Solution {
public:
    ListNode* reverseEvenLengthGroups(ListNode* head) {
        if (head == nullptr || head->next == nullptr) {
            return head;
        }

        ListNode* prevGroupEnd = head; // Group 1 has size 1 (odd), so start at Group 2
        int groupSize = 2;

        while (prevGroupEnd->next != nullptr) {
            // 1. Measure actual number of nodes in this group (up to `groupSize`)
            ListNode* probe = prevGroupEnd->next;
            int actualLen = 0;
            ListNode* groupEnd = nullptr;

            while (probe != nullptr && actualLen < groupSize) {
                groupEnd = probe;
                probe = probe->next;
                ++actualLen;
            }

            ListNode* nextGroupStart = probe;

            // 2. Reverse only if actual group length is even
            if (actualLen % 2 == 0) {
                ListNode* groupStart = prevGroupEnd->next;
                ListNode* prev = nextGroupStart;
                ListNode* curr = groupStart;

                for (int i = 0; i < actualLen; ++i) {
                    ListNode* nextTemp = curr->next;
                    curr->next = prev;
                    prev = curr;
                    curr = nextTemp;
                }

                prevGroupEnd->next = prev;     // `prev` is new head of reversed group
                prevGroupEnd = groupStart; // `groupStart` is new tail of reversed group
            } else {
                prevGroupEnd = groupEnd;
            }

            ++groupSize;
        }

        return head;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — every node is inspected once while counting group size and at most once during reversal.

**Space Complexity:** $O(1)$ — constant pointer variables.

## 6. Common Mistakes to Avoid

Checking groupSize % 2 == 0 instead of actualLen % 2 == 0: The final group may be truncated and have an even actualLen even when groupSize is odd (or vice versa).

## 7. Interview Follow-Ups & Q&A

**Q:** Why does Group 1 (groupSize = 1) never need a dummy head here?

**A:** Because Group 1 has at most 1 node (actualLen <= 1), which can never have an even length (actualLen % 2 == 0 is always false for 0 and 1), so head is never reversed.
---
