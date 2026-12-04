---
title: Next Greater Node In Linked List – LeetCode 1019 (Medium)
order: 8
subsection: DSA
---

# Next Greater Node In Linked List – LeetCode 1019 (Medium)

* **LeetCode Link:** [LeetCode 1019 – Next Greater Node In Linked List](https://leetcode.com/problems/next-greater-node-in-linked-list/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Linked List + Monotonic Decreasing Stack
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Microsoft, Google, Meta, Bloomberg

---

## 1. Problem Statement
You are given the `head` of a linked list with `n` nodes.

For each node in the list, find the value of the **next greater node**. That is, for each node, find the value of the **first node** that is **next to it** and has a **strictly larger value** than it.

Return an integer array `answer` where `answer[i]` is the value of the next greater node of the `i`-th node (`0`-indexed). If there is no next greater node, put `answer[i] = 0`.

### Examples
* **Example 1:** `head = [2, 1, 5]` $\rightarrow$ Output: `[5, 5, 0]`
  * `2`: next strictly greater is `5`.
  * `1`: next strictly greater is `5`.
  * `5`: no greater node after it $\to$ `0`.
* **Example 2:** `head = [2, 7, 4, 3, 5]` $\rightarrow$ Output: `[7, 0, 5, 5, 0]`

---

## 2. Key Intuition: Extract to Vector + Monotonic Decreasing Stack

Linked list nodes don't give $O(1)$ index access, so:
1. Traverse the linked list once into `vector<int> vals` (`vals.size() == n`).
2. Run the standard **Next Greater Element** monotonic decreasing stack of indices over `vals`:
   * Initialize `vector<int> ans(n, 0);`.
   * For `i = 0 .. n - 1`:
     * While `!st.empty() && vals[i] > vals[st.top()]`:
       * `ans[st.top()] = vals[i];`
       * `st.pop();`
     * `st.push(i);`
3. Return `ans`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `head = [2, 7, 4, 3, 5]` $\to$ `vals = [2, 7, 4, 3, 5]`, `ans = [0, 0, 0, 0, 0]`:
* `i = 0` (`2`): push `0`. Stack: `[0]`.
* `i = 1` (`7`): `7 > vals[0] (2)` $\to$ `ans[0] = 7`, pop `0`; push `1`. Stack: `[1]`.
* `i = 2` (`4`): `4 <= 7` $\to$ push `2`. Stack: `[1, 2]`.
* `i = 3` (`3`): `3 <= 4` $\to$ push `3`. Stack: `[1, 2, 3]`.
* `i = 4` (`5`):
  * `5 > vals[3] (3)` $\to$ `ans[3] = 5`, pop `3`.
  * `5 > vals[2] (4)` $\to$ `ans[2] = 5`, pop `2`.
  * `5 <= 7` $\to$ stop popping; push `4`. Stack: `[1, 4]`.
* Return `ans =` **`[7, 0, 5, 5, 0]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> nextLargerNodes(ListNode* head) {
        vector<int> vals;
        for (ListNode* curr = head; curr != nullptr; curr = curr->next) {
            vals.push_back(curr->val);
        }

        int n = static_cast<int>(vals.size());
        vector<int> ans(n, 0);
        stack<int> st; // Decreasing stack of indices into `vals`

        for (int i = 0; i < n; ++i) {
            while (!st.empty() && vals[i] > vals[st.top()]) {
                ans[st.top()] = vals[i];
                st.pop();
            }
            st.push(i);
        }

        return ans;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — one pass to copy node values into vals, plus one $O(N)$ monotonic stack pass.

**Space Complexity:** $O(N)$ — vals, ans, and st each take at most $O(N)$ space.

## 6. Common Mistakes to Avoid

Assigning i - st.top() (distance) instead of vals[i] (value): This problem asks for the value of the next greater node (defaulting to 0), not the index difference.

## 7. Interview Follow-Ups & Q&A

**Q:** How can you process a linked list directly without copying all values into a vector first?

**A:** You can either reverse the list in-place first and run a stack from right to left, or push {node->val, idx} pairs while tracking idx as you walk head once—copying to vals first is just super clean and avoids mutating the list.
---
