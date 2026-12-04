---
title: "Minimum Genetic Mutation – LeetCode 433 (Medium)"
order: 2014
difficulty: Medium
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Twitter]
leetcode: https://leetcode.com/problems/minimum-genetic-mutation/
---
# Minimum Genetic Mutation – LeetCode 433 (Medium)

* **LeetCode Link:** [LeetCode 433 – Minimum Genetic Mutation](https://leetcode.com/problems/minimum-genetic-mutation/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Implicit Graph BFS / State-Space Shortest Path — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Twitter

---

## 1. Topic Explanation: Implicit Graphs & Single-Step Mutations
A gene string has length `8` with characters from `{'A', 'C', 'G', 'T'}`. Each **valid gene string** in `bank` (plus `startGene`) is a **vertex** in an **implicit graph**.

An **edge** exists between two valid gene strings if they differ at **exact 1 character position** (one mutation). Since every single mutation costs `1` step and we want the **minimum number of mutations** to reach `endGene`, **BFS** finds the shortest mutation sequence.

---

## 2. Problem Explanation
A gene string can be represented as an 8-character string with choices from `'A'`, `'C'`, `'G'`, and `'T'`.

Suppose we need to investigate a mutation from a gene string `startGene` to a gene string `endGene` where one mutation is defined as **one single character changed** in the gene string. There is also a gene `bank` that records all the valid gene mutations—a gene must be in `bank` to make it a valid gene string.

Given `startGene`, `endGene`, and `bank`, return the **minimum number of mutations** needed to mutate from `startGene` to `endGene`, or `-1` if there is no such mutation.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
startGene = "AACCGGTT", endGene = "AACCGGTA", bank = ["AACCGGTA"]
```
* Change last character `'T' -> 'A'` $\rightarrow$ `"AACCGGTA"` (in `bank`) in **`1`** mutation.

### Example 2
```text
startGene = "AACCGGTT", endGene = "AAACGGTA", bank = ["AACCGGTA","AACCGCTA","AAACGGTA"]
```
* Step 1: `"AACCGGTT" -> "AACCGGTA"` (in `bank`).
* Step 2: `"AACCGGTA" -> "AAACGGTA"` (in `bank`).
* Total mutations = **`2`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <queue>
#include <unordered_set>
using namespace std;

class Solution {
public:
    int minMutation(string startGene, string endGene, vector<string>& bank) {
        unordered_set<string> validBank(bank.begin(), bank.end());
        if (!validBank.count(endGene)) {
            return -1;
        }

        queue<pair<string, int>> q;
        unordered_set<string> visited;

        q.push({startGene, 0});
        visited.insert(startGene);

        const char genes[4] = {'A', 'C', 'G', 'T'};

        while (!q.empty()) {
            auto [curr, steps] = q.front();
            q.pop();

            if (curr == endGene) {
                return steps;
            }

            for (int i = 0; i < static_cast<int>(curr.size()); ++i) {
                char original = curr[i];
                for (char g : genes) {
                    if (g == original) continue;
                    curr[i] = g;
                    if (validBank.count(curr) && !visited.count(curr)) {
                        visited.insert(curr);
                        q.push({curr, steps + 1});
                    }
                }
                curr[i] = original; // Restore character before testing next index
            }
        }

        return -1;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`if (!validBank.count(endGene)) return -1;`:** If `endGene` isn't even in `bank`, it can never be reached as a valid mutation.
* **Generating 1-edit neighbors in-place:** At each index `i` (`0..7`), we try `'A', 'C', 'G', 'T'`, check `validBank.count(curr) && !visited.count(curr)`, mark `visited`, push `{curr, steps + 1}`, and restore `curr[i] = original`.
* **Why generate mutations (`8 * 3 = 24` per string) instead of comparing all `bank` pairs?** Since `bank.size()` can be up to $10$ or larger in general variations, mutating the 8 characters is $O(L \cdot 4)$ per popped string instead of scanning all of `bank`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Model string transformations as **shortest path in an implicit unweighted graph** where neighbors differ by 1 character and exist in `bank`.

### Complexity Analysis
* **Time Complexity:** $O(B \cdot L \cdot \Sigma)$, where $B$ is bank size, $L = 8$ is gene length, and $\Sigma = 4$ is alphabet size (`A, C, G, T`). Each bank string enters `visited` at most once.
* **Space Complexity:** $O(B \cdot L)$ for `validBank`, `visited`, and the BFS queue.

---

## 7. Common Mistakes to Avoid
* **Forgetting to restore `curr[i] = original`:** Corrupts `curr` across iterations of `i`.
* **Allowing intermediate strings not in `bank`:** Every mutated state after `startGene` must be in `validBank`.

---

## 8. Follow-Up Questions
1. **How does this problem generalize to strings of arbitrary length $L$ and larger dictionaries?** It becomes *Word Ladder* (LeetCode 127), where bidirectional BFS can speed up search when branching is wide.
