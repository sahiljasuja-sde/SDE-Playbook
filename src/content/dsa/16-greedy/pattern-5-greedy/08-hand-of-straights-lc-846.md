---
title: Hand of Straights – LeetCode 846 (Medium)
order: 9
subsection: DSA
---

# Hand of Straights – LeetCode 846 (Medium)

* **LeetCode Link:** [LeetCode 846 – Hand of Straights](https://leetcode.com/problems/hand-of-straights/)
* **Section & Pattern:** Pattern 5 – Greedy Algorithms | Ordered Map Consecutive-Group Consumption
* **Difficulty:** Medium
* **Priority:** **P2 – Important**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Problem Statement
Alice has some number of cards and she wants to rearrange the cards into groups so that **each group is of size `groupSize`**, and consists of **`groupSize` consecutive cards** (e.g., `[2, 3, 4]`).

Given an integer array `hand` where `hand[i]` is the value written on the `i`-th card and an integer `groupSize`, **return `true` if she can rearrange the cards, or `false` otherwise**.

---

## 2. Key Intuition: Always Start a New Consecutive Run at the Smallest Remaining Card

If `hand.size() % groupSize != 0`, return `false` immediately.

Otherwise, store card frequencies in `std::map<int, int> counts` (keys sorted ascending):
* The **smallest remaining key** `startVal = counts.begin()->first` (with frequency `need = counts.begin()->second`) **must** begin `need` consecutive groups `[startVal, startVal + 1, ..., startVal + groupSize - 1]`, because no smaller card exists to precede `startVal`!
* For `offset = 0 .. groupSize - 1`:
  * Let `card = startVal + offset`.
  * Look up `auto it = counts.find(card);`—if `it == counts.end() || it->second < need`, we cannot form all `need` groups $\to$ return `false`.
  * Subtract `it->second -= need;`; if `it->second == 0`, erase `it` from `counts`.
* Repeat until `counts` is empty; return `true`.

---

## 3. Detailed Step-by-Step Walkthrough

Consider `hand = [1, 2, 3, 6, 2, 3, 4, 7, 8], groupSize = 3` (`9` cards, `9 % 3 == 0`):
* Sorted counts: `{1:1, 2:2, 3:2, 4:1, 6:1, 7:1, 8:1}`.
* Smallest `startVal = 1` (`need = 1`): consumes `1` from `1, 2, 3` $\to$ `{2:1, 3:1, 4:1, 6:1, 7:1, 8:1}`.
* Smallest `startVal = 2` (`need = 1`): consumes `1` from `2, 3, 4` $\to$ `{6:1, 7:1, 8:1}`.
* Smallest `startVal = 6` (`need = 1`): consumes `1` from `6, 7, 8` $\to$ empty!
* Return **`true`**.

---

## 4. C++ Solution ($O(N \log U)$ Time, $O(U)$ Space)

```cpp
#include <vector>
#include <map>
using namespace std;

class Solution {
public:
    bool isNStraightHand(vector<int>& hand, int groupSize) {
        if (groupSize <= 0) {
            return false;
        }
        int n = static_cast<int>(hand.size());
        if (n % groupSize != 0) {
            return false;
        }

        map<int, int> counts;
        for (int card : hand) {
            ++counts[card];
        }

        while (!counts.empty()) {
            int startVal = counts.begin()->first;
            int need = counts.begin()->second;

            for (int offset = 0; offset < groupSize; ++offset) {
                int target = startVal + offset;
                auto it = counts.find(target);
                if (it == counts.end() || it->second < need) {
                    return false;
                }

                it->second -= need;
                if (it->second == 0) {
                    counts.erase(it);
                }
            }
        }

        return true;
    }
};

```

## 5. Complexity Analysis

**Time Complexity:** $O(N \log U)$ where $U \le N$ is the number of distinct card values — inserting N cards and erasing each of the U distinct keys takes $O(N \log U)$.

**Space Complexity:** $O(U)$ for counts.

## 6. Common Mistakes to Avoid

Decrementing by 1 per group instead of need all at once: Decrementing 1 at a time still works, but can take up to $O(N \cdot \text{groupSize})$ iterations instead of at most U outer iterations.

## 7. Interview Follow-Ups & Q&A

**Q:** How is LeetCode 1296 (Divide Array in Sets of K Consecutive Numbers) related?

**A:** It is the exact same problem under a different story—partitioning nums into sets of k consecutive integers.
---

That completes **Pattern 5: Greedy Algorithms**! Reply **`next`** for **Batch 7** to start **Pattern 6: Backtracking** (`00-concept-backtracking.md` + **Subsets (LC 78)**, **Subsets II (LC 90)**, **Permutations (LC 46)**, and **Combination Sum (LC 39)**)!
