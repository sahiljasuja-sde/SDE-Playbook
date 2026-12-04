---
title: "Satisfiability of Equality Equations – LeetCode 990 (Medium)"
order: 2441
difficulty: Medium
subsection: "Disjoint Set Union (Union-Find)"
tags: [dsa, cpp, graphs, graph-roadmap]
companies: [Google, Amazon, Meta, Microsoft, Bloomberg]
leetcode: https://leetcode.com/problems/satisfiability-of-equality-equations/
---
# Satisfiability of Equality Equations – LeetCode 990 (Medium)

* **LeetCode Link:** [LeetCode 990 – Satisfiability of Equality Equations](https://leetcode.com/problems/satisfiability-of-equality-equations/)
* **Priority:** **P2 – Important** *(Common variation & deeper understanding)*
* **Topic & Difficulty:** Disjoint Set Union (Two-Pass Equality Merge + Inequality Check) — **Medium**
* **Companies:** Google, Amazon, Meta, Microsoft, Bloomberg

---

## 1. Topic Explanation: Two-Pass DSU for `==` and `!=` Constraints
Each equation string has length `4` in one of two forms:
* `x==y` (`eq[1] == '='`): variables `x` and `y` **must have equal values** (belong to the same equivalence class).
* `x!=y` (`eq[1] == '!'`): variables `x` and `y` **must have different values** (must **not** belong to the same equivalence class).

Because `==` is transitive (`a == b` and `b == c` $\implies$ `a == c`), we use a **two-pass DSU** over the 26 lowercase letters (`0 .. 25`):
1. **Pass 1 (`==` equations only):** Union `x - 'a'` and `y - 'a'` for every equation with `eq[1] == '='`.
2. **Pass 2 (`!=` equations only):** For every equation with `eq[1] == '!'`, check if `find(x - 'a') == find(y - 'a')`. If they are already in the **same** component, `x` and `y` are forced to be equal while simultaneously required to be unequal $\rightarrow$ **contradiction**, return `false`!

If all `!=` equations pass without conflict, return `true` (we can always assign distinct integers to distinct DSU components).

---

## 2. Problem Explanation
You are given an array of strings `equations` that represent relationships between variables, where each string `equations[i]` has length `4` and takes one of two different forms: `"xi==yi"` or `"xi!=yi"`. Here, `xi` and `yi` are lowercase letters (not necessarily distinct) that represent one-letter variable names.

Return `true` **if it is possible to assign integers to variable names so as to satisfy all the given equations**, or `false` otherwise.

---

## 3. Examples & Step-by-Step Walkthrough

### Example 1 (Contradiction)
```text
equations = ["a==b","b!=a"]
```
* Pass 1: `"a==b"` unites `'a'` and `'b'`.
* Pass 2: `"b!=a"` checks `find('b') == find('a')` $\rightarrow$ `true` (contradiction!) $\rightarrow$ return **`false`**.

### Example 2 (Satisfiable)
```text
equations = ["b==a","a==b","a!=c","c==d","d!=b"]
```
* Pass 1 unions `'a'` and `'b'`, and unions `'c'` and `'d'`.
* Pass 2 checks `'a' != 'c'` (`find('a') != find('c')`, ok) and `'d' != 'b'` (`find('d') != find('b')`, ok) $\rightarrow$ return **`true`**.

---

## 4. C++ Code Solution

```cpp
#include <vector>
#include <string>
#include <utility>
using namespace std;

class Solution {
public:
    int find(int x, vector<int>& parent) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x], parent);
    }

    void unite(int a, int b, vector<int>& parent, vector<int>& rank) {
        int ra = find(a, parent);
        int rb = find(b, parent);
        if (ra == rb) return;
        if (rank[ra] < rank[rb]) swap(ra, rb);
        parent[rb] = ra;
        if (rank[ra] == rank[rb]) ++rank[ra];
    }

    bool equationsPossible(vector<string>& equations) {
        vector<int> parent(26);
        vector<int> rank(26, 0);
        for (int i = 0; i < 26; ++i) {
            parent[i] = i;
        }

        // Pass 1: Process all equality constraints ("x==y")
        for (const string& eq : equations) {
            if (eq[1] == '=') {
                int x = eq[0] - 'a';
                int y = eq[3] - 'a';
                unite(x, y, parent, rank);
            }
        }

        // Pass 2: Verify no inequality constraint ("x!=y") joins two equal variables
        for (const string& eq : equations) {
            if (eq[1] == '!') {
                int x = eq[0] - 'a';
                int y = eq[3] - 'a';
                if (find(x, parent) == find(y, parent)) {
                    return false;
                }
            }
        }

        return true;
    }
};
```

---

## 5. Code Explanation (Line-by-Line / Block-by-Block)
* **`eq[0]` and `eq[3]`:** In a 4-character string like `"a==b"`, index `0` is the first variable, indices `1..2` are `'=='` or `'!='`, and index `3` is the second variable.
* **Why two passes are required:** An inequality `"a!=c"` might appear *before* a chain of equalities `"a==b"`, `"b==c"` that later forces `a == c`. Processing all `==` constraints first builds all equivalence classes before checking `!=`.

---

## 6. Key Intuition & Complexity

### Key Intuition
* Equality builds equivalence classes (connected components via DSU), and inequality simply asserts that two variables do **not** lie in the same equivalence class.

### Complexity Analysis
* **Time Complexity:** $O(N \cdot \alpha(26)) \approx O(N)$ where $N = \text{equations.size()}$ (the alphabet size is fixed at 26).
* **Space Complexity:** $O(1)$ auxiliary space (`parent` and `rank` have fixed size `26`).

---

## 7. Common Mistakes to Avoid
* **Checking `!=` in a single pass as equations are read:** Misses contradictions formed by later `==` equations.
* **Using `eq[2]` instead of `eq[3]` for the second variable:** `"a==b"` has `'b'` at index `3`.

---

## 8. Follow-Up Questions
1. **What if we also have `<` and `<=` ordering constraints between variables?** Then equality components must be contracted into a directed graph and checked for cycles via topological sort rather than DSU alone.
