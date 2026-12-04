---
title: Number of Visible People in a Queue – LeetCode 1944 (Hard)
order: 9
subsection: DSA
---

# Number of Visible People in a Queue – LeetCode 1944 (Hard)

* **LeetCode Link:** [LeetCode 1944 – Number of Visible People in a Queue](https://leetcode.com/problems/number-of-visible-people-in-a-queue/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Right-to-Left Monotonic Decreasing Stack
* **Difficulty:** Hard
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, ByteDance

---

## 1. Problem Statement
There are `n` people standing in a queue, indexed from `0` to `n - 1`. You are given an array `heights` of **distinct** integers where `heights[i]` represents the height of the `i`-th person.

A person can see **another person to their right** in the queue if everybody in between them is **shorter** than both of them. More formally, person `i` can see person `j` if `i < j` and `min(heights[i], heights[j]) > max(heights[k])` for all `i < k < j`.

Return an array `answer` of length `n` where `answer[i]` is the **number of people person `i` can see to their right** in the queue.

### Examples
* **Example 1:** `heights = [10, 6, 8, 5, 11, 9]` $\rightarrow$ Output: `[3, 1, 2, 1, 1, 0]`
  * Person `0` (`10`): sees `6` (index 1), `8` (index 2; `6 < 8`), and `11` (index 4; `8 < 11`), but **cannot** see `5` (blocked by `8`) or `9` (blocked by `11`) $\to$ `3` people.

---

## 2. Key Intuition: Scan Right-to-Left on a Monotonic Decreasing Stack

Suppose we scan from **right to left** (`i = n - 1` down to `0`), keeping a **strictly decreasing stack of heights** of people to the right of `i` who have **not been blocked** by anyone taller to their left:
1. When person `i` (with height `h = heights[i]`) looks right:
   * While `!st.empty() && st.top() < h`:
     * Person `i` **can see** `st.top()`, and because `h > st.top()`, `st.top()` will **never** be visible to any person further left (`index < i`)—person `i` permanently blocks `st.top()`!
     * Increment `++visible;` and `st.pop();`.
   * After popping all shorter people, if `!st.empty()`:
     * The current `st.top()` is the **first person to the right with height `> h`**, so person `i` **can see this taller person too** (`++visible;`), and stops there because `st.top()` blocks everything behind them!
2. Push `h` onto `st` and set `answer[i] = visible;`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `heights = [10, 6, 8, 5, 11, 9]`, scanning `i` from `5` down to `0`:
* `i = 5` (`9`): stack empty $\to$ `ans[5] = 0`, push `9`. Stack: `[9]`.
* `i = 4` (`11`): `9 < 11` $\to$ pop `9` (`vis = 1`); stack now empty $\to$ `ans[4] = 1`, push `11`. Stack: `[11]`.
* `i = 3` (`5`): no `< 5`; `11 > 5` (`!st.empty()`) $\to$ `vis = 1`, `ans[3] = 1`, push `5`. Stack: `[11, 5]`.
* `i = 2` (`8`): `5 < 8` $\to$ pop `5` (`vis = 1`); `11 > 8` (`!st.empty()`) $\to$ `vis = 2`, `ans[2] = 2`, push `8`. Stack: `[11, 8]`.
* `i = 1` (`6`): no `< 6`; `8 > 6` (`!st.empty()`) $\to$ `vis = 1`, `ans[1] = 1`, push `6`. Stack: `[11, 8, 6]`.
* `i = 0` (`10`): `6 < 10` $\to$ pop `6` (`vis = 1`); `8 < 10` $\to$ pop `8` (`vis = 2`); `11 > 10` (`!st.empty()`) $\to$ `vis = 3`, `ans[0] = 3`, push `10`. Stack: `[11, 10]`.
* Return `ans =` **`[3, 1, 2, 1, 1, 0]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> canSeePersonsCount(vector<int>& heights) {
        int n = static_cast<int>(heights.size());
        vector<int> answer(n, 0);
        stack<int> st; // Strictly decreasing stack of heights to the right

        for (int i = n - 1; i >= 0; --i) {
            int h = heights[i];
            int visible = 0;

            // Every shorter person on the stack is visible and gets blocked by `h`
            while (!st.empty() && st.top() < h) {
                ++visible;
                st.pop();
            }

            // If a taller person remains on top, `h` can see that one taller person too
            if (!st.empty()) {
                ++visible;
            }

            answer[i] = visible;
            st.push(h);
        }

        return answer;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each element is pushed once and popped at most once across the entire right-to-left scan.

**Space Complexity:** $O(N)$ — st and answer each use at most $O(N)$ space.

## 6. Common Mistakes to Avoid

Forgetting if (!st.empty()) ++visible;: Misses the first taller person to the right (11 in Example 1), which is still visible even though it stops further sightlines.

## 7. Interview Follow-Ups & Q&A

**Q:** Why can we pop st.top() when st.top() < h while scanning right-to-left?

**A:** Any future person at index j < i who wants to look past index i must first clear heights[i] = h; since h > st.top(), anyone tall enough to see past i is already taller than st.top(), so st.top() is permanently occluded by i.
---

Reply **`next`** for **Batch 9**: **Section B: Monotonic Stack — Pattern B2: Histograms & Subarray Contribution** (**Concept Guide + Largest Rectangle in Histogram (LC 84), Maximal Rectangle (LC 85), Sum of Subarray Minimums (LC 907)**)!
