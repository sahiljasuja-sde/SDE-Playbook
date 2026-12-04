---
title: "Q9: Design Instagram"
order: 1309
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q09]
---

# Q9: Design Instagram — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A photo-sharing social platform enables users to upload photos, apply edits/filters, follow other users, and browse personalized/chronological feeds at high scale (`500M` DAU, `100M` photo uploads/day $\approx 2,000$ uploads/sec).

In Tier-1 interviews (Meta, Google, etc.), Q9 tests **pre-signed direct-to-object-storage uploads + async image processing/transcoding pipelines**, **CDN cache hierarchy & modern image formats (WebP/AVIF)**, **wide-column database sharding by `user_id` for user photo/feed access**, and **feed fan-out & media storage trade-offs**.

---

## 2. Clarifying Questions to Ask First
1. **Media Scope & Original Preservation:** Are photos-only in scope or short videos/stories too, and must we preserve full-resolution original uploads alongside thumbnails/medium/high variants?
2. **Feed & Discovery:** Is the main home feed chronological/following-based, algorithmically ranked, or plus an Explore/Search grid?
3. **Upload & Read Latency:** What is acceptable upload-to-feed-visible delay (async variant generation is fine; `< 1–2s` for basic availability), and what is target image load latency across global mobile networks?
4. **Privacy & Visibility:** Are accounts/posts public, follower-only (private), or close-friends scoped?
5. **Retention & Deletions:** How quickly must deleted photos stop appearing on feeds and CDN edges?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `500M` DAU and `100M` photo uploads/day:
- **Upload QPS:** `100,000,000 / 86,400 s` $\approx 1,157\text{ avg uploads/sec}$ (`~2,000–5,000` peak uploads/sec).
- **Media Storage Growth:**
  - Suppose an original photo is `~2 MB` (compressed/JPEG/HEIC), plus `3–4` derived sizes (`thumbnail`, `medium`, `full_hd` in WebP/AVIF) totaling another `~1 MB`.
  - Daily new blob volume: `100M * 3 MB` $\approx 300\text{ TB/day}$ (or `~200 TB/day` at `2 MB` total)—requiring exabyte-scale object storage + erasure coding/replication over years.
- **Metadata Volume:** `100M` posts/day $\times 300\text{ bytes` metadata $\approx 30\text{ GB/day}$ (`~11 TB/year`).
- **CDN Offload:** Images are immutable once published (identified by `media_id` + variant/version), allowing **CDN edge caching** to serve `90%+` of image reads with low latency and low origin egress.

---

## 4. API Design & Data Model

### REST APIs
- **Request Upload Slot (Pre-Signed URL):** `POST /api/v1/media/upload-url` (`{"mime_type": "image/jpeg", "width": 3024, "height": 4032}`) $\rightarrow$ `200 OK` (`{"media_id": "m_771", "upload_url": "https://s3.../pre-signed-put", "expires_in": 300}`).
- **Publish Post:** `POST /api/v1/posts` (`Idempotency-Key`, `{"media_id": "m_771", "caption": "...", "filter_id": "clarendon"}`) $\rightarrow$ `201 Created`.
- **Get User Photos / Feed:** `GET /api/v1/users/{user_id}/photos?cursor=...&limit=24` and `GET /api/v1/feed?cursor=...&limit=20`.

### Data Model
- **Posts / User Media Table (Wide-Column / Sharded DB — e.g., Cassandra / ScyllaDB):**
  - Partition Key: `user_id` (so all photos by a user sit together on the same shard for fast user-profile gallery reads).
  - Clustering Key: `post_id` (descending / time-ordered) for efficient newest-first pagination.
  - Columns: `media_id`, `variant_urls` (`thumb`, `medium`, `hd`, `orig`), `caption`, `created_at`, `is_deleted`.
- **Social Graph (`followers` / `following`):** `(followee_id, follower_id)` and `(follower_id, followee_id)`.
- **Feed Cache:** Redis sorted sets/lists of `post_id`s per active user + post metadata cache.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Upload & Processing Pipeline:
  [Client] --(1) Request pre-signed URL--> [Upload / Post Service]
     |                                            |
     +-----(2) Direct PUT image -----------------> [Object Storage (S3)]
                                                  | (ObjectCreated event)
                                                  v
                                          [Async Image Workers]
                                           - Resize (thumb/med/HD)
                                           - Encode WebP / AVIF
                                           - Strip EXIF / safety scan
                                                  |
                                                  v
                                    [Metadata DB + Feed Fan-out]

Read & Delivery Path:
  [Mobile Client] -> [CDN Edge PoP (WebP/AVIF + Cache)] --(Miss)--> [Origin / S3]
```

### Real-World Examples & Industry Patterns
- **Pre-Signed Direct Uploads:** Routing `2 MB` binary images through application servers wastes API compute and bandwidth; issuing short-lived **pre-signed URLs** lets clients upload directly to object storage and notify/commit via an event or API call.
- **Wide-Column Partitioning by `user_id` (Cassandra/ScyllaDB):** Clustering by `post_id` / timestamp under a `user_id` partition key makes loading a user's photo grid a single-partition sequential read.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Offload Heavy Bytes Early:** *"I'll have clients upload raw images directly to object storage via pre-signed URLs rather than proxying binary bytes through app servers, then trigger async workers to generate thumbnails, WebP/AVIF variants, and safety checks."*
2. **Design Data Model Around Read Queries:** *"I'll shard photo metadata by `user_id` with time-ordered clustering keys so fetching a user's gallery hits one partition, and serve images through a global CDN with long cache TTLs."*
3. **Handle Scale & Mobile Networks:** *"Mobile users on flaky networks benefit from edge CDN PoPs, adaptive resolution selection (thumbnail in grid, higher-res on detail view), and WebP/AVIF compression."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent a database bottleneck when querying photos by `user_id`?
Shard the metadata store (e.g., Cassandra/ScyllaDB or sharded KV) using **`user_id` as the partition key** and `post_id` (or timestamp) as the clustering column in descending order. All photos for a given `user_id` live on the same physical partition and are already sorted newest-first—avoiding cross-shard scatter-gather queries when rendering a user profile or fetching an author's recent posts.

### Follow-Up 2: How do you optimize image load speeds for users on poor mobile networks globally?
- **Global CDN Edge Caching:** Cache immutable image variants across distributed Edge PoPs close to users so reads don't cross oceans.
- **Modern Compression (`WebP` / `AVIF`):** Encode smaller byte-size variants alongside JPEG so mobile clients on cellular/congested networks download far fewer bytes for the same visual quality.
- **Adaptive / Progressive Sizing:** Load small thumbnails in multi-column grids and larger variants only when opened or on fast connections, using `Cache-Control` and content-addressed/versioned URLs.

### Follow-Up 3: What happens if a client requests a pre-signed URL and never uploads the photo?
Pre-signed URLs carry a short expiration window (e.g., `5 minutes`), and the post only becomes visible once the `POST /posts` (or object-creation event) commits metadata. Uncommitted/abandoned uploads in staging prefixes can be cleaned up via object-storage lifecycle expiration rules.

<!-- HLD_CODE_TAB -->

# Q9: C++17 LLD Implementation & Interview Follow-Ups — Instagram

## 1. LLD Design Overview
This C++17 implementation models a core **Photo Upload, Variant Transcoding, User-Sharded Metadata & Feed Service** with:
- **Pre-Signed Upload Token Issuance & Verification** (`issueUploadToken`, `uploadRawBlob`).
- **Async Image Variant Pipeline** generating `thumbnail`, `medium`, and `webp_hd` assets from a raw image.
- **User-Sharded Metadata Store (`shardIndex = hash(userId) % numShards`)** supporting newest-first user gallery queries and follower feed assembly.

---

## 2. Complete C++17 Code (`instagram_media_feed_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

static uint64_t hashId(const string& s) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : s) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

struct MediaVariants {
    string rawUrl;
    string thumbWebpUrl;
    string mediumWebpUrl;
    string hdAvifUrl;
};

struct PhotoPost {
    uint64_t postId;
    string userId;
    string caption;
    long long createdAtSec;
    MediaVariants variants;
    bool deleted = false;
};

struct UploadLease {
    string mediaId;
    string preSignedToken;
    long long expiresAtSec;
};

class InstagramService {
private:
    mutable mutex mtx;
    size_t numShards;
    uint64_t postSeq = 5000;
    uint64_t mediaSeq = 100;

    unordered_map<string, UploadLease> pendingUploads;
    unordered_map<string, string> rawBlobStore; // mediaId -> raw bytes
    unordered_map<uint64_t, PhotoPost> postsById;

    // Sharded by userId -> userId -> newest-first list of postIds
    vector<unordered_map<string, vector<uint64_t>>> userPhotoShards;
    // followeeId -> set of followerIds
    unordered_map<string, unordered_set<string>> followersOf;
    // followerId -> set of followeeIds
    unordered_map<string, unordered_set<string>> followingOf;

    size_t shardForUser(const string& userId) const {
        return static_cast<size_t>(hashId(userId) % numShards);
    }

public:
    explicit InstagramService(size_t shards = 4)
        : numShards(max<size_t>(1, shards)), userPhotoShards(max<size_t>(1, shards)) {}

    UploadLease requestUploadSlot(const string& userId, long long nowSec, long long ttlSec = 300) {
        lock_guard<mutex> lk(mtx);
        string mid = "med_" + to_string(++mediaSeq);
        string tok = "sig_" + userId + "_" + mid;
        UploadLease lease{mid, tok, nowSec + ttlSec};
        pendingUploads[mid] = lease;
        return lease;
    }

    bool uploadRawObject(const string& mediaId, const string& token,
                         const string& bytes, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = pendingUploads.find(mediaId);
        if (it == pendingUploads.end()) return false;
        if (it->second.preSignedToken != token || nowSec > it->second.expiresAtSec) {
            return false;
        }
        rawBlobStore[mediaId] = bytes;
        pendingUploads.erase(it);
        return true;
    }

    // Processes variants & publishes post into user's shard
    optional<uint64_t> publishPhotoPost(const string& userId, const string& mediaId,
                                        const string& caption, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto bIt = rawBlobStore.find(mediaId);
        if (bIt == rawBlobStore.end()) return nullopt;

        uint64_t pid = ++postSeq;
        string baseCdn = "[https://cdn.insta.example/](https://cdn.insta.example/)" + userId + "/" + to_string(pid);
        MediaVariants vars{
            baseCdn + "/orig.jpg",
            baseCdn + "/thumb.webp",
            baseCdn + "/med.webp",
            baseCdn + "/hd.avif"
        };

        postsById[pid] = PhotoPost{pid, userId, caption, nowSec, vars, false};
        size_t sIdx = shardForUser(userId);
        auto& gallery = userPhotoShards[sIdx][userId];
        gallery.insert(gallery.begin(), pid); // Keep newest first
        return pid;
    }

    void follow(const string& followerId, const string& followeeId) {
        lock_guard<mutex> lk(mtx);
        if (followerId != followeeId) {
            followingOf[followerId].insert(followeeId);
            followersOf[followeeId].insert(followerId);
        }
    }

    vector<PhotoPost> getUserGallery(const string& userId, size_t limit = 12) const {
        lock_guard<mutex> lk(mtx);
        size_t sIdx = shardForUser(userId);
        vector<PhotoPost> out;
        const auto& shardMap = userPhotoShards[sIdx];
        auto gIt = shardMap.find(userId);
        if (gIt == shardMap.end()) return out;

        for (uint64_t pid : gIt->second) {
            auto pIt = postsById.find(pid);
            if (pIt != postsById.end() && !pIt->second.deleted) {
                out.push_back(pIt->second);
                if (out.size() >= limit) break;
            }
        }
        return out;
    }

    vector<PhotoPost> getFollowingFeed(const string& viewerId, size_t limit = 10) const {
        lock_guard<mutex> lk(mtx);
        vector<uint64_t> postIds;
        auto fIt = followingOf.find(viewerId);
        if (fIt != followingOf.end()) {
            for (const string& author : fIt->second) {
                size_t sIdx = shardForUser(author);
                const auto& shardMap = userPhotoShards[sIdx];
                auto gIt = shardMap.find(author);
                if (gIt != shardMap.end()) {
                    for (uint64_t pid : gIt->second) {
                        postIds.push_back(pid);
                    }
                }
            }
        }
        sort(postIds.begin(), postIds.end(), greater<uint64_t>());

        vector<PhotoPost> feed;
        for (uint64_t pid : postIds) {
            auto pIt = postsById.find(pid);
            if (pIt != postsById.end() && !pIt->second.deleted) {
                feed.push_back(pIt->second);
                if (feed.size() >= limit) break;
            }
        }
        return feed;
    }
};

int main() {
    InstagramService svc(/*shards=*/4);
    svc.follow("u_viewer", "u_creator");

    auto lease = svc.requestUploadSlot("u_creator", 1000, 300);
    bool uploaded = svc.uploadRawObject(lease.mediaId, lease.preSignedToken, "<JPEG_BYTES>", 1010);
    auto postId = svc.publishPhotoPost("u_creator", lease.mediaId, "Sunset in Bengaluru", 1012);

    cout << "Upload ok=" << uploaded << " | Published postId=" << postId.value_or(0) << "\n";
    auto gallery = svc.getUserGallery("u_creator", 5);
    if (!gallery.empty()) {
        cout << "CDN WebP thumbnail URL: " << gallery.front().variants.thumbWebpUrl << "\n";
    }
    auto feed = svc.getFollowingFeed("u_viewer", 5);
    cout << "Viewer feed count: " << feed.size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread instagram_media_feed_lld.cpp -o instagram_media_feed_lld
./instagram_media_feed_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Pre-Signed Upload Lease (`requestUploadSlot` + `uploadRawObject`):** Validates token match and expiration (`nowSec <= expiresAtSec`) before accepting binary image bytes.
- **User-Sharded Gallery (`userPhotoShards[shardForUser(userId)]`):** Isolates user photo lists into per-user buckets across shards so `getUserGallery` only touches one shard.

### Implementation-Focused Follow-Ups
1. **Why generate multiple format URLs (`thumb.webp`, `med.webp`, `hd.avif`) during post creation?**
   - Clients on slower mobile connections or smaller viewports can fetch lightweight WebP/AVIF variants through CDN edges instead of downloading oversized original images.
2. **In `getFollowingFeed`, if a user follows `500` accounts, why would pulling from every followed user's gallery on every read become slow?**
   - Reading from `500` partitions on every feed request multiplies DB/shard lookups; in production, combine bounded timeline caches / hybrid fan-out with top-K per-author limits.
3. **Why check `nowSec > it->second.expiresAtSec` on `uploadRawObject`?**
   - Time-limited upload leases prevent stale/abandoned upload tokens from remaining valid indefinitely.
