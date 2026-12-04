---
title: "Q34: Design a Distributed Search Engine"
order: 1334
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q34]
---

# Q34: Design a Distributed Search Engine — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed search engine indexes large document/item collections and serves low-latency relevance-ranked queries (`TF-IDF` / `BM25` / hybrid ranking) across millions or billions of documents—using **inverted indexes, term dictionaries, compressed posting lists, shard-level scatter-gather execution, and near-real-time / batch segment indexing**.

In Tier-1 interviews (Google, Elastic), Q34 tests **inverted index structures & posting list compression (delta encoding + varint/Roaring/frame-of-reference)**, **document-partitioned vs. term-partitioned sharding & scatter-gather query execution**, **relevance scoring (`BM25`) & top-`K` heap merging across shards**, and **immutable segments + background segment merging for fresh updates**.

---

## 2. Clarifying Questions to Ask First
Before designing index shards and query execution, clarify search workload and freshness needs:
1. **Corpus Scale & Freshness:** How many documents exist, what is document update/ingestion QPS, and is near-real-time searchability (`seconds`) or batch indexing (`minutes/hours`) needed?
2. **Query Traffic & Latency SLA:** What is target query QPS and p99 latency (`< 50–150 ms`), and do queries include boolean filters (`AND`/`OR`/`NOT`), phrase/prefix match, or faceted aggregations?
3. **Sharding Strategy:** Should shards partition **by document ID** (scatter-gather across all shards) or **by term/keyword** (single-shard lookup for single-term queries, multi-shard for multi-term queries)?
4. **Ranking & Hybrid Search:** Pure lexical relevance (`BM25`) or combined with vector/semantic retrieval?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `1 billion` (`10^9`) documents averaging `~2 KB` of indexed text tokens (`~500` unique/non-stop terms per doc), `10,000` avg query QPS (`~30,000` peak QPS):
- **Raw & Inverted Index Size:** `1B * 2 KB` $= 2\text{ TB}$ raw text; with tokenization, inverted posting lists (doc IDs + term frequencies + positions), stored fields, and replicas (`2x` per shard), total index storage across shards often spans tens of terabytes—requiring horizontal sharding across dozens of index nodes.
- **Document-Sharded Scatter-Gather:** With `20` document-partitioned shards, a query hits all `20` shards in parallel (`~15–30 ms` shard local evaluation + top-`K` merge at the coordinator), whereas a **term-partitioned** index for a `3`-term query (`"distributed" AND "search" AND "raft"`) must fetch large posting lists from `3` different shards over the network and intersect them—often causing hot-term skew on common words.

---

## 4. API Design & Data Model

### Index & Search APIs
- **Index / Upsert Document:** `PUT /v1/indices/{index}/docs/{doc_id}` (`{"title": "...", "body": "...", "category": "systems", "updated_at": ...}`) $\rightarrow$ `200 OK` / `202 Accepted`.
- **Search Query:** `POST /v1/indices/{index}/search` (`{"query": "raft consensus lease", "filters": {"category": "systems"}, "top_k": 10}`) $\rightarrow$ `200 OK` (`{"total_hits": 420, "results": [{"doc_id": "d_91", "score": 14.8}, ...]}`).

### Core Index & Data Models
- **Term Dictionary (`term -> term_meta`):** Maps normalized terms to posting list location, `document_frequency` (`df`), and skip pointers.
- **Posting List:** Sorted list of matching `doc_id`s (optionally with `term_freq` and positional offsets for phrase queries), compressed via **gap/delta encoding** (`d_i - d_{i-1}`) and variable-byte / bit-packed encoding.
- **Immutable Segments + Tombstone Bitset:** New writes append to an in-memory buffer and flush as **immutable read-only segments**; updates/deletes mark old `doc_id`s in a deletion bitset and write a new document version, while background merges compact segments and purge deleted docs.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Document Updates] ---> [Ingestion / Indexing Pipeline] -> [Shard Writers (MemBuffer -> Immutable Segments)]

[Search Client] ---> [Coordinator Node]
                        |-- (1) Fan out query in parallel to all Document Shards (Scatter)
                        |-- (2) Each shard scores matching docs (BM25) -> returns local Top-K
                        +-- (3) Coordinator merges shard Top-K heaps -> final Top-K response (Gather)
```

### Real-World Examples & Industry Patterns
- **Document-Partitioned Shards + Scatter-Gather (Elasticsearch / Lucene style):** Each shard holds a full inverted index for a subset of documents. Every shard evaluates the full query locally and returns only its top `K` (`doc_id`, `score`), keeping cross-node payload tiny and avoiding multi-shard posting-list network joins on multi-term queries.
- **Immutable Segments + Segment Merging:** Immutable segments are OS-cache-friendly and lock-free for readers; background segment merges reclaim space from overwritten/deleted documents and tighten index structures.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Shard by Document ID for Multi-Term Queries:** *"I'll partition documents across shards (`doc_id` hash) and use scatter-gather over single-shard lookups so multi-term queries score locally without shipping huge posting lists across nodes."*
2. **Compress Posting Lists & Use Immutable Segments:** *"I'll store sorted `doc_id` posting lists using delta encoding + compact integer packing, flush immutable segments for fast reads, and merge segments in the background."*
3. **Rank with BM25 & Bound Tail Latency:** *"Shards compute BM25 scores and return their local top-`K` to the coordinator to merge, using shard timeouts, result caching, and replica routing to protect p99 latency."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Document-partitioned sharding vs. term-partitioned sharding—which do you pick and why?
**Document-partitioned sharding** is usually preferred for general search: a multi-term query evaluates all terms against each shard's local index in parallel and only sends top-`K` results back. **Term-partitioned sharding** only touches shards for query terms, which sounds nice for single-term queries, but multi-term queries must transfer large posting lists across shards to intersect them, and popular terms create severe hot-shard skew.

### Follow-Up 2: How do delta encoding and variable-byte / frame compression shrink posting lists?
Posting lists store sorted `doc_id`s (e.g., `[100, 105, 112, 300]`). Storing **gaps/deltas** between consecutive IDs (`[100, 5, 7, 188]`) turns large 32/64-bit numbers into small numbers that fit in `1–2` bytes with variable-length or bit-packed encoding rather than fixed 4/8 bytes per posting.

### Follow-Up 3: How do you handle document updates and deletes in an inverted index built from immutable segments?
Because segments are immutable, updating a document marks the old `doc_id` as deleted in a **deleted-docs bitset** (filtered out during scoring) and indexes the new version in the current/new segment; a background **segment merger** combines smaller segments and drops deleted documents physically.

<!-- HLD_CODE_TAB -->

# Q34: C++17 LLD Implementation & Interview Follow-Ups — Distributed Search Engine

## 1. LLD Design Overview
This C++17 implementation models a core **Document-Sharded Inverted Index, TF-IDF / BM25-Style Scoring, Deletion Tombstones & Scatter-Gather Top-K Coordinator** with:
- **Index Shard (`IndexShard`)** maintaining a tokenized inverted index (`term -> sorted docIds + term frequencies`), document lengths, and a `deletedDocs` tombstone set.
- **Scatter-Gather Coordinator (`DistributedSearchEngine`)** fanning out queries across all shards, scoring matching documents locally, and merging per-shard top-`K` results into a global top-`K`.

---

## 2. Complete C++17 Code (`distributed_search_engine_lld.cpp`)

```cpp
#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <queue>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct SearchHit {
    string docId;
    double score;

    bool operator>(const SearchHit& other) const {
        if (score != other.score) return score > other.score;
        return docId > other.docId;
    }
};

static vector<string> tokenizeLower(const string& text) {
    vector<string> tokens;
    string cur;
    for (unsigned char ch : text) {
        if (isalnum(ch)) {
            cur.push_back(static_cast<char>(tolower(ch)));
        } else if (!cur.empty()) {
            tokens.push_back(cur);
            cur.clear();
        }
    }
    if (!cur.empty()) tokens.push_back(cur);
    return tokens;
}

class IndexShard {
private:
    int shardId;
    // docId -> docLength (number of tokens)
    unordered_map<string, size_t> docLengths;
    unordered_set<string> deletedDocs;
    // term -> (docId -> termFrequency)
    unordered_map<string, unordered_map<string, int>> invertedIndex;

public:
    explicit IndexShard(int id) : shardId(id) {}

    void indexDocument(const string& docId, const string& text) {
        // If re-indexing an existing docId, remove old occurrence first
        if (docLengths.count(docId)) {
            deleteDocument(docId);
        }
        deletedDocs.erase(docId);

        auto tokens = tokenizeLower(text);
        docLengths[docId] = tokens.size();

        unordered_map<string, int> tfMap;
        for (const auto& tok : tokens) {
            tfMap[tok] += 1;
        }
        for (const auto& [tok, tf] : tfMap) {
            invertedIndex[tok][docId] = tf;
        }
    }

    void deleteDocument(const string& docId) {
        if (!docLengths.count(docId)) return;
        deletedDocs.insert(docId);
        for (auto& [_, postings] : invertedIndex) {
            postings.erase(docId);
        }
        docLengths.erase(docId);
    }

    // Scores matching docs locally and returns top-K hits from this shard
    vector<SearchHit> searchLocalTopK(const string& query, size_t k) const {
        auto qTokens = tokenizeLower(query);
        unordered_map<string, double> scores;

        size_t liveDocs = docLengths.size();
        if (liveDocs == 0 || qTokens.empty()) return {};

        for (const auto& tok : qTokens) {
            auto tIt = invertedIndex.find(tok);
            if (tIt == invertedIndex.end()) continue;

            const auto& postings = tIt->second;
            size_t df = postings.size();
            if (df == 0) continue;

            // IDF weight: log(1 + (N - df + 0.5) / (df + 0.5))
            double idf = log(1.0 + (static_cast<double>(liveDocs) - static_cast<double>(df) + 0.5) /
                                       (static_cast<double>(df) + 0.5));

            for (const auto& [docId, tf] : postings) {
                if (deletedDocs.count(docId)) continue;
                size_t len = max<size_t>(1, docLengths.at(docId));
                // TF saturation (k1=1.2, b=0.75, avgLen~10)
                double normLen = static_cast<double>(len) / 10.0;
                double tfNorm = (static_cast<double>(tf) * 2.2) /
                                (static_cast<double>(tf) + 1.2 * (0.25 + 0.75 * normLen));
                scores[docId] += idf * tfNorm;
            }
        }

        // Min-heap of size K to keep top-K in this shard
        priority_queue<SearchHit, vector<SearchHit>, greater<SearchHit>> minHeap;
        for (const auto& [docId, sc] : scores) {
            minHeap.push(SearchHit{docId, sc});
            if (minHeap.size() > k) {
                minHeap.pop();
            }
        }

        vector<SearchHit> out;
        out.reserve(minHeap.size());
        while (!minHeap.empty()) {
            out.push_back(minHeap.top());
            minHeap.pop();
        }
        reverse(out.begin(), out.end());
        return out;
    }
};

class DistributedSearchEngine {
private:
    mutable mutex mtx;
    vector<IndexShard> shards;

    size_t shardForDoc(const string& docId) const {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : docId) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return static_cast<size_t>(h % shards.size());
    }

public:
    explicit DistributedSearchEngine(size_t numShards = 3) {
        for (size_t i = 0; i < max<size_t>(1, numShards); ++i) {
            shards.emplace_back(static_cast<int>(i));
        }
    }

    void indexDoc(const string& docId, const string& text) {
        lock_guard<mutex> lk(mtx);
        shards[shardForDoc(docId)].indexDocument(docId, text);
    }

    void deleteDoc(const string& docId) {
        lock_guard<mutex> lk(mtx);
        shards[shardForDoc(docId)].deleteDocument(docId);
    }

    // Scatter-gather across all shards and merge top-K
    vector<SearchHit> search(const string& query, size_t topK = 5) const {
        lock_guard<mutex> lk(mtx);
        priority_queue<SearchHit, vector<SearchHit>, greater<SearchHit>> globalMinHeap;

        for (const auto& sh : shards) {
            auto shardHits = sh.searchLocalTopK(query, topK);
            for (const auto& hit : shardHits) {
                globalMinHeap.push(hit);
                if (globalMinHeap.size() > topK) {
                    globalMinHeap.pop();
                }
            }
        }

        vector<SearchHit> results;
        results.reserve(globalMinHeap.size());
        while (!globalMinHeap.empty()) {
            results.push_back(globalMinHeap.top());
            globalMinHeap.pop();
        }
        reverse(results.begin(), results.end());
        return results;
    }
};

int main() {
    DistributedSearchEngine engine(/*numShards=*/3);
    engine.indexDoc("doc_1", "Distributed consensus raft leader election and log replication");
    engine.indexDoc("doc_2", "Raft consensus protocol prevents split brain using term and quorum");
    engine.indexDoc("doc_3", "Cooking sourdough bread with high hydration starter");
    engine.indexDoc("doc_4", "Vector search HNSW indexing for approximate nearest neighbor retrieval");

    auto hits1 = engine.search("raft consensus", /*topK=*/2);
    cout << "Top hits for 'raft consensus':\n";
    for (const auto& h : hits1) {
        cout << "  " << h.docId << " score=" << h.score << "\n";
    }

    // Delete doc_2 and search again
    engine.deleteDoc("doc_2");
    auto hits2 = engine.search("raft consensus", /*topK=*/2);
    cout << "After deleting doc_2 -> top hit count=" << hits2.size()
         << " top=" << (hits2.empty() ? "none" : hits2.front().docId) << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_search_engine_lld.cpp -o distributed_search_engine_lld
./distributed_search_engine_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Document Sharding (`shardForDoc`):** Routes documents by `docId` hash across shards so each shard holds a complete inverted index for its subset of documents.
- **Scatter-Gather Top-K (`search`):** Collects top-`K` hits from each shard and merges them in `globalMinHeap` of size `topK` to return the highest-scoring documents globally.

### Implementation-Focused Follow-Ups
1. **Why use a min-heap of size `topK` (`greater<SearchHit>`) when collecting top-`K` results?**
   - Keeping the smallest of the top `K` at the top of a min-heap lets us evict the weakest candidate in `O(log K)` whenever a higher-scoring document arrives, avoiding sorting all matching documents.
2. **In a large multi-shard cluster, why is computing `idf` per shard a small approximation, and how do production search engines address it?**
   - Each shard only sees its local `liveDocs` and `df`; production engines either accept tiny per-shard IDF variance or fetch global term document frequencies (`DFS` phase in two-phase scatter-gather) when exact global scoring matters.
3. **Why re-index by deleting the old `docId` first in `indexDocument`?**
   - Prevents stale terms/frequencies from an earlier version of `docId` from lingering in `invertedIndex` when a document's text changes.
