---
title: "Similar String Groups – LeetCode 839 (Hard)"
order: 2442
difficulty: Hard
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap, dsu]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
---

# Similar String Groups – LeetCode 839 (Hard)

* **LeetCode Link:** [LeetCode 839 – Similar String Groups](https://leetcode.com/problems/similar-string-groups/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Disjoint Set Union (Equivalence Groups on Strings) — **Hard**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Similarity Edges and Connected Components

Two anagrams of equal length are similar when they are identical or differ at exactly two indices. Treat each string as a vertex and connect directly similar pairs. The desired groups are the **connected components** of this graph.

Direct similarity is not itself transitive: two strings can belong to the same group through a chain of similar pairs even when they are not directly similar.

## 2. Problem Explanation

Given strings that are anagrams of one another, return how many groups are connected by a sequence of zero- or two-position swaps.

## 3. Example & Walkthrough

```text
strs = ["tars", "rats", "arts", "star"]
```

`"tars"` is similar to `"rats"` (two differing positions), and `"rats"` is similar to `"arts"` (two differing positions). Thus those three strings form one connected group. `"star"` differs from each of them at four positions, so it is a second group. The answer is `2`.

## 4. C++ Code Solution

```cpp
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Solution {
    int find(int x, vector<int>& parent) {
        if (parent[x] != x) parent[x] = find(parent[x], parent);
        return parent[x];
    }

    bool unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        int rootA = find(a, parent);
        int rootB = find(b, parent);
        if (rootA == rootB) return false;
        if (rank[rootA] < rank[rootB]) swap(rootA, rootB);
        parent[rootB] = rootA;
        if (rank[rootA] == rank[rootB]) ++rank[rootA];
        return true;
    }

    bool similar(const string& a, const string& b) {
        int differences = 0;
        for (size_t i = 0; i < a.size(); ++i) {
            if (a[i] != b[i] && ++differences > 2) return false;
        }
        return differences == 0 || differences == 2;
    }

public:
    int numSimilarGroups(vector<string>& strs) {
        int n = static_cast<int>(strs.size());
        vector<int> parent(n), rank(n, 0);
        for (int i = 0; i < n; ++i) parent[i] = i;

        int groups = n;
        for (int i = 0; i < n; ++i) {
            for (int j = i + 1; j < n; ++j) {
                if (similar(strs[i], strs[j]) && unite(i, j, parent, rank)) {
                    --groups;
                }
            }
        }
        return groups;
    }
};
```

## 5. Code Explanation

`similar` stops as soon as a third mismatch appears. A valid swap creates exactly two differing positions; identical strings have zero. `unite` returns true only when it joins two previously separate components, so each successful union reduces the group count by one.

## 6. Key Intuition & Complexity

Pairwise comparison builds the edges implicitly; DSU maintains the connected components without materializing an adjacency list.

* **Time:** `O(N² · L + N² · α(N))`, for `N` strings of length `L`.
* **Space:** `O(N)` for DSU.

## 7. Common Mistake

Do not treat direct similarity as a transitive predicate. Group membership is transitive because it is connectivity through one or more edges.

## 8. Follow-Up

If duplicate strings are common, deduplicating them first can reduce pairwise comparisons without changing the number of groups.
