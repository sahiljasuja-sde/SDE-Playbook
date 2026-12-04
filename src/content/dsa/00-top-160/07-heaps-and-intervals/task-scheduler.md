---
title: Task Scheduler
order: 71
subsection: "Heaps & Intervals"
difficulty: Medium
leetcode: https://leetcode.com/problems/task-scheduler/
tags: [dsa, cpp, faang-160, heap, greedy, arrays]
---

# LeetCode 621 — Task Scheduler

**LeetCode:** [Task Scheduler](https://leetcode.com/problems/task-scheduler/)

## Problem

You are given an array of CPU `tasks`, each represented by a capital letter `'A'` to `'Z'`, and a non-negative integer cooling interval `n`. Each CPU interval can execute one task or remain idle, and identical tasks must be separated by at least `n` intervals. Return the **minimum number of CPU intervals** required to complete all tasks.

**Example:**
```text
Input:  tasks = {'A', 'A', 'A', 'B', 'B', 'B'}, n = 2
Output: 8
Explanation: Optimal schedule A -> B -> idle -> A -> B -> idle -> A -> B takes 8 intervals.
```

---

## Optimal Approach: Greedy Peak-Frequency Frame Formula ($O(N)$ Time, $O(1)$ Space)

### 1. Core Intuition

The most frequent task(s) dictate the minimum frame skeleton of the schedule:
1. Count occurrences of `'A'..'Z'` in `array<int, 26> freq{}`.
2. Find `maxFreq` (the highest task frequency) and `maxCount` (how many distinct tasks tie at `maxFreq`).
3. Place the `maxFreq - 1` full cycles of length `n + 1` anchored by the peak tasks, followed by the final trailing row containing only the `maxCount` peak tasks:
   $$\text{frameSlots} = (\text{maxFreq} - 1) \times (n + 1) + \text{maxCount}$$
4. If there are enough diverse non-peak tasks to overflow all idle slots without forcing extra waits, every task executes back-to-back in `tasks.size()` intervals—so the answer is `max(static_cast<int>(tasks.size()), frameSlots)`.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        array<int, 26> freq{};
        for (char t : tasks) {
            ++freq[t - 'A'];
        }

        int maxFreq = *max_element(freq.begin(), freq.end());
        int maxCount = 0;
        for (int count : freq) {
            if (count == maxFreq) {
                ++maxCount;
            }
        }

        int frameSlots = (maxFreq - 1) * (n + 1) + maxCount;
        return max(static_cast<int>(tasks.size()), frameSlots);
    }
};
```

### 3. Detailed Dry Run

**Input:** `tasks = {'A', 'A', 'A', 'B', 'B', 'B'}`, `n = 2`

- `freq['A'] = 3`, `freq['B'] = 3` $\rightarrow$ `maxFreq = 3`, `maxCount = 2`.
- `frameSlots = (3 - 1) * (2 + 1) + 2 = 2 * 3 + 2 = 8`.
- `max(6, 8) = 8`.

**Final Output:** `8`

### 4. Why This Works

Any task with frequency `< maxFreq` fits cleanly across the `maxFreq - 1` columns (and wraps onto extra columns if total tasks exceed `frameSlots`), guaranteeing no identical tasks ever sit closer than distance `n + 1`.

### 5. Important Edge Cases & Follow-Ups

- **`n == 0`:** `frameSlots = (maxFreq - 1) * 1 + maxCount <= tasks.size()`, returning `tasks.size()`.
- **Many distinct tasks (`tasks = {'A','A','A','B','B','B','C','D','E','F'}, n = 2`):** `frameSlots = 8 < 10`, returning `tasks.size() = 10` (zero idle intervals needed).
- **Follow-up — Output the actual execution schedule:** Simulate tick-by-tick using a **Max-Heap** of ready task counts paired with a **FIFO Cooldown Queue** `{remainingCount, availableTick}` in $O(\text{time} \cdot \log 26)$ time.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N)$ | Single pass over $N$ tasks plus a constant 26-bucket scan. |
| **Space** | $O(1)$ | Fixed 26-element frequency array. |

> **Interview Pattern:** Bottleneck Frame Construction (`(maxFreq - 1) * (n + 1) + maxCount`). Know both this $O(N)$ closed-form solution and the Max-Heap + Cooldown Queue simulation if asked to emit the actual schedule.
