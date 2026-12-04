---
title: "Q13: Design a Search Autocomplete Service (Typeahead)"
order: 1313
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q13]
---

# Q13: Design a Search Autocomplete Service (Typeahead) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A search autocomplete (typeahead) service suggests top `K` (e.g., `5–10`) search query completions in real time as a user types each character (`"sy"` $\rightarrow$ `"system design"`, `"synapse"`, ...), typically targeting **`< 50–100 ms` end-to-end latency** (including network) so suggestions feel instantaneous.

In Tier-1 interviews, Q13 tests **prefix tree / Trie data structures with precomputed top-K suggestions per node**, **asynchronous query frequency aggregation & periodic Trie rebuilds**, **sharding prefix space across memory-backed nodes**, and **client/edge caching & personalization/freshness trade-offs**.

---

## 2. Clarifying Questions to Ask First
Before designing Trie nodes and aggregation pipelines, clarify query and freshness behavior:
1. **Latency & Suggestion Count:** How many suggestions (`K`, e.g., `5–10`) are returned per keystroke, and what is the server/p99 latency budget (`~20–50 ms` server-side)?
2. **Freshness vs. Throughput:** How fast must breaking/trending queries (e.g., a live sports event or news spike) appear in autocomplete—hourly/daily batch rebuilds or near-real-time trending overlays?
3. **Personalization & Locale:** Are suggestions global popular queries, or personalized by user history, language/locale, and region?
4. **Safety & Policy:** How do we filter profanity, PII, harmful queries, or spam/bot query manipulation?
5. **Scale:** What is daily search/keystroke volume and how large is the active query vocabulary?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a search platform handles `100M` searches/day, and an average query triggers `~5` autocomplete requests (as users type `~5` prefixes):
- **Autocomplete QPS:** `100M * 5 / 86,400 s` $\approx 5,787\text{ avg QPS}$ (`~20,000–30,000` peak QPS; if `1B` searches/day at `5` keystrokes, `~57,870` avg QPS and `~150k+` peak QPS).
- **Trie Memory Sizing:** Suppose there are `50M` distinct candidate query strings averaging `20` bytes (`1 GB` raw strings). A naive pointer-heavy Trie with millions of nodes can expand to `10–30+ GB` per full copy—making **prefix-range sharding (e.g., by first 1–2 chars or hash/range)**, **compressed/radix tries or compact arrays**, and **storing precomputed top-`K` lists at nodes** essential so lookups are `O(prefix_length)` without traversing a massive subtree on every keystroke.

---

## 4. API Design & Data Model

### REST / gRPC API
- **Autocomplete Suggestions:** `GET /api/v1/autocomplete?q={prefix}&limit=10&locale=en-US`
  - Response (`200 OK`):
    ```json
    {
      "prefix": "dist",
      "suggestions": ["distributed systems", "distributed lock", "distributed cache"]
    }
    ```

### Core Data & Pipeline Models
- **Raw Query Log / Stream:** `(query_text, normalized_query, user_id, locale, timestamp)`.
- **Aggregated Query Frequency:** `(normalized_query, locale, count, window_ts)` computed via batch (MapReduce/Spark) or stream aggregation (Flink).
- **Trie Node (In-Memory Serving Structure):**
  - `char_children` / edge map to next character nodes
  - `top_k_suggestions`: precomputed list of `(query, score)` for fast `O(L)` read without subtree walk!

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Write / Aggregation Path (Offline / Streaming):
  [Search Queries] -> [Kafka / Query Log] -> [Aggregator (Flink/Spark)] -> [Trie Builder]
                                                                               |
                                                               (Atomic snapshot swap)
                                                                               v
Read Path (Low-Latency Serving):                             [Sharded Trie Serving Nodes]
  [Client (Debounced + Cached)] -> [CDN / Edge / API GW] -> [Prefix Trie Shards + Redis]
```

### Real-World Examples & Industry Patterns
- **Precomputed Top-K at Trie Nodes:** Walking an entire subtree under `"a"` to rank millions of completions per keystroke is too slow; storing the precomputed top `K` completions directly on each prefix node makes lookup `O(L)` where `L` is prefix length (`3–15` chars).
- **Double-Buffered / Atomic Trie Snapshot Swap:** Building a new Trie from fresh frequency counts runs in the background; once built and validated, serving nodes atomically swap pointers to the new Trie snapshot with zero downtime.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Optimize for Keystroke Latency First:** *"Because users type character-by-character expecting near-instant results, I'll use a prefix Trie where each node caches its precomputed top-K completions—giving `O(prefix_length)` lookup time without scanning subtrees."*
2. **Decouple Heavy Aggregation from Serving:** *"Query counts are aggregated asynchronously via stream/batch pipelines, and a background builder constructs a new Trie snapshot and swaps it atomically onto sharded serving nodes."*
3. **Cut Request Volume & Handle Spikes:** *"I'll debounce/cache prefixes on the client and edge/Redis, shard the Trie across prefix ranges, and layer a fast trending/breaking-query boost so sudden news spikes surface quickly."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Why store top-K suggestions on each Trie node instead of traversing the subtree on every query?
If prefix `"s"` has `2,000,000` descendant queries, traversing all descendants and sorting on every keystroke is `O(subtree_size)` and too slow at high QPS. Precomputing and storing the top `K` `(query, weight)` pairs at each node turns autocomplete lookup into **`O(L)`** (just walking `L` characters down the Trie), trading extra Trie memory for predictable ultra-low read latency.

### Follow-Up 2: How do you update the Trie without locking or hurting live traffic, and how do you handle breaking trends?
- **Atomic Snapshot Swap:** Build the updated Trie off-path (e.g., hourly/daily), serialize/publish the snapshot, and atomically switch the active Trie pointer on serving nodes so reads never block on tree construction.
- **Trending Overlay:** Because periodic batch rebuilds have lag, merge a small real-time **trending/breaking queries** list (from a streaming window) at serving time or boost recent velocity scores so sudden events appear quickly.

### Follow-Up 3: How do you shard a Trie and prevent hot shards (like queries starting with `'s'` or `'a'`)?
Shard by **prefix range / key hash** across multiple Trie server groups (with replicas for HA). If common starting letters create uneven load, split dense prefixes into finer sub-prefixes (e.g., `"sa"`, `"sc"`, `"sh"`, `"st"`) or place a **Redis prefix cache** in front of the Trie shards.

<!-- HLD_CODE_TAB -->

# Q13: C++17 LLD Implementation & Interview Follow-Ups — Search Autocomplete Service

## 1. LLD Design Overview
This C++17 implementation models a core **Prefix Trie Autocomplete Engine with Precomputed Top-K Nodes, Atomic Snapshot Swap & Trending Boost** with:
- **Query Frequency Aggregation & Atomic Trie Rebuild** (`rebuildTrieSnapshot`) that precomputes `topK` `(query, score)` suggestions at every prefix node.
- **Safe/Profanity Filtering & Real-Time Trending Boost** applied during ranking so breaking queries surface and blocked terms never appear.
- **Thread-Safe Atomic Pointer Swap (`std::shared_ptr<const TrieSnapshot>`)** so readers never block while a new Trie is built.

---

## 2. Complete C++17 Code (`autocomplete_trie_lld.cpp`)

```cpp
#include <algorithm>
#include <cctype>
#include <cstdint>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct Suggestion {
    string query;
    double score;
};

struct TrieNode {
    unordered_map<char, unique_ptr<TrieNode>> children;
    vector<Suggestion> topK; // Precomputed top-K suggestions passing through this prefix
};

struct TrieSnapshot {
    unique_ptr<TrieNode> root = make_unique<TrieNode>();
};

class AutocompleteEngine {
private:
    mutable mutex writeMtx;
    unordered_map<string, uint64_t> queryCounts;
    unordered_map<string, double> trendingBoost; // query -> extra score boost
    unordered_set<string> blockedQueries;
    size_t kSuggestions;

    // Protected via atomic-style shared_ptr swap under writeMtx (or atomic shared_ptr in C++20)
    shared_ptr<const TrieSnapshot> activeSnapshot;

    static string normalize(const string& s) {
        string out;
        out.reserve(s.size());
        for (unsigned char c : s) {
            if (!isspace(c)) {
                out.push_back(static_cast<char>(tolower(c)));
            } else if (!out.empty() && out.back() != ' ') {
                out.push_back(' ');
            }
        }
        while (!out.empty() && out.back() == ' ') out.pop_back();
        return out;
    }

    static void insertIntoTopK(vector<Suggestion>& vec, const Suggestion& item, size_t k) {
        for (auto& existing : vec) {
            if (existing.query == item.query) {
                if (item.score > existing.score) existing.score = item.score;
                sort(vec.begin(), vec.end(), [](const Suggestion& a, const Suggestion& b) {
                    return a.score > b.score;
                });
                if (vec.size() > k) vec.resize(k);
                return;
            }
        }
        vec.push_back(item);
        sort(vec.begin(), vec.end(), [](const Suggestion& a, const Suggestion& b) {
            return a.score > b.score;
        });
        if (vec.size() > k) vec.resize(k);
    }

public:
    explicit AutocompleteEngine(size_t topK = 5)
        : kSuggestions(max<size_t>(1, topK)),
          activeSnapshot(make_shared<const TrieSnapshot>()) {}

    void recordQuery(const string& rawQuery, uint64_t weight = 1) {
        lock_guard<mutex> lk(writeMtx);
        string q = normalize(rawQuery);
        if (q.empty() || blockedQueries.count(q)) return;
        queryCounts[q] += weight;
    }

    void setTrendingBoost(const string& rawQuery, double boostScore) {
        lock_guard<mutex> lk(writeMtx);
        string q = normalize(rawQuery);
        if (!q.empty()) trendingBoost[q] = boostScore;
    }

    void blockQuery(const string& rawQuery) {
        lock_guard<mutex> lk(writeMtx);
        string q = normalize(rawQuery);
        blockedQueries.insert(q);
        queryCounts.erase(q);
    }

    // Builds a fresh Trie off-path and atomically swaps activeSnapshot
    void rebuildTrieSnapshot() {
        lock_guard<mutex> lk(writeMtx);
        auto nextSnap = make_shared<TrieSnapshot>();

        for (const auto& [q, cnt] : queryCounts) {
            if (blockedQueries.count(q)) continue;
            double score = static_cast<double>(cnt) +
                           (trendingBoost.count(q) ? trendingBoost[q] : 0.0);

            TrieNode* curr = nextSnap->root.get();
            insertIntoTopK(curr->topK, Suggestion{q, score}, kSuggestions);

            for (char ch : q) {
                auto& nxt = curr->children[ch];
                if (!nxt) nxt = make_unique<TrieNode>();
                curr = nxt.get();
                insertIntoTopK(curr->topK, Suggestion{q, score}, kSuggestions);
            }
        }

        activeSnapshot = move(nextSnap);
    }

    // O(L) prefix lookup where L = prefix.size()
    vector<Suggestion> suggest(const string& rawPrefix) const {
        shared_ptr<const TrieSnapshot> snap;
        {
            lock_guard<mutex> lk(writeMtx);
            snap = activeSnapshot;
        }

        string p = normalize(rawPrefix);
        const TrieNode* curr = snap->root.get();
        for (char ch : p) {
            auto it = curr->children.find(ch);
            if (it == curr->children.end() || !it->second) {
                return {};
            }
            curr = it->second.get();
        }
        return curr->topK;
    }
};

int main() {
    AutocompleteEngine ac(/*topK=*/3);

    ac.recordQuery("distributed systems", 950);
    ac.recordQuery("distributed lock", 620);
    ac.recordQuery("distributed cache", 810);
    ac.recordQuery("distributed sql", 400);
    ac.recordQuery("distributed tracing", 300);
    ac.recordQuery("distributed spam query", 9999);
    ac.blockQuery("distributed spam query");

    // Simulate a breaking/trending query
    ac.recordQuery("distributed consensus raft", 50);
    ac.setTrendingBoost("distributed consensus raft", 1200.0);

    ac.rebuildTrieSnapshot();

    auto res = ac.suggest("dist");
    cout << "Suggestions for 'dist':\n";
    for (const auto& s : res) {
        cout << "  - " << s.query << " (score=" << s.score << ")\n";
    }
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread autocomplete_trie_lld.cpp -o autocomplete_trie_lld
./autocomplete_trie_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Precomputed `topK` on Every Trie Node:** During `rebuildTrieSnapshot()`, each prefix character node updates its bounded `topK` list (`size <= kSuggestions`), making `suggest()` a straight `O(L)` character walk.
- **Snapshot Pointer Swap (`activeSnapshot`):** A fresh `TrieSnapshot` is constructed completely before replacing `activeSnapshot`, keeping readers consistent without blocking on tree construction.

### Implementation-Focused Follow-Ups
1. **In `suggest()`, why copy `shared_ptr<const TrieSnapshot> snap` under a lock before walking `snap->root`?**
   - Holding a local `shared_ptr` keeps that snapshot alive even if a background `rebuildTrieSnapshot()` swaps `activeSnapshot` mid-traversal, preventing dangling pointers.
2. **Why is inserting into a bounded `topK` list (`size <= K`) during `rebuildTrieSnapshot()` better than storing all matching queries at each node?**
   - Storing all completions at every prefix node would blow up memory (`O(N * avg_len)` across nodes), whereas keeping only `K` (e.g., `5–10`) keeps each node tiny and lookups `O(L)`.
3. **How would you support typo tolerance / fuzzy prefix matching alongside exact prefix Trie lookup?**
   - Pair exact prefix Trie lookup with a lightweight spell-correction / edit-distance candidate fallback or n-gram/BK-tree lookup when exact prefix results are sparse.
