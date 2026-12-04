---
title: "Lexicographically Smallest Equivalent String – LeetCode 1061 (Medium)"
order: 2443
difficulty: Medium
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap, dsu]
companies: [Google, Amazon, Meta, Microsoft]
---

# Lexicographically Smallest Equivalent String – LeetCode 1061 (Medium)

* **LeetCode Link:** [LeetCode 1061](https://leetcode.com/problems/lexicographically-smallest-equivalent-string/)
* **Priority:** **P2 – Important**
* **Topic & Difficulty:** DSU with a Minimum Representative — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft

---

## 1. Topic Explanation

Each aligned character pair in `s1` and `s2` is equivalent. Equivalence is transitive, so the 26 lowercase letters form DSU components. Store the smallest letter as each component's representative; then `find(ch)` directly gives the smallest replacement for `ch`.

## 2. Problem Explanation

Given equal-length strings `s1` and `s2`, and a `baseStr`, replace every character in `baseStr` with the lexicographically smallest character equivalent to it.

## 3. Example & Walkthrough

```text
s1 = "parker", s2 = "morris", baseStr = "parser"
```

The aligned pairs are `(p,m)`, `(a,o)`, `(r,r)`, `(k,r)`, `(e,i)`, and `(r,s)`. The components therefore have minima `m` for `{m,p}`, `a` for `{a,o}`, `k` for `{k,r,s}`, and `e` for `{e,i}`. Mapping `"parser"` gives **`"makkek"`**.

## 4. C++ Code Solution

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
    int find(int x, vector<int>& parent) {
        if (parent[x] != x) parent[x] = find(parent[x], parent);
        return parent[x];
    }

    void uniteSmallest(int a, int b, vector<int>& parent) {
        int rootA = find(a, parent);
        int rootB = find(b, parent);
        if (rootA == rootB) return;
        if (rootA < rootB) parent[rootB] = rootA;
        else parent[rootA] = rootB;
    }

public:
    string smallestEquivalentString(string s1, string s2, string baseStr) {
        vector<int> parent(26);
        for (int i = 0; i < 26; ++i) parent[i] = i;

        for (size_t i = 0; i < s1.size(); ++i) {
            uniteSmallest(s1[i] - 'a', s2[i] - 'a', parent);
        }

        string answer;
        answer.reserve(baseStr.size());
        for (char ch : baseStr) {
            answer.push_back(static_cast<char>('a' + find(ch - 'a', parent)));
        }
        return answer;
    }
};
```

## 5. Code Explanation

When two components merge, linking the larger root below the smaller root keeps the smallest letter at the root. Path compression makes later lookups efficient. The input example's aligned pairs matter: `k` is paired with `r`, and `e` with `i`.

## 6. Key Intuition & Complexity

Every position can be minimized independently because replacements do not constrain one another.

* **Time:** `O(|s1| + |baseStr|)` for the fixed 26-letter alphabet.
* **Space:** `O(1)` auxiliary space.

## 7. Common Mistake

Union-by-rank alone may leave a larger letter as a root. Either use the smaller root during each merge, as above, or track each component's minimum separately.

## 8. Follow-Up

To produce the lexicographically largest equivalent string, keep the larger character as the representative instead.
