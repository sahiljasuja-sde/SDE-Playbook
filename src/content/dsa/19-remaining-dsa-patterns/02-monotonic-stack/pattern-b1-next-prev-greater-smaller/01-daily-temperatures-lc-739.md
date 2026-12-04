---
title: Daily Temperatures – LeetCode 739 (Medium)
order: 2
subsection: DSA
---

# Daily Temperatures – LeetCode 739 (Medium)

* **LeetCode Link:** [LeetCode 739 – Daily Temperatures](https://leetcode.com/problems/daily-temperatures/)
* **Section & Pattern:** Section B – Monotonic Stack | Pattern B1 – Next Greater Element
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, TikTok

---

## 1. Problem Statement
Given an array of integers `temperatures` representing the daily temperatures, return an array `answer` such that `answer[i]` is the **number of days you have to wait after the `i`-th day to get a warmer temperature**.

If there is **no future day** for which this is possible, keep `answer[i] == 0` instead.

### Examples
* **Example 1:** `temperatures = [73, 74, 75, 71, 69, 72, 76, 73]` $\rightarrow$ Output: `[1, 1, 4, 2, 1, 1, 0, 0]`
* **Example 2:** `temperatures = [30, 40, 50, 60]` $\rightarrow$ Output: `[1, 1, 1, 0]`
* **Example 3:** `temperatures = [30, 60, 90]` $\rightarrow$ Output: `[1, 1, 0]`

---

## 2. Key Intuition

For each day `i`, we want the **nearest future index `j > i`** such that `temperatures[j] > temperatures[i]`, and we want `j - i` (or `0` if no such `j` exists).

Maintain a **monotonically decreasing stack of indices** `st` (meaning `temperatures[st[0]] >= temperatures[st[1]] >= ...` from bottom to top):
* Days sitting in `st` are **waiting for a warmer day** in the future.
* When we arrive at day `i` with `temperatures[i]`:
  * While `!st.empty() && temperatures[i] > temperatures[st.top()]`:
    * `prevDay = st.top(); st.pop();`
    * Day `i` is the **first** day after `prevDay` strictly warmer than `temperatures[prevDay]`, so `answer[prevDay] = i - prevDay;`!
  * Push `i` onto `st` so day `i` can wait for an even warmer future day.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `temperatures = [73, 74, 75, 71, 69, 72, 76, 73]`:

| Day `i` | `temp[i]` | Popped Indices (`prev`) & `answer[prev] = i - prev` | Stack After Push (`index:temp`) |
| :--- | :--- | :--- | :--- |
| `0` | `73` | None | `[0:73]` |
| `1` | `74` | `74 > 73` $\implies$ pop `0`, `ans[0] = 1 - 0 = 1` | `[1:74]` |
| `2` | `75` | `75 > 74` $\implies$ pop `1`, `ans[1] = 2 - 1 = 1` | `[2:75]` |
| `3` | `71` | None (`71 <= 75`) | `[2:75, 3:71]` |
| `4` | `69` | None (`69 <= 71`) | `[2:75, 3:71, 4:69]` |
| `5` | `72` | `72 > 69` $\implies$ pop `4`, `ans[4] = 5 - 4 = 1`; `72 > 71` $\implies$ pop `3`, `ans[3] = 5 - 3 = 2` | `[2:75, 5:72]` |
| `6` | `76` | `76 > 72` $\implies$ pop `5`, `ans[5] = 6 - 5 = 1`; `76 > 75` $\implies$ pop `2`, `ans[2] = 6 - 2 = 4` | `[6:76]` |
| `7` | `73` | None (`73 <= 76`) | `[6:76, 7:73]` |

Remaining indices in stack (`6` and `7`) never saw a warmer day, keeping `ans[6] = 0` and `ans[7] = 0` $\implies$ **`[1, 1, 4, 2, 1, 1, 0, 0]`**.

---

## 4. C++ Solution ($O(N)$ Time, $O(N)$ Space)

```cpp
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = static_cast<int>(temperatures.size());
        vector<int> answer(n, 0);
        stack<int> st; // Stores indices in decreasing order of temperature

        for (int i = 0; i < n; ++i) {
            while (!st.empty() && temperatures[i] > temperatures[st.top()]) {
                int prevIdx = st.top();
                st.pop();
                answer[prevIdx] = i - prevIdx;
            }
            st.push(i);
        }

        return answer;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N)$ — each of the $N$ indices is pushed once and popped at most once.

**Space Complexity:** $O(N)$ — stack can hold up to $N$ indices in a non-increasing temperature sequence.

## 6. Common Mistakes to Avoid

- **Using >= instead of > in temperatures[i] > temperatures[st.top()]:** A day with the same temperature is not warmer
- **Pushing temperatures[i] instead of index i:** Without the index, you cannot compute i - prevIdx.

## 7. Interview Follow-Ups & Q&A

**Q:** How would you solve this if temperatures arrived one day at a time in a real-time stream?

**A:** The exact same monotonic stack works online—whenever a new day's temperature arrives, it resolves any earlier pending days in the stack that are colder than today, and pushes today's index to await a future warmer day

---

Reply **`next`** for **Batch 7**: **Section B: Monotonic Stack — Pattern B1** (**#2 Next Greater Element I (LC 496)**, **#3 Next Greater Element II (LC 503)**, **#4 Online Stock Span (LC 901)**, and **#5 Remove K Digits (LC 402)**)!
