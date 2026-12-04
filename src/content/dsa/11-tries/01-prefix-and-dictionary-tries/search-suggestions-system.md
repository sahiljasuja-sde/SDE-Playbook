---
title: Search Suggestions System
order: 75
subsection: Prefix and Dictionary Tries
difficulty: Medium
leetcode: https://leetcode.com/problems/search-suggestions-system/
tags: [dsa, cpp, trees, trie, sorting, string]
---

# LeetCode 1268 — Search Suggestions System

**LeetCode:** [Search Suggestions System](https://leetcode.com/problems/search-suggestions-system/)

## Problem Overview

Given an array of strings `products` and a query string `searchWord`, return for each typed prefix `searchWord[0..i]` up to **three lexicographically smallest** product names sharing that prefix.

**Example:**
```text
Input:  products = {"mobile","mouse","moneypot","monitor","mousepad"}, searchWord = "mouse"
Output: {{"mobile","moneypot","monitor"}, {"mobile","moneypot","monitor"}, {"mouse","mousepad"}, {"mouse","mousepad"}, {"mouse","mousepad"}}
```

---

## Optimal Approach: Sorted-Insertion Trie with Cached Top-3 Prefix Lists

### 1. Core Intuition

1. Sort `products` lexicographically **once** upfront (`sort(products.begin(), products.end())`).
2. Insert each product into a Trie; at every node along the path, if `curr->top3.size() < 3`, push `product` into `curr->top3` (since products arrive in sorted order, the first 3 pushed at any prefix node are guaranteed to be the lexicographically smallest 3!).
3. Walk `searchWord` character by character from `root`:
   - While `curr != nullptr`, step `curr = curr->children[ch - 'a']` and append `curr ? curr->top3 : vector<string>{}` to `ans`.
   - Once `curr` becomes `nullptr`, all longer prefixes also have zero matches—append `{}` for every remaining character in $O(1)$ without unnecessary lookups.

### 2. Optimal C++ Solution

```cpp
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

class Solution {
    struct TrieNode {
        array<TrieNode*, 26> children{};
        vector<string> top3;
    };

public:
    vector<vector<string>> suggestedProducts(vector<string>& products,
                                             string searchWord) {
        sort(products.begin(), products.end());

        TrieNode* root = new TrieNode();
        for (const string& product : products) {
            TrieNode* curr = root;
            for (char ch : product) {
                int idx = ch - 'a';
                if (!curr->children[idx]) {
                    curr->children[idx] = new TrieNode();
                }
                curr = curr->children[idx];
                if (curr->top3.size() < 3) {
                    curr->top3.push_back(product);
                }
            }
        }

        vector<vector<string>> res;
        res.reserve(searchWord.size());

        TrieNode* curr = root;
        for (char ch : searchWord) {
            if (curr) {
                curr = curr->children[ch - 'a'];
            }
            if (curr) {
                res.push_back(curr->top3);
            } else {
                res.push_back({});
            }
        }

        return res;
    }
};
```

### 3. Detailed Dry Run

**Input:** `products = {"mobile","mouse","moneypot","monitor","mousepad"}`, `searchWord = "mouse"`

1. Sorted `products`: `{"mobile", "moneypot", "monitor", "mouse", "mousepad"}`.
2. Trie nodes:
   - `'m'` and `'m'->'o'`: `top3 = {"mobile", "moneypot", "monitor"}`.
   - `'m'->'o'->'u'`, `'...s'`, `'...e'`: `top3 = {"mouse", "mousepad"}`.
3. Walking `"mouse"` yields the 5 prefix suggestion lists in 5 pointer steps.

### 4. Why This Works

Pre-caching up to 3 sorted strings per Trie node answers every prefix query in $O(1)$ pointer traversal without running a subtree DFS per keystroke.

### 5. Important Edge Cases

- **Prefix diverges early (`searchWord = "xyz"`):** `curr` becomes `nullptr` on `'x'` and pushes `{}` cleanly for `'x'`, `'y'`, and `'z'`.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(N \log N \cdot L + N \cdot L + |S|)$ | Sorting $N$ strings of average length $L$, inserting into Trie, and answering $|S|$ prefix steps in $O(1)$ each. |
| **Space** | $O(N \cdot L)$ | Each Trie node stores at most 3 references/copies bounded by total corpus characters. |

> **Interview Pattern:** Pre-Sorted Top-$K$ Cached Trie. Sort inputs before Trie insertion so each node captures its best $K$ matches on arrival.
