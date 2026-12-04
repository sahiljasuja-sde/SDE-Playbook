---
title: Task Scheduler – LeetCode 621 (Medium)
order: 5
subsection: DSA
---

# Task Scheduler – LeetCode 621 (Medium)

* **LeetCode Link:** [LeetCode 621 – Task Scheduler](https://leetcode.com/problems/task-scheduler/)
* **Section & Pattern:** Section C – Heaps / K-Way Merge | Pattern C2 – Max-Heap Scheduling + Cooldown
* **Difficulty:** Medium
* **Priority:** **P1 – Must Do**
* **Companies:** Amazon, Meta, Microsoft, Google, Apple, Bloomberg, Uber

---

## 1. Problem Statement
You are given an array of CPU `tasks`, each represented by an uppercase letter `'A'..'Z'`, and a non-negative integer `n` representing the **cooldown interval** between two **same** tasks.

That means there must be **at least `n` intervals** between any two occurrences of the **same task** (any other task or an `idle` slot counts as `1` interval).

Return the **minimum number of CPU intervals** required to finish all given tasks.

### Examples
* **Example 1:** `tasks = ["A","A","A","B","B","B"], n = 2`
  * Schedule: `A -> B -> idle -> A -> B -> idle -> A -> B` (7 intervals; wait: `A` at 0, `B` at 1, `idle` at 2, `A` at 3 (`3 - 0 - 1 = 2` gap!), `B` at 4 (`4 - 1 - 1 = 2` gap!), `idle` at 5, `A` at 6, `B` at 7 $\implies$ **`8`** intervals!). Output: **`8`**.
* **Example 2:** `tasks = ["A","C","A","B","D","B"], n = 1` $\rightarrow$ Output: **`6`** (no idles needed).

---

## 2. Key Intuition: Greedily Schedule Highest-Frequency Available Tasks

To minimize idle time, always schedule the **most frequent remaining task** that is currently off cooldown:
1. Count task frequencies in `freq[26]` and push all positive counts into a **max-heap** `maxHeap`.
2. In each **cycle** of up to `cycleLen = n + 1` slots:
   * Pop up to `cycleLen` tasks from `maxHeap`, executing `1` unit of each (`count - 1`) and storing any tasks with `count - 1 > 0` in a temporary `remList`.
   * After popping `executed` tasks:
     * If `!maxHeap.empty()` (meaning more tasks still remain after this cycle), the remaining `cycleLen - executed` slots in this cycle must be **`idle`** (`time += cycleLen;`).
     * If `maxHeap.empty()` (no tasks left after this cycle), we only need `executed` slots (`time += executed;`), avoiding trailing idle slots at the very end!
   * Push all remaining tasks from `remList` back into `maxHeap` for the next cycle.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `tasks = ["A","A","A","B","B","B"], n = 2` (`cycleLen = 3`):
* Initial `maxHeap`: `[3, 3]`. `time = 0`.
* **Cycle 1:** Pop `3` (`A`) $\to$ `remList = [2]`; pop `3` (`B`) $\to$ `remList = [2, 2]`. `executed = 2`. Since `!maxHeap.empty()`? Wait: `maxHeap` is now empty, while `remList` is non-empty! Notice we should check `!maxHeap.empty() || !remList.empty()` to know whether more tasks exist after this cycle! Since `!remList.empty()`, `time += 3` (`time = 3`), push `[2, 2]` back to `maxHeap`.
* **Cycle 2:** Pop `2`, pop `2` (`executed = 2`). `!remList.empty()` is true (`[1, 1]`), `time += 3` (`time = 6`), push `[1, 1]`.
* **Cycle 3:** Pop `1`, pop `1` (`executed = 2`). Both `maxHeap` and `remList` are now empty $\to$ `time += executed` (`6 + 2 = 8`)!
* Return **`8`**.

---

## 4. C++ Solution ($O(T)$ Time, $O(1)$ Space)

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int leastInterval(vector<char>& tasks, int n) {
        vector<int> freq(26, 0);
        for (char t : tasks) {
            ++freq[t - 'A'];
        }

        priority_queue<int> maxHeap;
        for (int count : freq) {
            if (count > 0) {
                maxHeap.push(count);
            }
        }

        int intervals = 0;
        int cycleLen = n + 1;

        while (!maxHeap.empty()) {
            vector<int> nextRound;
            nextRound.reserve(cycleLen);
            int executed = 0;

            for (int slot = 0; slot < cycleLen && !maxHeap.empty(); ++slot) {
                int cnt = maxHeap.top();
                maxHeap.pop();
                ++executed;

                if (cnt - 1 > 0) {
                    nextRound.push_back(cnt - 1);
                }
            }

            for (int rem : nextRound) {
                maxHeap.push(rem);
            }

            // If any tasks remain for future cycles, the full `cycleLen` window is consumed;
            // otherwise only `executed` slots are needed (no trailing idle padding).
            if (!maxHeap.empty()) {
                intervals += cycleLen;
            } else {
                intervals += executed;
            }
        }

        return intervals;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(T)$ where $T = \text{tasks.size()}$ — there are at most 26 distinct task types, so each heap push/pop is $O(1)$ and total work scales linearly with T.

**Space Complexity:** $O(1)$ — freq, maxHeap, and nextRound hold at most 26 elements.

## 6. Common Mistakes to Avoid

- **Adding n + 1 intervals on the last batch when no tasks remain:** Creates unnecessary trailing idle slots at the end of the schedule.

## 7. Interview Follow-Ups & Q&A

**Q:** Is there an $O(T)$ closed-form math formula for this problem?

**A:**
- **Yes:** let maxFreq be the maximum frequency among tasks and numMaxFreq be how many distinct tasks tie for maxFreq; then the answer is max(static_cast<int>(tasks.size()), (maxFreq - 1) * (n + 1) + numMaxFreq)

---
