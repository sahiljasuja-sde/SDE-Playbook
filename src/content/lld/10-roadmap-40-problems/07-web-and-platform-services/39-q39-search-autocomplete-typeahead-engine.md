---
title: "Q39: Search Autocomplete / Typeahead Engine"
order: 2139
difficulty: Hard
tags: [lld, cpp, trie, autocomplete, typeahead, top-k, frequency-ranking]
subsection: "LLD - Web and Platform Services"
---

# Q39: Search Autocomplete / Typeahead Engine

A **Search Autocomplete / Typeahead Engine** indexes query strings and weights (`frequency`) in a **Trie**, supports recording new queries/weights (`recordQuery`), and returns **top-$K$ ranked suggestions** (`topSuggestions(prefix, k)`) by combining prefix traversal with frequency/lexicographical ranking.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a search typeahead / autocomplete engine suggesting top-k completions for a given prefix based on query frequency and recency/ranking rules.

### 2. Basic Requirements
1. Support `recordQuery(const string& query, uint64_t weight = 1)` to insert or increment the weight of a query string.
2. Support `topSuggestions(const string& prefix, size_t k)` returning up to `k` matching strings starting with `prefix`, ordered by highest `weight` first (with deterministic tie-breaking, e.g., lexicographical order).
3. Handle non-existent prefixes gracefully by returning an empty vector.
4. Support frequency decay/reset or prefix-top-K caching as follow-up extensions.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `TrieNode` | Holds `unordered_map<char, unique_ptr<TrieNode>> children`, `bool isEnd`, `uint64_t weight`, and `string fullQuery` |
| `SuggestionItem` | Holds `string query` and `uint64_t weight` for top-$K$ ranking |
| `AutocompleteEngine` | Owns `TrieNode` root, inserts/updates query weights, traverses prefix subtree, and selects top-$K$ items |

### 4. Concepts from Your Roadmap
- **Prefix Trie:** Locates the exact prefix node in **$O(P)$** time (where $P$ is prefix length) rather than scanning all stored queries.
- **Top-$K$ Ranking:** Collects or caches top completions per subtree and ranks by `weight` descending (then `query` ascending for deterministic ties).

### 5. Your First Task (Before Coding)
1. Why is a **Trie** much faster than scanning a flat list of 10 million search queries when the user types `"sys"`?
2. If two queries share a prefix and have weights `50` and `120`, which should appear first in `topSuggestions(prefix, k)`?
3. What should `topSuggestions("zzz", 5)` return when no indexed query starts with `"zzz"`?
4. When `recordQuery("c++ pointers", 10)` is called again with weight `5`, should its weight become `15` (cumulative) or replace `5`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Prefix Trie & Top-K Ranking Design

```text
Root
 └── 's' ── 'y' ── 's' (prefix node "sys")
                     ├── "system design" (w=95)
                     ├── "syscall"       (w=40)
                     └── "sysadmin"      (w=25)
topSuggestions("sys", 2) ──► ["system design", "syscall"]
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct SuggestionItem {
    string query;
    uint64_t weight;
};

class AutocompleteEngine {
private:
    struct TrieNode {
        unordered_map<char, unique_ptr<TrieNode>> children;
        bool isTerminal = false;
        uint64_t weight = 0;
        string fullWord;
    };

    unique_ptr<TrieNode> root;

    void collectSubtree(const TrieNode* node, vector<SuggestionItem>& out) const {
        if (!node) return;
        if (node->isTerminal && node->weight > 0) {
            out.push_back(SuggestionItem{node->fullWord, node->weight});
        }
        for (const auto& [_, child] : node->children) {
            collectSubtree(child.get(), out);
        }
    }

    static bool betterSuggestion(const SuggestionItem& a, const SuggestionItem& b) {
        if (a.weight != b.weight) return a.weight > b.weight; // higher weight first
        return a.query < b.query;                             // lexicographical tie-breaker
    }

public:
    AutocompleteEngine() : root(make_unique<TrieNode>()) {}

    void recordQuery(const string& query, uint64_t deltaWeight = 1) {
        if (query.empty() || deltaWeight == 0) return;
        TrieNode* cur = root.get();
        for (char ch : query) {
            auto it = cur->children.find(ch);
            if (it == cur->children.end()) {
                cur->children[ch] = make_unique<TrieNode>();
            }
            cur = cur->children[ch].get();
        }
        cur->isTerminal = true;
        cur->fullWord = query;
        cur->weight += deltaWeight;
    }

    vector<string> topSuggestions(const string& prefix, size_t k) const {
        if (k == 0) return {};
        const TrieNode* cur = root.get();
        for (char ch : prefix) {
            auto it = cur->children.find(ch);
            if (it == cur->children.end()) {
                return {};
            }
            cur = it->second.get();
        }

        vector<SuggestionItem> candidates;
        collectSubtree(cur, candidates);

        size_t limit = min(k, candidates.size());
        partial_sort(candidates.begin(), candidates.begin() + static_cast<ptrdiff_t>(limit),
                     candidates.end(), betterSuggestion);

        vector<string> result;
        result.reserve(limit);
        for (size_t i = 0; i < limit; ++i) {
            result.push_back(candidates[i].query);
        }
        return result;
    }
};

// ---------- Demo ----------

int main() {
    AutocompleteEngine engine;
    engine.recordQuery("c++ pointers", 50);
    engine.recordQuery("c++ smart pointers", 80);
    engine.recordQuery("c++ move semantics", 65);
    engine.recordQuery("c++ pointers", 40); // total weight = 90 -> now tops "c++ smart pointers"

    auto top2 = engine.topSuggestions("c++ ", 2);
    cout << "Top 2 for 'c++ ':\n";
    for (const auto& s : top2) {
        cout << "  - " << s << "\n";
    }
    return 0;
}
```

**Output:**
```text
Top 2 for 'c++ ':
  - c++ pointers
  - c++ smart pointers
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Prefix Walk + Top-$K$ Selection (`partial_sort`)
Walking `prefix` from `root` lands directly on the prefix's `TrieNode` in $O(|prefix|)$ steps. Collecting terminal nodes in that subtree and calling `std::partial_sort` over the first $K$ elements ranks the top $K$ suggestions without sorting the entire candidate vector completely.

### 2. Complexity Table
Let $P = |prefix|$, $M$ be terminal completions in the prefix subtree, and $K$ be requested suggestions:
- `recordQuery(|q| = L)`: **$O(L)$** time and node allocations.
- `topSuggestions(prefix, K)`: **$O(P + M + M \log K)$** using a min-heap or `partial_sort` (`O(P + M \log M)` in the simple `partial_sort` above).

---

## Part 4: Revision Strategy & Interview Tips
- **Explain Subtree Top-$K$ Optimization:** In production typeahead systems, each `TrieNode` can cache its precomputed top-$K$ list (`cachedTopK`) updated asynchronously or on writes so queries run in $O(P + K \log K)$ instead of scanning all $M$ subtree leaves.
- **Define Tie-Breaking Explicitly:** Always state how ties in frequency are broken (e.g., lexicographical order or recency).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you optimize top-k retrieval when a prefix has millions of matching entries?
**Answer:** Cache the top-$K$ suggestions directly on each `TrieNode` (`cachedTopK`) and refresh only affected ancestor nodes on write/aggregation, or use a bounded min-heap of size $K$ while traversing the subtree.

### Follow-Up 2: How do you handle trending/recent queries vs. historical all-time popularity?
**Answer:** Blend decay/recency weights (e.g., periodically decaying weights `w = w / 2` across time windows or maintaining separate recent vs. historical scores) so newly trending terms surface quickly.

### Follow-Up 3: How do you handle case-insensitive search?
**Answer:** Normalize characters to lowercase (`tolower(static_cast<unsigned char>(ch))`) in both `recordQuery()` and `topSuggestions()`.

### Follow-Up 4: Why store `fullWord` directly on terminal `TrieNode`s?
**Answer:** Storing `fullWord` avoids reconstructing the string along recursion frames when collecting matches from the subtree.

### Follow-Up 5: What if `k == 0` or `prefix` doesn't exist in the Trie?
**Answer:** Return an empty `vector<string>{}` immediately.

### Follow-Up 6: How do you support deleting or suppressing an offensive/stale query?
**Answer:** Set `node->weight = 0` and `node->isTerminal = false` at the query's terminal node so it is omitted from suggestions.

### Follow-Up 7: How do you make `AutocompleteEngine` thread-safe?
**Answer:** Guard `recordQuery()` with `std::unique_lock<std::shared_mutex>` and `topSuggestions()` with `std::shared_lock<std::shared_mutex>`.

### Follow-Up 8: How does a Trie compare to a sorted prefix array / binary search?
**Answer:** A Trie naturally groups all completions under a single prefix pointer in $O(P)$ without prefix-string comparisons on every binary search step.
