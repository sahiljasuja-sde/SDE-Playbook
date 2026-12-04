---
title: "Q33: Design a Recommendation System"
order: 1333
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q33]
---

# Q33: Design a Recommendation System — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A recommendation system personalizes and ranks the top-`K` items (e.g., top `20` movies, products, or posts) out of a `10M+` item catalog for each user within a strict `< 100 ms` latency budget—combining **offline/nearline user & item embeddings**, **fast multi-source candidate generation (Vector ANN search + co-visitation/trending)**, **feature store hydration**, **heavy ML ranking**, and **business/diversity re-ranking + cold-start exploration**.

In Tier-1 interviews (Netflix, Meta, Amazon), Q33 tests **multi-stage funnel architecture (Retrieval -> Filtering -> Scoring/Ranking -> Re-Ranking)**, **Approximate Nearest Neighbor (ANN) vector search (HNSW / IVF) vs. brute-force cosine scan**, **real-time user signal incorporation & feature store design**, and **cold-start & exploration/exploitation handling**.

---

## 2. Clarifying Questions to Ask First
Before designing vector indexes and ranking pipelines, clarify product and latency goals:
1. **Catalog & Traffic Scale:** How many items (`10M`), active users (`100M`), peak recommendation QPS, and end-to-end latency SLA (`< 100 ms`)?
2. **Real-Time Personalization:** Must clicks/views/purchases from the **last few seconds/minutes** immediately influence the next recommendation refresh?
3. **Cold-Start Scenarios:** How should we handle brand-new users (zero interaction history) and newly added items (zero engagement yet)?
4. **Business & Diversity Constraints:** Do we need diversity rules (e.g., avoid showing 10 items from the exact same category/creator consecutively) or seen-item filtering?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `10M` catalog items, `100M` users, and `50,000` recommendation requests/sec (`~150,000` peak QPS), with `< 100 ms` p99 latency:
- **Why a Funnel Is Mandatory:** Scoring `10,000,000` items with a deep neural ranking model per request (`10M * 50k` $= 5 \times 10^{11}$ model evaluations/sec) is impossible within `100 ms`.
- **Multi-Stage Funnel Budget (`< 100 ms` total):**
  - **Stage 1 — Candidate Generation (`~15–20 ms`):** Retrieve `~500–1,000` candidates from `10M` items using fast parallel retrievers (Two-Tower user-item embedding ANN search via HNSW/IVF + collaborative/co-visitation + popular/trending).
  - **Stage 2 — Pre-Filtering & Feature Hydration (`~15 ms`):** Filter out already-purchased/seen/blocked items and fetch user + item features from a low-latency Feature Store (Redis/RocksDB).
  - **Stage 3 — Heavy Ranking Model (`~35–45 ms`):** Score the remaining `~300–500` candidates with a richer ranking model predicting `P(click)`, `P(watch/buy)`, and engagement value.
  - **Stage 4 — Re-Ranking & Diversity (`~5–10 ms`):** Apply MMR/diversity penalties, freshness/cold-start boosts, and return top `20`.

---

## 4. API Design & Data Model

### Recommendation & Feedback APIs
- **Get Recommendations:** `GET /v1/recommendations?user_id=u_42&context=home_feed&limit=20` $\rightarrow$ `200 OK` (`{"items": [{"item_id": "m_101", "score": 0.91, "source": "two_tower_ann"}, ...], "request_id": "rec_88"}`).
- **Log User Interaction Signal:** `POST /v1/events/interactions` (`{"user_id": "u_42", "item_id": "m_101", "event_type": "CLICK" | "PURCHASE" | "DISMISS", "ts_ms": ...}`) $\rightarrow$ updates real-time user session history & streaming features.

### Core Data & ML Serving Models
- **Item Embedding Index (Vector DB — FAISS / Milvus / ScaNN):** `item_id` $\rightarrow$ `float[128]` dense vector + metadata filters (category, availability).
- **Online Feature Store:**
  - `user_features:{user_id}`: long-term profile embedding + short-term recent interaction sequence (`last_20_clicked_item_ids`).
  - `item_features:{item_id}`: category, popularity CTR, freshness/age, price/attributes.
- **Seen / Exclusion Set:** Bloom filter or bounded recent-interactions set per `user_id` so dismissed or already-consumed items aren't repeatedly recommended.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Online Request: GET /recommendations?user_id=u_42]
        |
        +--> [1. Candidate Generation (~20ms)]
        |       |-- Vector ANN Index (HNSW) using User Embedding -> Top 300 semantic matches
        |       |-- Item-to-Item Co-visitation (from recent user clicks) -> Top 150
        |       +-- Trending / Popularity + Exploration Pool -> Top 50
        |
        +--> [2. Filter Seen + Hydrate Online Feature Store (~15ms)]
        |
        +--> [3. Heavy ML Ranking Model Inference (~40ms)] -> Score ~400 candidates
        |
        +--> [4. Diversity & Business Re-Ranker (~5ms)] -> Top 20 Items
        
Async Pipelines:
[User Clicks/Watches] -> [Kafka] -> [Real-Time Feature Updater] & [Offline Embedding/Model Training]
```

### Real-World Examples & Industry Patterns
- **Two-Tower Neural Architecture + HNSW Vector Index:** User Tower maps user history/context to a `d`-dimensional vector and Item Tower maps item metadata/content to the same `d`-dimensional space; item vectors are indexed offline/nearline in an **HNSW (Hierarchical Navigable Small World)** graph so online retrieval finds top-`K` nearest neighbors in `O(log N)` hops (`< 10 ms`).
- **Session-Based Co-Visitation + Streaming Features:** Even before retraining a deep model overnight, appending a user's last `N` clicked items in real time lets item-to-item similarity and real-time ranking features adapt within seconds.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Structure as a Multi-Stage Funnel:** *"To narrow 10M items down to 20 within 100ms, I'll split the pipeline into fast Candidate Generation (`10M -> 500`), Feature Hydration, Heavy Ranking (`500 -> 50`), and Diversity Re-Ranking (`50 -> 20`)."*
2. **Use Vector ANN + Real-Time Session Signals:** *"I'll index item embeddings in an HNSW vector index for sub-10ms semantic retrieval, blended with real-time item-to-item co-visitation from recent user clicks so recommendations react immediately."*
3. **Solve Cold-Start & Diversity Explicitly:** *"For new users/items without history, I'll blend popularity/onboarding priors with contextual bandit exploration, and apply category diversity re-ranking so the feed isn't monotonous."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you search 10 million item vector embeddings in under 10 milliseconds?
Instead of exact linear scan (`10M` dot products per query), use **Approximate Nearest Neighbor (ANN)** indexing such as **HNSW (Hierarchical Navigable Small World)** graphs or **IVF-PQ (Inverted File with Product Quantization)**:
- **HNSW** builds a multi-layer proximity graph where upper layers perform coarse long-range jumps and lower layers refine local neighbors in logarithmic hops (`< 5–10 ms`), trading tiny recall loss (`~98–99%` recall) for orders-of-magnitude speedup.

### Follow-Up 2: How do you solve the cold-start problem for brand-new users and newly uploaded items?
- **New Users:** Use onboarding interest tags, geo/language popularity priors, and **contextual bandits / epsilon-greedy exploration** to test diverse categories and quickly build a session profile from the first few clicks.
- **New Items:** Generate initial embeddings from **content features** (title, description, category, image/audio features) rather than historical clicks alone, and allocate a bounded **exploration traffic slot** so new items gather unbiased engagement signals.

### Follow-Up 3: Why apply a Diversity Re-Ranking step after the Heavy ML Ranker?
A pointwise ML ranker scoring each item independently might assign its highest scores to `15` nearly identical items (e.g., `15` sequels or `15` shirts from one brand). A greedy re-ranker (such as **Maximal Marginal Relevance — MMR** or category-decay penalties) balances relevance score against similarity to already-selected top items.

<!-- HLD_CODE_TAB -->

# Q33: C++17 LLD Implementation & Interview Follow-Ups — Recommendation System

## 1. LLD Design Overview
This C++17 implementation models a core **Multi-Stage Recommendation Pipeline (Vector Cosine Retrieval + Session Co-Visitation + Cold-Start Fallback + MMR Diversity Re-Ranking)** with:
- **Candidate Retrieval (`retrieveCandidates`)** blending dense user-item embedding cosine similarity, recent-click item-to-item similarity, and cold-start popularity fallback.
- **Seen-Item Filtering & Diversity Re-Ranking (`recommendTopK`)** penalizing duplicate categories so the final top-`K` list stays varied and engaging.

---

## 2. Complete C++17 Code (`recommendation_system_lld.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct ItemProfile {
    string itemId;
    string category;
    vector<double> embedding;
    double popularityScore = 0.0; // Normalized 0..1 for cold-start fallback
};

struct RankedItem {
    string itemId;
    string category;
    double finalScore;
    string source;
};

static double cosineSim(const vector<double>& a, const vector<double>& b) {
    if (a.size() != b.size() || a.empty()) return 0.0;
    double dot = 0.0, na = 0.0, nb = 0.0;
    for (size_t i = 0; i < a.size(); ++i) {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    if (na <= 1e-12 || nb <= 1e-12) return 0.0;
    return dot / (sqrt(na) * sqrt(nb));
}

class RecommendationEngine {
private:
    mutable mutex mtx;
    unordered_map<string, ItemProfile> catalog;
    unordered_map<string, vector<double>> userEmbeddings;
    unordered_map<string, vector<string>> recentClicksByUser;
    unordered_map<string, unordered_set<string>> consumedByUser;

public:
    void upsertItem(const ItemProfile& item) {
        lock_guard<mutex> lk(mtx);
        catalog[item.itemId] = item;
    }

    void setUserEmbedding(const string& userId, const vector<double>& emb) {
        lock_guard<mutex> lk(mtx);
        userEmbeddings[userId] = emb;
    }

    void recordInteraction(const string& userId, const string& itemId, bool markConsumed = false) {
        lock_guard<mutex> lk(mtx);
        auto& clicks = recentClicksByUser[userId];
        clicks.push_back(itemId);
        if (clicks.size() > 10) {
            clicks.erase(clicks.begin());
        }
        if (markConsumed) {
            consumedByUser[userId].insert(itemId);
        }
    }

    // Multi-stage funnel:
    // 1. Candidate generation (User embedding + Session item-to-item + Cold-start popularity)
    // 2. Filter already consumed items
    // 3. Score + Category-Diversity Re-Ranking
    vector<RankedItem> recommendTopK(const string& userId, size_t k, double diversityPenalty = 0.25) const {
        lock_guard<mutex> lk(mtx);
        const unordered_set<string> emptySet;
        const auto& excluded = consumedByUser.count(userId) ? consumedByUser.at(userId) : emptySet;

        bool hasUserEmb = userEmbeddings.count(userId) > 0;
        bool hasClicks = recentClicksByUser.count(userId) && !recentClicksByUser.at(userId).empty();
        bool isColdStart = !hasUserEmb && !hasClicks;

        struct Candidate {
            string itemId;
            string category;
            double baseScore;
            string source;
        };
        vector<Candidate> candidates;
        candidates.reserve(catalog.size());

        for (const auto& [iid, item] : catalog) {
            if (excluded.count(iid)) continue;

            if (isColdStart) {
                candidates.push_back(Candidate{iid, item.category, item.popularityScore, "cold_start_popular"});
                continue;
            }

            double embScore = 0.0;
            if (hasUserEmb) {
                embScore = max(0.0, cosineSim(userEmbeddings.at(userId), item.embedding));
            }

            double sessionScore = 0.0;
            if (hasClicks) {
                // Compare against most recent clicked item for real-time session intent
                const string& lastClickId = recentClicksByUser.at(userId).back();
                if (catalog.count(lastClickId)) {
                    sessionScore = max(0.0, cosineSim(catalog.at(lastClickId).embedding, item.embedding));
                }
            }

            double combined = 0.55 * embScore + 0.35 * sessionScore + 0.10 * item.popularityScore;
            string src = (sessionScore > embScore) ? "session_covisit" : "embedding_ann";
            candidates.push_back(Candidate{iid, item.category, combined, src});
        }

        // Greedy diversity-aware top-K selection (penalizes repeating the same category)
        vector<RankedItem> result;
        vector<bool> picked(candidates.size(), false);
        unordered_map<string, int> categoryCounts;

        while (result.size() < k && result.size() < candidates.size()) {
            int bestIdx = -1;
            double bestAdjusted = -1e9;
            for (size_t i = 0; i < candidates.size(); ++i) {
                if (picked[i]) continue;
                int catFreq = categoryCounts[candidates[i].category];
                double adjusted = candidates[i].baseScore - diversityPenalty * static_cast<double>(catFreq);
                if (adjusted > bestAdjusted) {
                    bestAdjusted = adjusted;
                    bestIdx = static_cast<int>(i);
                }
            }
            if (bestIdx == -1) break;
            picked[bestIdx] = true;
            const auto& c = candidates[bestIdx];
            categoryCounts[c.category] += 1;
            result.push_back(RankedItem{c.itemId, c.category, bestAdjusted, c.source});
        }

        return result;
    }
};

int main() {
    RecommendationEngine rec;
    // 4D embeddings: [tech, finance, fitness, cooking]
    rec.upsertItem(ItemProfile{"item_cpp", "tech", {0.95, 0.10, 0.0, 0.0}, 0.80});
    rec.upsertItem(ItemProfile{"item_dist", "tech", {0.92, 0.15, 0.0, 0.0}, 0.75});
    rec.upsertItem(ItemProfile{"item_fin", "finance", {0.15, 0.95, 0.0, 0.0}, 0.85});
    rec.upsertItem(ItemProfile{"item_hyrox", "fitness", {0.0, 0.05, 0.98, 0.10}, 0.90});

    // Warm user interested in tech + finance, already consumed item_cpp
    rec.setUserEmbedding("u_1", {0.80, 0.60, 0.0, 0.0});
    rec.recordInteraction("u_1", "item_cpp", /*markConsumed=*/true);

    auto warmRecs = rec.recommendTopK("u_1", 3, /*diversityPenalty=*/0.25);
    cout << "Warm user u_1 recommendations:\n";
    for (const auto& r : warmRecs) {
        cout << "  " << r.itemId << " [" << r.category << "] score=" << r.finalScore
             << " src=" << r.source << "\n";
    }

    // Brand-new cold-start user u_new -> falls back to popularity + diversity
    auto coldRecs = rec.recommendTopK("u_new", 2, /*diversityPenalty=*/0.25);
    cout << "Cold-start user u_new recommendations:\n";
    for (const auto& r : coldRecs) {
        cout << "  " << r.itemId << " [" << r.category << "] score=" << r.finalScore
             << " src=" << r.source << "\n";
    }
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread recommendation_system_lld.cpp -o recommendation_system_lld
./recommendation_system_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Blended Scoring (`0.55 * embScore + 0.35 * sessionScore + 0.10 * popularityScore`):** Combines long-term user embedding affinity with real-time session intent (`lastClickId`) and baseline item quality/popularity.
- **Diversity Re-Ranking (`diversityPenalty * catFreq`):** Discounts candidates from categories already represented in the top-`K` list so users see varied topics rather than single-category repetition.

### Implementation-Focused Follow-Ups
1. **In `recommendTopK`, iterating over `catalog` (`O(N)`) works for a small demo, but how do you scale candidate retrieval to `10M` items?**
   - Replace the linear scan over `catalog` with an **ANN vector index (HNSW / IVF)** for `embScore` plus a precomputed top-`M` co-visitation adjacency list per item for `sessionScore`, retrieving only `~500` candidates before ranking.
2. **Why keep `recentClicksByUser` bounded (`clicks.size() > 10`)?**
   - Bounds per-user online feature memory and keeps real-time session context focused on immediate intent rather than stale clicks from weeks ago.
3. **How do you prevent a brand-new item (`popularityScore == 0`) from starving when `isColdStart` relies on popularity?**
   - Dedicate a small exploration slot (e.g., `1` of `20` slots via contextual bandit / Thompson sampling) or bootstrap initial quality from content-based embeddings.
