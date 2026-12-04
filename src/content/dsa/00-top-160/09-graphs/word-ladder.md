---
title: Word Ladder
order: 99
subsection: "Graphs"
difficulty: Hard
leetcode: https://leetcode.com/problems/word-ladder/
tags: [dsa, cpp, faang-160, graphs, bfs, hash-set, string]
---

# LeetCode 127 — Word Ladder

**LeetCode:** [Word Ladder](https://leetcode.com/problems/word-ladder/)

## Problem

A **transformation sequence** from word `beginWord` to word `endWord` using a dictionary `wordList` is a sequence of words `beginWord -> s_1 -> s_2 -> ... -> s_k` such that every adjacent pair of words differs by a **single letter**, every `s_i` (`1 <= i <= k`) is in `wordList`, and `s_k == endWord`. Return the **number of words** in the shortest transformation sequence (or `0` if no such sequence exists).

**Example:**
```text
Input:  beginWord = "hit", endWord = "cog", wordList = {"hot", "dot", "dog", "lot", "log", "cog"}
Output: 5
Explanation: "hit" -> "hot" -> "dot" -> "dog" -> "cog" spans 5 words; Bidirectional BFS shrinks the search frontier dramatically.
```

---

## Optimal Approach: Bidirectional Frontier-Balancing BFS

### 1. Core Intuition

Instead of building an $O(N^2)$ pairwise adjacency graph, generate neighbors on the fly by mutating each character position `0 .. L - 1` across `'a'..'z'` ($26 \cdot L$ candidates per word) and looking them up in an `unordered_set<string> dict`:
1. If `dict.find(endWord) == dict.end()`, return `0` immediately.
2. Maintain **two frontiers** `beginSet = {beginWord}` and `endSet = {endWord}`, erasing words from `dict` as they are visited so they are never re-explored.
3. At each BFS step (`int steps = 1`), always expand whichever frontier is **smaller** (`if (beginSet.size() > endSet.size()) swap(beginSet, endSet);`) to minimize branching explosion.
4. For every mutated candidate `nextWord`:
   - If `endSet.count(nextWord)`, both search fronts have met—return `steps + 1`!
   - If `dict.erase(nextWord) > 0`, insert `nextWord` into `nextFront`.

### 2. Optimal C++ Solution

```cpp
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

class Solution {
public:
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> dict(wordList.begin(), wordList.end());
        if (dict.find(endWord) == dict.end()) {
            return 0;
        }

        unordered_set<string> beginSet{beginWord};
        unordered_set<string> endSet{endWord};
        dict.erase(beginWord);
        dict.erase(endWord);

        int steps = 1;
        while (!beginSet.empty() && !endSet.empty()) {
            if (beginSet.size() > endSet.size()) {
                swap(beginSet, endSet);
            }

            unordered_set<string> nextFront;
            for (const string& word : beginSet) {
                string curr = word;
                for (size_t i = 0; i < curr.size(); ++i) {
                    char orig = curr[i];
                    for (char ch = 'a'; ch <= 'z'; ++ch) {
                        if (ch == orig) continue;
                        curr[i] = ch;

                        if (endSet.count(curr)) {
                            return steps + 1;
                        }
                        if (dict.erase(curr) > 0) {
                            nextFront.insert(curr);
                        }
                    }
                    curr[i] = orig;
                }
            }

            beginSet = std::move(nextFront);
            ++steps;
        }

        return 0;
    }
};
```

### 3. Detailed Dry Run

**Input:** `beginWord = "hit"`, `endWord = "cog"`, `wordList = {"hot", "dot", "dog", "lot", "log", "cog"}`

- Init: `beginSet = {"hit"}`, `endSet = {"cog"}`, `steps = 1`.
- Step 1 (expand `{"hit"}`): finds `"hot"` in `dict` $\rightarrow$ `beginSet = {"hot"}`, `steps = 2`.
- Step 2 (expand `{"hot"}`): finds `"dot"`, `"lot"` $\rightarrow$ `beginSet = {"dot", "lot"}`, `steps = 3`.
- Step 3 (`endSet.size() == 1 < beginSet.size() == 2` $\rightarrow$ swaps to expand `{"cog"}`): finds `"dog"`, `"log"` $\rightarrow$ `beginSet = {"dog", "log"}`, `endSet = {"dot", "lot"}`, `steps = 4`.
- Step 4 (expand `{"dog", "log"}`): `"dog"` mutates to `"dot"`, which hits `endSet` $\rightarrow$ returns `4 + 1 = 5`!

**Final Output:** `5`

### 4. Why This Works

Bidirectional BFS reduces explored states from $O(b^d)$ down to $O(b^{d/2})$ (where $b$ is branching factor and $d$ is shortest path length), while `dict.erase(curr)` simultaneously checks membership and marks `curr` visited in one hash lookup.

### 5. Important Edge Cases & Follow-Ups

- **`endWord` missing from `wordList`:** Guarded upfront in $O(1)$ (`dict.find(endWord) == dict.end()`), even if `endWord` is 1 edit away from `beginWord`.
- **Follow-up — Return all shortest transformation paths (Word Ladder II, LC 126):** Record a parent DAG (`parents[nextWord].push_back(word)`) across BFS levels without deleting words mid-level, then backtrack from `endWord` to `beginWord`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \cdot L^2)$ | At most $N$ dictionary words each test $26 \cdot L$ character mutations with $O(L)$ string hashing. |
| **Space** | $O(N \cdot L)$ | Hash sets store up to $N$ words of length $L$. |

> **Interview Pattern:** Bidirectional Frontier-Balancing BFS (`if (frontA.size() > frontB.size()) swap(frontA, frontB)`). Standard optimization when both source and target states are explicitly known.
