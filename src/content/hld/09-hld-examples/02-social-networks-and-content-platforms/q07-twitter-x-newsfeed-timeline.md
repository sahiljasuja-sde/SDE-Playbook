---
title: "Q7: Design Twitter / X (News Feed & Timeline)"
order: 1307
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q07]
---

# Q7: Design Twitter / X (News Feed & Timeline) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A microblogging timeline system lets users publish short posts, follow/unfollow accounts, and load their **Home Timeline** (posts from followed accounts) and **User Timeline** (posts authored by a specific user) at massive scale: `300M` DAU, `500M` posts/day (`~5,787` avg QPS, `100k` peak QPS), and `12B` timeline reads/day (`~138,889` avg QPS).

In Tier-1 interviews, Q7 is a classic test of **Fan-out on Write vs. Fan-out on Read (Hybrid Fan-out)**, **the Celebrity / Hot-Account problem**, **in-memory timeline caches & eviction for inactive users**, **graph/post data modeling**, and **read vs. write amplification trade-offs**.

---

## 2. Clarifying Questions to Ask First
1. **Timeline Ordering:** Is the Home Timeline strictly reverse-chronological (`post_id` / timestamp), algorithmically ranked, or both (e.g., "Following" vs. "For You")?
2. **Media & Rich Content:** Are text-only posts or image/video attachments in scope, and what are max post length and follow graph sizes?
3. **Freshness vs. Latency:** What is the target timeline load latency (e.g., `p99 < 200 ms`), and is a slight delay (`< 1–2s`) on fan-out acceptable?
4. **Inactive Users:** How should we handle users who haven't opened the app in weeks/months so we don't waste cache RAM?
5. **Deletes & Blocks:** When a user deletes a post or blocks/unfollows someone, how quickly should it disappear from timelines?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `300M` DAU, `500M` posts/day, and `12B` timeline reads/day:
- **Post Write QPS:** `500,000,000 / 86,400 s` $\approx 5,787\text{ writes/sec}$ (`~100,000` peak QPS during major live events).
- **Timeline Read QPS:** `12,000,000,000 / 86,400 s` $\approx 138,889\text{ reads/sec}$ (`~400,000+` peak QPS).
- **Post Storage:** `500M` posts/day $\times 300\text{ bytes}$ metadata/text $\approx 150\text{ GB/day}$ (`~54.75 TB/year` before media blobs and replication).
- **Fan-Out Amplification Math:** If an average user follows `200` people, pushing a `post_id` (`8 bytes`) to `200` followers' timeline caches means `500M` posts/day $\times 200$ $\approx 100\text{ billion}$ cache/fan-out writes/day (`~1.15M` avg fan-out ops/sec)—which is **impossible** via push for a celebrity with `50M` followers posting `10` times/day (`500M` writes for a *single* post!). That math directly motivates **Hybrid Fan-out**.

---

## 4. API Design & Data Model

### REST / GraphQL APIs
- **Create Post:** `POST /api/v1/posts` (`Authorization: Bearer ...`, `Idempotency-Key`, `{"text": "...", "media_ids": [...]}`) $\rightarrow$ `201 Created` (`{"post_id": "1982371928371", ...}`).
- **Get Home Timeline:** `GET /api/v1/timelines/home?cursor={before_post_id}&limit=20` $\rightarrow$ `200 OK` (`{"items": [...], "next_cursor": "..."}`).
- **Follow / Unfollow:** `POST /api/v1/users/{target_id}/follow` / `DELETE /api/v1/users/{target_id}/follow`.

### Data Model
- **Posts Store (`posts`):** `post_id` (Snowflake/time-ordered 64-bit ID), `author_id`, `content`, `media_refs`, `created_at`, `is_deleted` (sharded by `post_id` or `author_id`).
- **Follow Graph (`followers` / `following`):** `(followee_id, follower_id)` for fast fan-out lookups when someone posts; `(follower_id, followee_id)` for listing who a user follows.
- **Home Timeline Cache (Redis Sorted Set / List per `user_id`):** Stores the latest `N` (e.g., `500–800`) `post_id`s per active user; hydrated from DB/Post store on cache miss.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Write Path (Publish Post):
  [Client] -> [Post Service] -> [Posts DB] + [Kafka / Fan-Out Queue]
                                                   |
                   +-------------------------------+
                   | (If follower_count < threshold, e.g., < 50k)
                   v
           [Fan-Out Workers] -> Push post_id to Followers' Redis Timeline Caches

Read Path (Fetch Home Timeline):
  [Client] -> [Timeline Service]
                |-- Read user's precomputed post_ids from Redis Timeline Cache
                |-- Fetch recent posts of followed "celebrity" accounts (Fan-out on Read)
                |-- Merge + sort/rank + paginate, then hydrate Post objects from Post Cache/DB
```

### Real-World Examples & Industry Patterns
- **Twitter / X Timeline Architecture:** Famous for using **Hybrid Fan-out** (pushing tweets to followers' home timelines for normal users, while pulling/merging recent tweets from high-follower "celebrity" accounts at read time) plus in-memory timeline caches and Snowflake-style IDs.
- **Cursor-Based Pagination:** Using keyset cursors (`before_post_id` / `cursor`) instead of `OFFSET/LIMIT` avoids duplicate or skipped items when new posts arrive while the user scrolls.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Address Read/Write Asymmetry First:** *"Timeline reads are ~24x higher than writes overall, but a single post from a mega-account can trigger tens of millions of fan-out writes—so pure push or pure pull both break at extremes."*
2. **Introduce Hybrid Fan-Out:** *"I'll fan out on write into Redis timeline caches for regular accounts, skip push for celebrity/high-follower accounts, and merge their recent posts on read."*
3. **Bound Memory & Failure Impact:** *"I'll cap cached timeline lengths (e.g., top 800 IDs), evict idle users with LRU and rebuild lazily on login, and filter deleted/blocked posts at read time so deletes don't require expensive fan-out sweeps."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle a celebrity with 100M followers posting a tweet?
If a user has `100M` followers, fanning out on write would require `100M` cache writes per post—creating massive write amplification and replication lag. Instead, use **Hybrid Fan-out**:
- Mark accounts above a follower threshold (e.g., `> 10k` or `> 50k` followers) as **celebrity / high-fanout** accounts.
- On post creation, **do not** fan out their `post_id` to `100M` follower caches; instead, append to the celebrity's own recent-posts list/cache.
- On timeline read, fetch the viewer's precomputed home timeline *and* fetch recent posts from the viewer's followed celebrities, then merge/sort and return the top `K`.

### Follow-Up 2: How do you limit memory usage for inactive users who haven't logged in for months?
Keeping `800` `post_id`s in RAM for `200M` inactive users wastes tens of gigabytes of expensive memory:
- Configure Redis with **LRU eviction** (`maxmemory-policy allkeys-lru` / `volatile-lru`) so cold timelines are evicted automatically.
- When an inactive user logs back in and misses the cache, **lazily rebuild/hydrate** their timeline from the `following` list + recent posts/user timelines rather than maintaining warm timelines for dormant accounts.

### Follow-Up 3: How do you handle post deletions, unfollows, or blocks without expensive fan-out deletes?
Fanning out a `DELETE` across millions of Redis timeline lists is slow and error-prone. Instead, **filter at read time** (check `post.is_deleted` or blocked/unfollowed author IDs when hydrating/merging timeline candidates), and let stale `post_id` entries naturally age out of the bounded timeline window.

<!-- HLD_CODE_TAB -->

# Q7: C++17 LLD Implementation & Interview Follow-Ups — Twitter / X News Feed & Timeline

## 1. LLD Design Overview
This C++17 implementation models a core **Hybrid Fan-Out Timeline Engine** with:
- `PostStore`: Stores posts (`postId`, `authorId`, `text`, `timestamp`, `deleted`) and author post lists.
- `SocialGraph`: Tracks `follow` / `unfollow` / `block` relationships and identifies high-follower ("celebrity") accounts above a threshold.
- `HybridTimelineService`: Fans out on write to regular followers' bounded timeline caches (`maxTimelineLen`), skips fan-out for celebrity authors, and merges cached + celebrity posts on read while filtering deleted/blocked posts.

---

## 2. Complete C++17 Code (`hybrid_timeline_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct Post {
    uint64_t postId;
    uint64_t authorId;
    string text;
    long long createdAtSec;
    bool deleted = false;
};

class HybridTimelineService {
private:
    mutable mutex mtx;
    uint64_t nextPostId = 1000;
    size_t celebrityThreshold;
    size_t maxCachedTimelinePerUser;

    unordered_map<uint64_t, Post> postsById;
    unordered_map<uint64_t, vector<uint64_t>> authorPosts; // authorId -> postIds

    // followeeId -> set of followerIds
    unordered_map<uint64_t, unordered_set<uint64_t>> followersOf;
    // followerId -> set of followeeIds
    unordered_map<uint64_t, unordered_set<uint64_t>> followingOf;
    // blockerId -> set of blockedUserIds
    unordered_map<uint64_t, unordered_set<uint64_t>> blockedBy;

    // viewerId -> bounded deque/vector of pushed postIds (newest at back)
    unordered_map<uint64_t, vector<uint64_t>> homeTimelineCache;

public:
    HybridTimelineService(size_t celebThresh = 3, size_t maxTimeline = 20)
        : celebrityThreshold(celebThresh),
          maxCachedTimelinePerUser(maxTimeline) {}

    void follow(uint64_t followerId, uint64_t followeeId) {
        lock_guard<mutex> lk(mtx);
        if (followerId == followeeId) return;
        followingOf[followerId].insert(followeeId);
        followersOf[followeeId].insert(followerId);
    }

    void unfollow(uint64_t followerId, uint64_t followeeId) {
        lock_guard<mutex> lk(mtx);
        followingOf[followerId].erase(followeeId);
        followersOf[followeeId].erase(followerId);
    }

    void blockUser(uint64_t blockerId, uint64_t targetId) {
        lock_guard<mutex> lk(mtx);
        blockedBy[blockerId].insert(targetId);
    }

    uint64_t publishPost(uint64_t authorId, const string& text, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        uint64_t pid = ++nextPostId;
        postsById[pid] = Post{pid, authorId, text, nowSec, false};
        authorPosts[authorId].push_back(pid);

        size_t followerCount = followersOf[authorId].size();
        bool isCelebrity = (followerCount >= celebrityThreshold);

        if (!isCelebrity) {
            // Fan-out on write to followers' timeline caches
            for (uint64_t followerId : followersOf[authorId]) {
                auto& tl = homeTimelineCache[followerId];
                tl.push_back(pid);
                if (tl.size() > maxCachedTimelinePerUser) {
                    tl.erase(tl.begin(), tl.begin() + static_cast<long>(tl.size() - maxCachedTimelinePerUser));
                }
            }
        }
        return pid;
    }

    void deletePost(uint64_t postId) {
        lock_guard<mutex> lk(mtx);
        auto it = postsById.find(postId);
        if (it != postsById.end()) {
            it->second.deleted = true;
        }
    }

    // Returns postIds ordered newest-first (up to limit) using Hybrid Fan-out
    vector<uint64_t> getHomeTimeline(uint64_t viewerId, size_t limit = 10) const {
        lock_guard<mutex> lk(mtx);
        unordered_set<uint64_t> candidates;

        // 1. Pushed regular-author posts from viewer's timeline cache
        auto cIt = homeTimelineCache.find(viewerId);
        if (cIt != homeTimelineCache.end()) {
            for (uint64_t pid : cIt->second) {
                candidates.insert(pid);
            }
        }

        // 2. Pull recent posts from followed celebrity accounts (fan-out on read)
        auto fIt = followingOf.find(viewerId);
        if (fIt != followingOf.end()) {
            for (uint64_t followeeId : fIt->second) {
                if (followersOf.count(followeeId) &&
                    followersOf.at(followeeId).size() >= celebrityThreshold) {
                    auto aIt = authorPosts.find(followeeId);
                    if (aIt != authorPosts.end()) {
                        for (uint64_t pid : aIt->second) {
                            candidates.insert(pid);
                        }
                    }
                }
            }
        }

        // 3. Filter deleted, unfollowed, or blocked posts & sort by postId descending
        vector<uint64_t> valid;
        for (uint64_t pid : candidates) {
            auto pIt = postsById.find(pid);
            if (pIt == postsById.end() || pIt->second.deleted) continue;
            uint64_t author = pIt->second.authorId;
            if (!followingOf.count(viewerId) || !followingOf.at(viewerId).count(author)) continue;
            if (blockedBy.count(viewerId) && blockedBy.at(viewerId).count(author)) continue;
            valid.push_back(pid);
        }

        sort(valid.begin(), valid.end(), greater<uint64_t>());
        if (valid.size() > limit) {
            valid.resize(limit);
        }
        return valid;
    }

    size_t cachedTimelineSize(uint64_t viewerId) const {
        lock_guard<mutex> lk(mtx);
        auto it = homeTimelineCache.find(viewerId);
        return (it == homeTimelineCache.end()) ? 0 : it->second.size();
    }
};

int main() {
    // Threshold = 3 followers -> user 99 (with 3 followers) is treated as a celebrity
    HybridTimelineService svc(/*celebThresh=*/3, /*maxTimeline=*/20);

    svc.follow(1, 2); // User 1 follows regular user 2
    svc.follow(1, 99); // User 1 follows celebrity user 99
    svc.follow(2, 99);
    svc.follow(3, 99);

    uint64_t pNormal = svc.publishPost(2, "Hello from normal user 2", 100);
    uint64_t pCeleb = svc.publishPost(99, "Breaking announcement from celeb 99", 105);
    uint64_t pToDelete = svc.publishPost(2, "Temporary post", 110);

    // Pushed post from user 2 is in cache; celebrity post pCeleb was NOT pushed to cache
    cout << "User 1 cache size: " << svc.cachedTimelineSize(1) << " (only pushed posts)\n";

    svc.deletePost(pToDelete);
    auto feed = svc.getHomeTimeline(1, 10);
    cout << "User 1 merged home timeline (newest first): ";
    for (uint64_t pid : feed) cout << pid << " ";
    cout << " (pNormal=" << pNormal << ", pCeleb=" << pCeleb << ", deleted=" << pToDelete << " omitted)\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread hybrid_timeline_lld.cpp -o hybrid_timeline_lld
./hybrid_timeline_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Celebrity Threshold Check in `publishPost`:** Checks `followersOf[authorId].size() >= celebrityThreshold`; if true, skips pushing into every follower's `homeTimelineCache` and relies on `getHomeTimeline` pulling from `authorPosts[followeeId]`.
- **Read-Time Filtering in `getHomeTimeline`:** Filters out `deleted` posts, unfollowed authors, and `blockedBy` authors without mutating every follower's cached list.

### Implementation-Focused Follow-Ups
1. **In `getHomeTimeline`, if a user follows 20 celebrities and each has 500 posts, why shouldn't we load *all* 10,000 posts into `candidates` before sorting?**
   - Only the top `limit` (e.g., `20–50`) most recent posts per celebrity (or a K-way merge across sorted per-author lists using a min-heap/priority queue) are needed to find the global top `limit` newest posts efficiently.
2. **What happens if a user's `homeTimelineCache` is empty (e.g., cache cold start or inactive user)?**
   - A lazy hydration step queries recent posts from followed non-celebrity authors in `postsById` / DB to warm the cache before merging with celebrity posts.
3. **Why use `uint64_t` `postId` descending as a sort key here?**
   - Monotonically increasing / time-ordered IDs (like Snowflake IDs) naturally order posts chronologically without needing a separate timestamp lookup during sorting.
