---
title: "Q8: Design a News Feed Ranking & Aggregation System"
order: 1308
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q08]
---

# Q8: Design a News Feed Ranking & Aggregation System — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
An algorithmic news feed ranking and aggregation system selects, scores, orders, and paginates the **top ~100 relevant posts** out of thousands of candidate items (from followed creators, groups, topics, and recommendations) within a strict **`< 200 ms` end-to-end latency budget**.

In Tier-1 interviews (Meta, LinkedIn, etc.), Q8 tests **multi-stage retrieval & ranking funnels (candidate generation -> lightweight pre-ranker -> heavy ML ranker)**, **low-latency feature stores (online vs. offline)**, **post-ranking diversity/business rules & pagination cursor consistency**, and **precomputation vs. on-demand inference trade-offs**.

---

## 2. Clarifying Questions to Ask First
Before designing the funnel, clarify product and latency constraints:
1. **Latency & Freshness:** What is the end-to-end feed load SLA (e.g., `p99 < 200 ms`), and how quickly must fresh interactions (likes, hides, new posts) affect subsequent feed loads?
2. **Diversity & Policy Constraints:** Are there hard blending rules—such as max ads per page, author spacing (no 5 posts in a row from one author), or safety/demotion filters?
3. **Pagination & Deduplication:** When a user scrolls down through pages (`limit = 20`), how do we prevent duplicate or shuffled posts when ranking snapshots update?
4. **Candidate Pool Size:** Roughly how many candidate items are retrieved per request (e.g., `1,000–10,000`), and what ML signals exist (`engagement probability`, `dwell time`, `affinity`, `freshness`)?
5. **Fallback / Degradation:** If the heavy ML ranking or feature service times out or degrades, what is our graceful fallback (e.g., lightweight heuristic or reverse-chronological/affinity fallback)?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `200M` DAU each load the feed `4` times/day (`800M` feed requests/day):
- **Average & Peak Feed QPS:** `800,000,000 / 86,400 s` $\approx 9,259\text{ QPS}$ average (`~30,000–50,000` peak QPS).
- **Latency Budget Breakdown (`200 ms` total):**
  - Network + API Gateway/Auth: `~15 ms`
  - Candidate Retrieval (social graph + topic/ANN index): `~35 ms`
  - Feature Lookup (online feature store): `~25 ms`
  - Lightweight Ranker (`10,000 -> 500` items): `~20 ms`
  - Heavy ML Ranker (`500 -> top 100` items) + Blending/Pagination: `~75 ms`
  - Serialization + headroom: `~30 ms` (total `~200 ms`).
- **Feature Lookup Fan-Out:** Scoring `500` candidate posts for a user can require `500` `(user, post, author)` feature bundles—making **co-located / batched low-latency feature stores (Redis/Aerospike/RocksDB)** and precomputed post/author embeddings vital.

---

## 4. API Design & Data Model

### Feed API
- **Fetch Ranked Feed Page:** `GET /api/v1/feed?cursor={opaque_cursor}&limit=20`
  - Response (`200 OK`):
    ```json
    {
      "items": [
        {"post_id": "p_9821", "author_id": "u_44", "reason": "followed_creator", "is_ad": false}
      ],
      "next_cursor": "eyJzbmFwc2hvdF9pZCI6InNuYXBfNzciLCJzZWVuX2hhc2giOiIuLi4ifQ=="
    }
    ```

### Core Data & Feature Models
- **Candidate Item:** `post_id`, `author_id`, `created_at`, `topic_ids[]`, `source_type` (`FOLLOWED`, `IN_NETWORK`, `RECOMMENDED`, `AD`), `base_engagement_stats`.
- **Online Feature Store:**
  - User features: `user_id`, `recent_topic_affinities`, `active_hour_bucket`, `recent_engagements`.
  - Author/Post features: `author_id`, `follower_count`, `avg_ctr_24h`, `post_age_sec`, `media_type`.
- **Pagination Snapshot / Cursor State:** Stores or encodes `snapshot_id` (or ranked candidate list / seen `post_id` bloom/set) so scrolling page 2, 3, 4 avoids re-serving already-seen items.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client] --(GET /feed?cursor&limit)--> [Feed Orchestrator]
                                          |
           +------------------------------+------------------------------+
           |                              |                              |
           v                              v                              v
 [Candidate Generators]         [Online Feature Store]         [Ranking Funnel]
  - Social / Graph Fanout        - User & Author vectors        - L1 Light Ranker (10k -> 500)
  - Topic / ANN Retrieval        - Real-time counters           - L2 Heavy ML Model (500 -> 100)
           |                              |                              |
           +------------------------------+------------------------------+
                                          |
                                          v
                         [Blender / Diversity / Dedup & Cursor]
                                          |
                                          v
                           [Post Hydration -> 200 OK Page]
```

### Real-World Examples & Industry Patterns
- **Multi-Stage Ranking Funnels (Meta / LinkedIn / Feed Systems):** Running a heavy neural/GBDT ranker on `10,000+` candidates inside `< 200 ms` is too expensive; teams use a **cascading funnel**—fast retrieval + lightweight scoring to narrow to a few hundred candidates, then heavy ML scoring on the top candidates, followed by business/diversity blending.
- **Training-Serving Skew Prevention:** Logging the exact features used at online inference time alongside real-world user outcomes (clicks, likes, hides, dwell) ensures offline training data matches online serving features.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Respect the Latency Budget First:** *"Scoring 10,000 posts with a heavy ML model in under 200 ms won't fit—so I'll use a multi-stage funnel: candidate retrieval (~10k) -> lightweight ranker (~500) -> heavy ranker (~100) -> blender/paginator."*
2. **Separate Candidate Generation from Hydration:** *"Rank and paginate over lightweight IDs + ranking features first, then hydrate full post/media payloads only for the returned page (`limit = 20`) to save bandwidth and cache reads."*
3. **Solve Scroll Deduplication & Fallbacks:** *"I'll encode a ranking snapshot/seen-item cursor so scrolling doesn't repeat posts, and add strict timeouts + heuristic fallbacks so ML latency spikes never break feed availability."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you rank feeds within 200 ms when candidate count exceeds 10,000 posts?
Use **hierarchical candidate pruning**:
1. **Candidate Generation (~5k–10k items):** Pull from multiple sources in parallel (recent posts from followed users, topic/interest indexes, ANN vector retrieval) with hard time/count caps.
2. **Lightweight Stage-1 Ranker (~500 items):** Fast linear/shallow model or compact feature set scoring all ~10k items in batch to prune down to the top `~500`.
3. **Heavy Stage-2 Ranker (~100 items):** Rich feature interactions / deep model scoring only the ~500 survivors, then apply **diversity/ad-cap/freshness blending** to pick the final top `~100`.

### Follow-Up 2: How do you prevent duplicate posts on pagination scroll when ranking snapshots change?
As a user scrolls down (`page 1 -> page 2 -> page 3`), new posts arrive and engagement signals shift:
- **Snapshot / Seen-ID Cursor:** Cache the ranked candidate list or snapshot keyed by `(user_id, snapshot_id)` for a short TTL (e.g., `5–15 minutes`), or pass a compact cursor containing `snapshot_id`, offset, and a filter/bloom/list of already-served `post_id`s so subsequent page requests exclude previously shown items cleanly.

### Follow-Up 3: How do you balance real-time freshness against expensive online computation?
Precompute static/slow-changing embeddings and author stats offline/asynchronously in the feature store, while keeping **real-time engagement deltas** (recent clicks, hides, post age) lightweight and computed at request/near-real-time streaming granularity.

<!-- HLD_CODE_TAB -->

# Q8: C++17 LLD Implementation & Interview Follow-Ups — News Feed Ranking & Aggregation System

## 1. LLD Design Overview
This C++17 implementation models a multi-stage **Feed Ranking, Blending & Cursor Pagination Engine** with:
- **Stage-1 Lightweight Pruner (`10,000+ -> top K1`)** and **Stage-2 Heavy Scorer** combining relevance, user-author affinity, and time decay.
- **Diversity & Ad-Cap Blender** enforcing at most `maxConsecutiveSameAuthor` and `maxAdsPerPage`.
- **Stateful Snapshot Cursor Paginator** tracking `seenPostIds` per `snapshotId` so scrolling never serves duplicate posts.

---

## 2. Complete C++17 Code (`feed_ranking_engine_lld.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct CandidatePost {
    string postId;
    string authorId;
    bool isAd = false;
    double baseRelevance = 0.0;
    double authorAffinity = 0.0;
    long long ageSec = 0;
    double finalScore = 0.0;
};

struct FeedPage {
    string snapshotId;
    vector<string> postIds;
    bool hasMore = false;
};

class FeedRankingPipeline {
private:
    mutable mutex mtx;
    uint64_t snapshotSeq = 0;

    // snapshotId -> set of postIds already returned to this user session
    unordered_map<string, unordered_set<string>> seenBySnapshot;
    // snapshotId -> pre-ranked postIds
    unordered_map<string, vector<string>> snapshotRankedIds;

    // Fast Stage-1 heuristic score
    static double lightScore(const CandidatePost& p) {
        double freshness = 1.0 / (1.0 + (static_cast<double>(p.ageSec) / 3600.0));
        return 0.6 * p.baseRelevance + 0.4 * freshness;
    }

    // Heavier Stage-2 score incorporating affinity & decay
    static double heavyScore(const CandidatePost& p) {
        double freshness = exp(-static_cast<double>(p.ageSec) / 7200.0);
        return 0.50 * p.baseRelevance + 0.30 * p.authorAffinity + 0.20 * freshness;
    }

public:
    // Builds a ranked snapshot and returns the first page
    FeedPage rankAndPaginate(vector<CandidatePost> candidates,
                             size_t stage1Keep,
                             size_t pageSize,
                             size_t maxPerAuthorInPage = 2,
                             size_t maxAdsInPage = 1) {
        lock_guard<mutex> lk(mtx);

        // Stage 1: Lightweight scoring & pruning
        for (auto& c : candidates) {
            c.finalScore = lightScore(c);
        }
        sort(candidates.begin(), candidates.end(),
             [](const CandidatePost& a, const CandidatePost& b) {
                 return a.finalScore > b.finalScore;
             });
        if (candidates.size() > stage1Keep) {
            candidates.resize(stage1Keep);
        }

        // Stage 2: Heavy scoring on surviving candidates
        for (auto& c : candidates) {
            c.finalScore = heavyScore(c);
        }
        sort(candidates.begin(), candidates.end(),
             [](const CandidatePost& a, const CandidatePost& b) {
                 return a.finalScore > b.finalScore;
             });

        // Stage 3: Diversity & Ad-cap blending
        vector<CandidatePost> blended;
        vector<CandidatePost> overflow;
        unordered_map<string, size_t> authorCount;
        size_t adCount = 0;

        for (const auto& c : candidates) {
            if (c.isAd && adCount >= maxAdsInPage) {
                overflow.push_back(c);
                continue;
            }
            if (!c.isAd && authorCount[c.authorId] >= maxPerAuthorInPage) {
                overflow.push_back(c);
                continue;
            }
            blended.push_back(c);
            if (c.isAd) ++adCount;
            else ++authorCount[c.authorId];
        }
        for (const auto& ov : overflow) {
            blended.push_back(ov);
        }

        string snapId = "snap_" + to_string(++snapshotSeq);
        vector<string> orderedIds;
        orderedIds.reserve(blended.size());
        for (const auto& item : blended) {
            orderedIds.push_back(item.postId);
        }
        snapshotRankedIds[snapId] = orderedIds;

        return fetchNextPage(snapId, pageSize);
    }

    FeedPage fetchNextPage(const string& snapshotId, size_t pageSize) {
        lock_guard<mutex> lk(mtx);
        FeedPage page{snapshotId, {}, false};

        auto rIt = snapshotRankedIds.find(snapshotId);
        if (rIt == snapshotRankedIds.end()) return page;

        auto& seen = seenBySnapshot[snapshotId];
        size_t remainingUnseen = 0;

        for (const auto& pid : rIt->second) {
            if (seen.count(pid)) continue;
            if (page.postIds.size() < pageSize) {
                page.postIds.push_back(pid);
                seen.insert(pid);
            } else {
                ++remainingUnseen;
            }
        }
        page.hasMore = (remainingUnseen > 0);
        return page;
    }
};

int main() {
    FeedRankingPipeline pipeline;
    vector<CandidatePost> pool;

    for (int i = 1; i <= 50; ++i) {
        string author = "author_" + to_string(i % 5);
        bool isAd = (i % 7 == 0);
        pool.push_back(CandidatePost{
            "post_" + to_string(i),
            author,
            isAd,
            /*baseRelevance=*/0.4 + (i % 10) * 0.05,
            /*authorAffinity=*/0.3 + ((i * 3) % 7) * 0.1,
            /*ageSec=*/static_cast<long long>(i * 120)
        });
    }

    // Prune 50 -> 15 in Stage 1, return pages of 4 with max 1 ad & max 2 per author
    auto p1 = pipeline.rankAndPaginate(pool, /*stage1Keep=*/15, /*pageSize=*/4,
                                       /*maxPerAuthorInPage=*/2, /*maxAdsInPage=*/1);
    auto p2 = pipeline.fetchNextPage(p1.snapshotId, /*pageSize=*/4);

    cout << "Page 1 (" << p1.snapshotId << "): ";
    for (const auto& id : p1.postIds) cout << id << " ";
    cout << "| hasMore=" << p1.hasMore << "\n";

    cout << "Page 2 (" << p2.snapshotId << "): ";
    for (const auto& id : p2.postIds) cout << id << " ";
    cout << "| hasMore=" << p2.hasMore << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread feed_ranking_engine_lld.cpp -o feed_ranking_engine_lld
./feed_ranking_engine_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Two-Stage Funnel (`lightScore` -> `heavyScore`):** Prunes `candidates` down to `stage1Keep` using a fast heuristic before running the heavier combined affinity + freshness score.
- **Snapshot Deduplication (`seenBySnapshot`):** Records every `postId` returned in `Page 1` so `fetchNextPage` on `Page 2` never repeats an item already seen by the user.

### Implementation-Focused Follow-Ups
1. **Why use `partial_sort` / `nth_element` instead of a full `sort` when selecting top `stage1Keep` out of `10,000` candidates?**
   - Full sorting is `O(N log N)`, whereas `nth_element` / top-K heap is `O(N log K)` or `O(N)` average—faster when `stage1Keep` is much smaller than `N`.
2. **In production, why would storing `seenBySnapshot` in a single process map have limits?**
   - Requests across stateless feed servers need shared state (e.g., Redis/session store with TTL) or a compact cursor token so any feed server instance can serve `Page 2`.
3. **What happens in the blending step if all remaining items are ads after `adCount >= maxAdsInPage`?**
   - Putting them in `overflow` preserves them as a fallback if non-ad candidates run out, while prioritizing non-ad/diverse items first.
