---
title: "Find the Town Judge – LeetCode 997 (Easy)"
order: 2758
difficulty: Easy
subsection: "Advanced Graph Algorithms"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/find-the-town-judge/
---
# Find the Town Judge – LeetCode 997 (Easy)

* **LeetCode Link:** [LeetCode 997 – Find the Town Judge](https://leetcode.com/problems/find-the-town-judge/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Graph Indegree & Outdegree Counting — **Easy**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Indegree vs. Outdegree in a Directed Trust Graph
Each trust pair `[a, b]` represents a directed edge `a -> b` (`a` trusts `b`). For a person `x` (`1 .. n`) to be the **town judge**, two conditions must hold:
1. The town judge **trusts nobody** $\implies$ `outdegree[x] == 0`.
2. **Everybody else** (`n - 1` other people) trusts the town judge $\implies$ `indegree[x] == n - 1`.

Equivalently, if we define `netTrust[i] = indegree[i] - outdegree[i]`:
* A judge has `indegree == n - 1` and `outdegree == 0`, so `netTrust[judge] == n - 1`.
* Anyone who trusts at least one person has `outdegree >= 1`, so `netTrust[i] <= (n - 1) - 1 = n - 2`.

Thus, the town judge is the **unique** vertex `i` (`1 .. n`) with `netTrust[i] == n - 1` (provided `n >= 1`).

---

## 2. Problem Explanation
In a town, there are `n` people labeled from `1` to `n`. There is a rumor that one of these people is secretly the town judge.

If the town judge exists, then:
1. The town judge trusts nobody.
2. Everybody (except for the town judge) trusts the town judge.
3. There is **exact one person** that satisfies both properties 1 and 2.

You are given an array `trust` where `trust[i] = [ai, bi]` representing that the person labeled `ai` trusts the person labeled `bi`. If a trust relationship does not exist in `trust` array, then such a trust relationship does not exist.

Return the **label of the town judge** if the town judge exists and can be identified, or return `-1` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
n = 3, trust = [[1,3],[2,3]]
```
* Person `1`: `outdegree = 1`, `indegree = 0` $\implies$ `netTrust[1] = -1`.
* Person `2`: `outdegree = 1`, `indegree = 0` $\implies$ `netTrust[2] = -1`.
* Person `3`: `outdegree = 0`, `indegree = 2` $\implies$ `netTrust[3] = +2 == n - 1`.
* Town judge = **`3`**.

### Example 2 (Judge Trusts Someone)
```text
n = 3, trust = [[1,3],[2,3],[3,1]]
```
* Person `3` now has `outdegree = 1` and `indegree = 2` $\implies$ `netTrust[3] = 1 != 2`.
* No one has `netTrust == 2` $\implies$ return **`-1`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findJudge(int n, vector<vector<int>>& trust) {
        vector<int> netTrust(n + 1, 0);

        for (const auto& t : trust) {
            int truster = t[0];
            int trusted = t[1];
            --netTrust[truster];
            ++netTrust[trusted];
        }

        for (int i = 1; i <= n; ++i) {
            if (netTrust[i] == n - 1) {
                return i;
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`--netTrust[truster];`:** `truster` trusts someone, so their out-degree increases by `1`, decreasing their net score by `1`.
* **`++netTrust[trusted];`:** `trusted` receives a vote of trust, increasing their in-degree (and net score) by `1`.
* **Checking `netTrust[i] == n - 1`:** Only a person with `indegree == n - 1` and `outdegree == 0` can reach `n - 1`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* The town judge is a **universal sink** in a directed trust graph: zero outgoing edges and `n - 1` incoming edges.

### Complexity Analysis
* **Time Complexity:** $O(V + E)$ where $V = n$ and $E = \text{trust.size()}$.
* **Space Complexity:** $O(V)$ for `netTrust`.

---

## 7. Common Mistakes to Avoid
* **Checking only `indegree[i] == n - 1` without checking `outdegree[i] == 0`:** A person trusted by all `n - 1` others who also trusts someone (`outdegree >= 1`) is not the judge.
* **Using `0 .. n - 1` instead of `1 .. n`:** People are labeled `1` to `n`.

---

## 8. Follow-Up Questions
1. **What if `n == 1` and `trust` is empty `[]`?** `netTrust[1] == 0 == n - 1`, so person `1` is trivially the judge (`return 1`).
