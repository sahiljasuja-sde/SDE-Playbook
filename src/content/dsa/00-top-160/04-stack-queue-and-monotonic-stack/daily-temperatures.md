---
title: Daily Temperatures
order: 38
subsection: "Stack, Queue & Monotonic"
difficulty: Medium
leetcode: https://leetcode.com/problems/daily-temperatures/
tags: [dsa, cpp, faang-160, monotonic-stack, arrays]
---

# LeetCode 739 — Daily Temperatures

**LeetCode:** [Daily Temperatures](https://leetcode.com/problems/daily-temperatures/)

## Problem

Given an array of integers `temperatures` representing the daily temperatures, return an array `answer` such that `answer[i]` is the number of days you have to wait after the $i$-th day to get a warmer temperature. If there is no future day for which this is possible, keep `answer[i] == 0`.

**Example:**
```text
Input:  temperatures = {73, 74, 75, 71, 69, 72, 76, 73}
Output: {1, 1, 4, 2, 1, 1, 0, 0}
Explanation: Each incoming warmer temperature resolves all cooler unresolved days waiting on the monotonic stack.
```

---

## Optimal Approach: Monotonic Decreasing Index Stack

### 1. Core Intuition

Maintain a stack of **indices** whose temperatures are in **monotonically non-increasing** order from bottom to top (days still waiting for a warmer day):
1. Initialize `vector<int> ans(n, 0)` and `stack<int> st`.
2. For each day `i` from `0` to `n - 1`:
   - While `!st.empty() && temperatures[i] > temperatures[st.top()]`, day `i` is the **first warmer day** for `prevIdx = st.top()`: set `ans[prevIdx] = i - prevIdx` and `st.pop()`.
   - Push `st.push(i)`.
3. Any indices remaining on `st` at the end have no warmer future day and keep their default `0`.

### 2. Optimal C++ Solution

```cpp
#include <stack>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = static_cast<int>(temperatures.size());
        vector<int> ans(n, 0);
        stack<int> st;

        for (int i = 0; i < n; ++i) {
            while (!st.empty() && temperatures[i] > temperatures[st.top()]) {
                int prevIdx = st.top();
                st.pop();
                ans[prevIdx] = i - prevIdx;
            }
            st.push(i);
        }

        return ans;
    }
};
```

### 3. Detailed Dry Run

**Input:** `temperatures = {73, 74, 75, 71, 69, 72, 76, 73}`

- `i = 0 (73)`: `st = [0]`
- `i = 1 (74 > 73)`: pops `0` (`ans[0] = 1 - 0 = 1`), `st = [1]`
- `i = 2 (75 > 74)`: pops `1` (`ans[1] = 2 - 1 = 1`), `st = [2]`
- `i = 3 (71)`, `i = 4 (69)`: `st = [2, 3, 4]`
- `i = 5 (72)`: pops `4` (`ans[4] = 1`), pops `3` (`ans[3] = 2`), `st = [2, 5]`
- `i = 6 (76)`: pops `5` (`ans[5] = 1`), pops `2` (`ans[2] = 4`), `st = [6]`
- `i = 7 (73)`: `st = [6, 7]` $\rightarrow$ remaining entries stay `0`.

**Final Output:** `{1, 1, 4, 2, 1, 1, 0, 0}`

### 4. Why This Works

Because temperatures on the stack decrease from bottom to top, any incoming day warmer than `st.top()` is guaranteed to be the *nearest* warmer day for every element it pops.

### 5. Important Edge Cases & Follow-Ups

- **Equal temperatures (`{70, 70, 71}`):** Strict inequality `temperatures[i] > temperatures[st.top()]` ensures equal temperatures wait until `71` (`{2, 1, 0}`).
- **Follow-up — $O(1)$ extra space reverse jump pass:** Scan right-to-left using already-computed `ans[j]` offsets to jump forward across cooler stretches in $O(n)$ time and $O(1)$ auxiliary space.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(n)$ | Every index is pushed onto the stack once and popped at most once. |
| **Space** | $O(n)$ | Stack stores up to $n$ indices when temperatures are non-increasing. |

> **Interview Pattern:** Monotonic Decreasing Stack for Next Greater Element (`while (!st.empty() && A[i] > A[st.top()])`). Store **indices** so distance `i - prevIdx` is directly computable.
