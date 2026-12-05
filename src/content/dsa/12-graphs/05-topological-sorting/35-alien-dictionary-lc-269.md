---
title: "Alien Dictionary – LeetCode 269 (Hard)"
order: 2335
difficulty: Hard
subsection: "Topological Sorting"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Airbnb, Bloomberg, Uber]
leetcode: https://leetcode.com/problems/alien-dictionary/
---
# Alien Dictionary – LeetCode 269 (Hard)

* **LeetCode Link:** [LeetCode 269 – Alien Dictionary](https://leetcode.com/problems/alien-dictionary/) *(also LintCode 892)*
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Topological Sorting on Inferred Character Ordering (Kahn's Algorithm + Edge Case Validation) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Airbnb, Bloomberg, Uber

---

## 1. Topic Explanation: Extracting Precedence Edges from Adjacent Sorted Words
In a dictionary sorted according to an unknown alien alphabet, comparing **adjacent words** `w1 = words[i]` and `w2 = words[i + 1]` reveals character ordering:
* Scan `j` from `0` to `min(w1.size(), w2.size()) - 1` to find the **first index `j` where `w1[j] != w2[j]`**.
* Because `w1` comes before `w2` in sorted order, **`w1[j]` comes before `w2[j]`** in the alien alphabet $\rightarrow$ add directed edge **`w1[j] -> w2[j]`** (and increment `indegree[w2[j]]`). Stop scanning further characters of `w1` and `w2` once the first mismatch is found (later characters don't dictate lexicographical order between `w1` and `w2`).
* **Invalid Prefix Rule:** If `w1.size() > w2.size()` and `w2` is an **exact prefix** of `w1` (e.g., `"abcd"` before `"ab"`), the dictionary ordering is **invalid** $\rightarrow$ immediately return `""`!
* Run **Kahn's topological sort** over all **distinct characters** present in `words`. If the resulting topological string has length equal to the total number of distinct characters, return it; otherwise a cycle exists (`return ""`).

---

## 2. Problem Explanation
There is a new alien language that uses the English alphabet. However, the order among the letters is **unknown to you**.

You are given a list of strings `words` from the alien language's dictionary. Now it is claimed that the strings in `words` are **sorted lexicographically** by the rules of this new language.

If this claim is incorrect, and the given arrangement of string in `words` cannot correspond to any order of letters, return `""`. Otherwise, return a string of the **unique letters** in the new alien language sorted in **lexicographically increasing order** by the new language's rules. If there are multiple solutions, return **any** of them.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1
```text
words = ["wrt","wrf","er","ett","rftt"]
```
* Compare `"wrt"` vs `"wrf"`: first diff at index 2 $\rightarrow$ `'t' -> 'f'`.
* Compare `"wrf"` vs `"er"`: first diff at index 0 $\rightarrow$ `'w' -> 'e'`.
* Compare `"er"` vs `"ett"`: first diff at index 1 $\rightarrow$ `'r' -> 't'`.
* Compare `"ett"` vs `"rftt"`: first diff at index 0 $\rightarrow$ `'e' -> 'r'`.
* Edges: `t -> f`, `w -> e`, `r -> t`, `e -> r`.
* Topological order: **`"wertf"`**.

### Example 2 (Invalid Prefix Order)
```text
words = ["abc", "ab"]
```
* `"ab"` is a prefix of `"abc"` yet appears *after* `"abc"` $\rightarrow$ impossible in any lexicographical order $\rightarrow$ return **`""`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <queue>
#include <unordered_map>
#include <unordered_set>
#include <algorithm>
using namespace std;

class Solution {
public:
    string alienOrder(vector<string>& words) {
        unordered_map<char, unordered_set<char>> adj;
        unordered_map<char, int> indegree;

        // Register all distinct characters present in words
        for (const string& w : words) {
            for (char ch : w) {
                if (!inddegree.count(ch)) {
                    indegree[ch] = 0;
                }
            }
        }

        // Extract ordering constraints from adjacent word pairs
        for (size_t i = 0; i + 1 < words.size(); ++i) {
            const string& w1 = words[i];
            const string& w2 = words[i + 1];

            size_t minLen = min(w1.size(), w2.size());
            bool foundDiff = false;

            for (size_t j = 0; j < minLen; ++j) {
                if (w1[j] != w2[j]) {
                    if (!adj[w1[j]].count(w2[j])) {
                        adj[w1[j]].insert(w2[j]);
                        ++indegree[w2[j]];
                    }
                    foundDiff = true;
                    break;
                }
            }

            if (!foundDiff && w1.size() > w2.size()) {
                return ""; // Invalid prefix ordering like ["abc", "ab"]
            }
        }

        queue<char> q;
        for (const auto& [ch, deg] : indegree) {
            if (deg == 0) {
                q.push(ch);
            }
        }

        string order;
        order.reserve(indegree.size());

        while (!q.empty()) {
            char u = q.front();
            q.pop();
            order.push_back(u);

            for (char v : adj[u]) {
                if (--indegree[v] == 0) {
                    q.push(v);
                }
            }
        }

        if (order.size() != indegree.size()) {
            return ""; // Cycle in character precedence
        }

        return order;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **Registering all characters first:** Ensures characters with `indegree == 0` that have no outgoing edges still appear in `indegree` and get added to `q` and `order`.
* **Deduplicating edges with `unordered_set<char>`:** If the same precedence `w1[j] -> w2[j]` is inferred from multiple adjacent word pairs, we only increment `indegree[w2[j]]` **once**.
* **Prefix check (`!foundDiff && w1.size() > w2.size()`):** Catches cases where `w1` is strictly longer than `w2` and shares `w2` as a prefix.
* **Cycle check (`order.size() != indegree.size()`):** If `a -> b` and `b -> a` both appear, neither reaches `indegree == 0`, so `order` is incomplete and we return `""`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Adjacent sorted words yield first-character-mismatch precedence edges `c1 -> c2`; sorting those characters topologically reconstructs a valid alien alphabet unless a prefix violation or cycle occurs.

### Complexity Analysis
* **Time Complexity:** $O(C + E)$ where $C$ is the total number of characters across all words and $E \le 26^2$ is the number of character edges (at most 26 vertices and 325 edges in lowercase English).
* **Space Complexity:** $O(V + E)$ for adjacency sets, in-degrees, and the queue.

---

## 7. Common Mistakes to Avoid
* **Forgetting `["abc", "ab"]` prefix invalidation:** Without checking `!foundDiff && w1.size() > w2.size()`, it might return a non-empty string when the input is invalid.
* **Incrementing `indegree` for duplicate edges:** Causes `indegree` to never reach `0` even when no cycle exists.
* **Comparing non-adjacent words (`words[0]` vs `words[2]`) instead of adjacent pairs:** Adjacent pairs already induce transitive order.

---

## 8. Follow-Up Questions
1. **How can you tell if the alien alphabet order is *uniquely* determined?** Check that at every step of Kahn's BFS, `q.size() <= 1`.
