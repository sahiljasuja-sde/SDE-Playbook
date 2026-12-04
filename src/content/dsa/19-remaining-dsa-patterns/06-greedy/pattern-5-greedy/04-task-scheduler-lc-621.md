---
title: Task Scheduler – LeetCode 621 (Medium)
order: 5
subsection: DSA
---

# Task Scheduler – LeetCode 621 (Medium)

* **LeetCode Link:** [LeetCode 621 – Task Scheduler](https://leetcode.com/problems/task-scheduler/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Maximum-Frequency Frame Formula
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
You are given an array of CPU `tasks`, each represented by an uppercase letter `'A'..'Z'`, and a non-negative integer `n` representing the **cooldown interval** between two **same** tasks.

Return the **minimum number of CPU intervals** required to finish all given tasks.

### Examples
* **Example 1:** `tasks = ["A","A","A","B","B","B"], n = 2` $\rightarrow$ Output: **`8`** (`A B idle A B idle A B`).
* **Example 2:** `tasks = ["A","C","A","B","D","B"], n = 1` $\rightarrow$ Output: **`6`**.

---

## 2. Key Intuition: Frame Construction Around Highest-Frequency Tasks

Let `maxFreq` be the highest count of any single task, and `maxFreqCount` be how many distinct tasks have frequency equal to `maxFreq`:
* Place the `maxFreq` copies of a top task first, leaving `n` slots between consecutive copies:
  $$\text{A \_ \_ A \_ \_ A}$$
  There are **`maxFreq - 1` gaps**, each of size **`n`**, followed by **`maxFreqCount`** tasks in the final column (e.g., `A` and `B` both appear `3` times in Example 1):
  $$\text{frameSlots} = (\text{maxFreq} - 1) \times (n + 1) + \text{maxFreqCount}$$
* Other tasks with frequency `< maxFreq` fill idle slots inside the gaps. If there are **more tasks than idle slots** (e.g., `n = 0` or many distinct tasks), no idle slots are needed at all and every task runs back-to-back, taking **`tasks.size()`** intervals!
* Therefore, the exact minimum intervals is:
  $$\max\bigl(\text{tasks.size()},\; (\text{maxFreq} - 1) \times (n + 1) + \text{maxFreqCount}\bigr)$$

---

## 3. Detailed Step-by-Step Walkthrough

Consider `tasks = ["A","A","A","B","B","B"], n = 2`:
* `freq['A'] = 3`, `freq['B'] = 3` $\implies$ `maxFreq = 3`, `maxFreqCount = 2`.
* `(3 - 1) * (2 + 1) + 2 = 2 * 3 + 2 = 8`.
* `max(6, 8)` = **`8`**.

---

## 4. C++ Solution ($O(T)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        vector<int> freq(26, 0);
        int maxFreq = 0;

        for (char t : tasks) {
            int idx = t - 'A';
            ++freq[idx];
            maxFreq = max(maxFreq, freq[idx]);
        }

        int maxFreqCount = 0;
        for (int count : freq) {
            if (count == maxFreq) {
                ++maxFreqCount;
            }
        }

        int frameIntervals = (maxFreq - 1) * (n + 1) + maxFreqCount;
        return max(static_cast<int>(tasks.size()), frameIntervals);
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(T)$ where $T = \text{tasks.size()}$ — counting tasks is $O(T)$ and scanning the 26 frequencies is $O(1)$.

**Space Complexity:** $O(1)$ — fixed 26-element freq array.

## 6. Common Mistakes to Avoid

Using (maxFreq - 1) * n without accounting for (n + 1) stride and maxFreqCount: Each block starting with a maxFreq occurrence spans n + 1 slots, and the final wave includes all maxFreqCount tied tasks.

## 7. Interview Follow-Ups & Q&A

**Q:** How does this compare to the priority-queue simulation?

**A:** Both run in $O(T)$ time and $O(1)$ space; the closed-form formula is super concise for computing total intervals, while the max-heap simulation is helpful if you also need to emit the concrete task execution sequence.
---

Reply **`next`** for **Batch 6** (completing **Pattern 5: Greedy Algorithms** with **#5 Partition Labels (LC 763)**, **#6 Reorganize String (LC 767)**, **#7 Candy (LC 135)**, and **#8 Hand of Straights (LC 846)**)!
