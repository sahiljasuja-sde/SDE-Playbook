---
title: "Word Ladder – LeetCode 127 (Hard)"
order: 2015
difficulty: Hard
subsection: "BFS: Shortest Path and Level-Based Traversal"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg, Apple, Uber]
leetcode: https://leetcode.com/problems/word-ladder/
---
# Word Ladder – LeetCode 127 (Hard)

* **LeetCode Link:** [LeetCode 127 – Word Ladder](https://leetcode.com/problems/word-ladder/)
* **Priority:** **P1 – Must Do** *(Essential interview pattern)*
* **Topic & Difficulty:** Implicit Graph BFS / Shortest Transformation Sequence — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg, Apple, Uber

---

## 1. Topic Explanation: Shortest Path in an Implicit Word Graph
Each word of length $L$ is a vertex, and an undirected edge connects two words differing by **exact 1 letter**.

Starting from `beginWord` (transformation sequence length `1`), **BFS** explores words differing by 1 letter at each level. The first time we reach `endWord`, the sequence length is guaranteed to be the **shortest** possible.

---

## 2. Problem Explanation
A **transformation sequence** from word `beginWord` to word `endWord` using a dictionary `wordList` is a sequence of words `beginWord -> s_1 -> s_2 -> ... -> s_k` such that:
* Every adjacent pair of words differs by a **single letter**.
* Every `s_i` for `1 <= i <= k` is in `wordList`. (`beginWord` does not need to be in `wordList`.)
* `s_k == endWord`.

Given two words `beginWord` and `endWord`, and a dictionary `wordList`, return the **number of words in the shortest transformation sequence** from `beginWord` to `endWord`, or `0` if no such sequence exists.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
beginWord = "hit", endWord = "cog"
wordList = ["hot","dot","dog","lot","log","cog"]
```
* Shortest sequence: `"hit" -> "hot" -> "dot" -> "dog" -> "cog"` (5 words) $\rightarrow$ return **`5`**.
* *(Note: `"hit" -> "hot" -> "lot" -> "log" -> "cog"` also has length `5`.)*

### Example 2 (`endWord` Not in `wordList`)
```text
beginWord = "hit", endWord = "cog"
wordList = ["hot","dot","dog","lot","log"]
```
* `"cog"` is not in `wordList` $\rightarrow$ return **`0`**.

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
    int ladderLength(string beginWord, string endWord, vector<string>& wordList) {
        unordered_set<string> dict(wordList.begin(), wordList.end());
        if (!dict.count(endWord)) {
            return 0;
        }

        queue<pair<string, int>> q;
        q.push({beginWord, 1});
        if (dict.count(beginWord)) {
            dict.erase(beginWord);
        }

        while (!q.empty()) {
            auto [word, length] = q.front();
            q.pop();

            if (word == endWord) {
                return length;
            }

            for (int i = 0; i < static_cast<int>(word.size()); ++i) {
                char orig = word[i];
                for (char ch = 'a'; ch <= 'z'; ++ch) {
                    if (ch == orig) continue;
                    word[i] = ch;
                    if (dict.count(word)) {
                        dict.erase(word); // Erasing acts as marking visited
                        q.push({word, length + 1});
                    }
                }
                word[i] = orig;
            }
        }

        return 0;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`dict.erase(word)` as `visited`:** Once a word in `wordList` is reached via BFS, no later path can reach it in fewer steps, so erasing it from `dict` marks it visited and prevents revisiting in $O(1)$ average time.
* **Initial `length = 1`:** Sequence length counts words (`"hit"` alone has length 1).

---

## 6. Key Intuition & Complexity

### Key Intuition
* BFS guarantees shortest path in unweighted graphs; mutating each position across `'a'..'z'` discovers 1-edit neighbors in $O(L \cdot 26)$ per word.

### Complexity Analysis
* **Time Complexity:** $O(N \cdot L \cdot 26)$ where $N$ is `wordList.size()` and $L$ is word length (each word is popped at most once, and each pop tries $25 \cdot L$ character replacements, each taking $O(L)$ to hash/compare).
* **Space Complexity:** $O(N \cdot L)$ for `dict` and the BFS queue.

---

## 7. Common Mistakes to Avoid
* **Returning `-1` instead of `0` when unreachable:** The problem specifies returning `0` when no sequence exists.
* **Forgetting to restore `word[i] = orig`:** Breaks subsequent character positions.

---

## 8. Follow-Up Questions
1. **How can you optimize when the graph branches widely from both ends?** Use **Bidirectional BFS**, expanding from the smaller frontier (`beginSet` vs `endSet`) each step until the two sets intersect.
2. **What if the problem asks for *all* shortest transformation sequences (LeetCode 126)?** Use BFS to build shortest-distance levels/parents, followed by DFS backtracking along shortest-path edges.
