---
title: "Q2: Design a Pastebin Service"
order: 1302
subsection: "HLD Examples - Core Services and Storage"
tags: [hld, system-design, example, q02]
---

# Q2: Design a Pastebin Service — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A Pastebin service lets users upload text payloads (e.g., logs, code snippets, JSON/configs up to `1 MB`) and receive a unique, shareable URL with optional expiration (TTL) and access controls. The roadmap specifies `10M` pastes/day and `100M` views/day (`~10:1` read/write ratio).

In interviews, Q2 tests whether you separate **large unstructured text blobs from small structured metadata**, design a **read-heavy caching and TTL expiration model**, and defend against **spam, abuse, and traffic bursts**.

---

## 2. Clarifying Questions to Ask First
Ask focused clarifying questions before locking your architecture:
1. **Payload Limits & Formats:** What is the maximum paste size (e.g., `1 MB` default), and is syntax highlighting or diff rendering done client-side or server-side?
2. **Auth & Visibility:** Are anonymous pastes allowed, and do pastes support `public`, `unlisted` (link-only), or `private`/password-protected modes?
3. **Expiration Policy:** Is there a default TTL (e.g., 24 hours / 7 days / 30 days) or never-expire option, and do expired pastes return `404` or `410 Gone`?
4. **Abuse & Security:** How should we mitigate spam bots, credential/secret dumps, and malicious payloads?
5. **Consistency & Latency:** Is eventual consistency across regions acceptable for newly created pastes, and what are our p99 read/write latency targets?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `10M` pastes/day and `100M` views/day:
- **Write QPS:** `10,000,000 / 86,400 s` $\approx 115.7\text{ writes/sec}$ (`~350–500` peak QPS during bursts).
- **Read QPS:** `100,000,000 / 86,400 s` $\approx 1,157.4\text{ reads/sec}$ (`~3,500–5,000` peak QPS).
- **Storage Growth:**
  - Suppose average paste size is `10 KB` (some `1 KB`, some up to `1 MB`).
  - Daily raw blob volume: `10M * 10 KB` $\approx 100\text{ GB/day}$ (`~36.5 TB/year` raw before TTL deletes/compaction and replication).
  - Metadata row size (`~250 bytes`: `paste_id`, `blob_uri`, `created_at`, `expires_at`, `owner_id`, `visibility`, `content_hash`): `10M * 250 B` $\approx 2.5\text{ GB/day}$.
- **Cache Footprint:** If `20%` of daily views (`20M` views/day) hit a hot working set of `2M` pastes averaging `10 KB`, hot payload data is `~20 GB` (plus metadata/overhead, ~`30–40 GB` Redis/Memcached pool).

---

## 4. API Design & Data Model

### REST APIs
- **Create Paste:** `POST /api/v1/pastes`
  - Request: `{"title": "k8s-crash.log", "content": "...", "ttl_seconds": 86400, "visibility": "unlisted", "syntax": "text"}`
  - Response (`201 Created`): `{"paste_id": "8xK2mPq", "url": "https://paste.example.com/8xK2mPq", "expires_at": "2026-12-03T16:19:00Z"}`
- **Fetch Paste:** `GET /api/v1/pastes/{paste_id}` (or `GET /{paste_id}/raw` for raw text)
  - Response (`200 OK`): Metadata + text content (or `302` to pre-signed blob/CDN URL for large blobs), or `404`/`410` if missing/expired.

### Data Model
- **Metadata Store (NoSQL — DynamoDB / Cassandra or Sharded KV/SQL):**
  - Partition Key: `paste_id` (8-char Base62 or random cryptographically unguessable token for unlisted pastes)
  - Attributes: `blob_key` (e.g., `s3://pastes-prod/2026/12/02/8xK2mPq.txt`), `size_bytes`, `created_at`, `expires_at`, `visibility`, `is_flagged`, `owner_id`
- **Blob Store (Object Storage — S3 / GCS / MinIO):**
  - Stores raw UTF-8 text blobs (optionally gzip-compressed for text payloads to cut storage & transfer cost by `60–80%`).

---

## 5. High-Level Architecture & Real-World Engineering Patterns

```text
                       +-------------------------------+
                       | Clients (Web / CLI / Mobile)  |
                       +---------------+---------------+
                                       |
                        [API Gateway + Rate Limiter]
                        /                          \
     POST /api/v1/pastes                            GET /api/v1/pastes/{id}
           |                                                 |
           v                                                 v
 [Paste Write Service]                             [Paste Read Service]
     |            \                                   |            \
     |             v                                  v             v
     v       [Blob Store (S3)]                 [Redis/Memcached] [Blob Store]
[Metadata DB]  +-[Async Scan Queue]                                (on miss)
```

### Real-World Examples & Industry Engineering Patterns
- **Paste Services & Code/Log Bin Platforms (Pastebin, GitHub Gist, Hastebin/dpaste style architectures):** Separate small indexable metadata from large text payloads so primary database nodes never bloat with multi-hundred-KB/1 MB text columns.
- **Text Compression & Deduplication:** Text files compress heavily with `gzip` or `zstd` before writing to object storage; storing a `content_sha256` hash also lets you detect identical/spam payloads or skip redundant writes when appropriate.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Blob & Metadata:** *"Text blobs up to 1 MB don't belong in the primary transactional metadata table; I'll store metadata in a fast key-value/NoSQL store keyed by `paste_id` and store the text payload in object storage (S3) with optional compression."*
2. **Optimize for Read-Heavy Cache Hits:** *"With 10:1 reads over writes, I'll place a distributed cache (Redis/Memcached) in front of metadata/blobs using cache-aside and lazy + TTL-based expiration."*
3. **Address Abuse Upfront:** *"Public paste endpoints are prime targets for spam and scraping, so I'll enforce IP/token rate limiting at the edge, cap payload sizes, and run async moderation/malware checks off the critical write path."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Where do you store large text payloads vs. metadata, and why?
Store **metadata** (`paste_id`, `blob_key`, `expires_at`, `created_at`, `visibility`, `status`) in a low-latency distributed DB (DynamoDB, Cassandra, or sharded PostgreSQL) for fast lookups and TTL/status queries, and store **raw text blobs** in **Object Storage (S3/GCS)**. Keeping large text out of the metadata DB keeps indexes compact, improves buffer/cache efficiency, and avoids expensive row rewrites.

### Follow-Up 2: How do you handle malicious content, spam pastes, or secret leaks?
- **Edge Rate Limiting:** Rate-limit `POST /api/v1/pastes` per IP, API key, and user ID (e.g., token bucket / sliding window) to stop automated paste floods.
- **Asynchronous Moderation & Scanning Queue:** Publish newly created `paste_id` events to a message queue/stream so async workers scan for spam links, phishing patterns, secrets/API keys, or malware signatures without slowing down user paste creation.
- **Kill-Switch / Flagging:** Set `is_flagged = true` in metadata and purge/invalidate cache keys immediately so abusive pastes are hidden fast.

### Follow-Up 3: How do you handle high concurrent reads on viral or trending pastes?
Put a **read-through / cache-aside distributed memory cache (Memcached or Redis)** in front of metadata and blob fetches. For very hot pastes, cache the rendered/compressed payload with a TTL aligned to `min(defaultCacheTtl, remainingPasteTtl)` and use request coalescing (singleflight) on cache misses so concurrent readers don't stampede object storage.

### Follow-Up 4: How should expiration work when a user sets a custom TTL?
Store `expires_at` on the metadata record. On read (`GET /{paste_id}`), check `now >= expires_at`: if expired, return `404`/`410` and evict from cache (lazy cleanup). In parallel, run background expiration workers or use database/object-storage TTL/lifecycle rules to reclaim disk/storage space asynchronously without blocking live reads.

<!-- HLD_CODE_TAB -->

# Q2: C++17 LLD Implementation & Interview Follow-Ups — Pastebin Service

## 1. LLD Design Overview
This C++17 implementation models a thread-safe **Pastebin Service** split into:
- `BlobStorage`: Simulates object storage (`blobKey -> raw text payload`) with payload size validation (`maxBytes`).
- `MetadataStore`: Stores paste metadata (`pasteId`, `blobKey`, `expiresAtSec`, `flagged`, `views`).
- `PastebinService`: Coordinates creation, per-caller rate limiting, cache-aside reads, lazy TTL expiration, and moderation flagging.

---

## 2. Complete C++17 Code (`pastebin_service_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct PasteMeta {
    string pasteId;
    string blobKey;
    size_t sizeBytes;
    long long createdAtSec;
    long long expiresAtSec; // -1 = never expires
    bool flagged = false;
    uint64_t viewCount = 0;
};

class BlobStore {
private:
    unordered_map<string, string> blobs;

public:
    void putBlob(const string& key, const string& content) {
        blobs[key] = content;
    }

    optional<string> getBlob(const string& key) const {
        auto it = blobs.find(key);
        if (it == blobs.end()) return nullopt;
        return it->second;
    }

    void deleteBlob(const string& key) {
        blobs.erase(key);
    }
};

class PastebinService {
private:
    mutable mutex mtx;
    size_t maxPayloadBytes;
    uint64_t idSeq = 10000;

    BlobStore blobStore;
    unordered_map<string, PasteMeta> metadataDb;
    unordered_map<string, string> contentCache; // pasteId -> cached content
    unordered_map<string, vector<long long>> clientWriteTimestamps; // rate limit log
    size_t maxWritesPerWindow;
    long long rateWindowSec;

    bool allowWrite(const string& clientId, long long nowSec) {
        auto& tsList = clientWriteTimestamps[clientId];
        vector<long long> active;
        for (long long t : tsList) {
            if ((nowSec - t) < rateWindowSec) {
                active.push_back(t);
            }
        }
        if (active.size() >= maxWritesPerWindow) {
            tsList = move(active);
            return false;
        }
        active.push_back(nowSec);
        tsList = move(active);
        return true;
    }

public:
    PastebinService(size_t maxBytes = 1048576,
                    size_t maxWrites = 5,
                    long long windowSec = 60)
        : maxPayloadBytes(maxBytes),
          maxWritesPerWindow(maxWrites),
          rateWindowSec(windowSec) {}

    optional<string> createPaste(const string& clientId, const string& content,
                                 long long nowSec, long long ttlSec = 86400) {
        if (content.size() > maxPayloadBytes) {
            throw invalid_argument("Payload exceeds max allowed size");
        }
        lock_guard<mutex> lk(mtx);
        if (!allowWrite(clientId, nowSec)) {
            return nullopt; // Rate limited (HTTP 429)
        }

        string pasteId = "p_" + to_string(++idSeq);
        string blobKey = "blobs/" + pasteId + ".txt";
        long long exp = (ttlSec > 0) ? (nowSec + ttlSec) : -1;

        blobStore.putBlob(blobKey, content);
        metadataDb[pasteId] = PasteMeta{
            pasteId, blobKey, content.size(), nowSec, exp, false, 0
        };
        contentCache[pasteId] = content;
        return pasteId;
    }

    optional<string> getPaste(const string& pasteId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto mIt = metadataDb.find(pasteId);
        if (mIt == metadataDb.end()) return nullopt;

        PasteMeta& meta = mIt->second;
        if (meta.flagged) return nullopt;

        if (meta.expiresAtSec != -1 && nowSec >= meta.expiresAtSec) {
            metadataDb.erase(mIt);
            contentCache.erase(pasteId);
            blobStore.deleteBlob(meta.blobKey);
            return nullopt;
        }

        meta.viewCount++;
        auto cIt = contentCache.find(pasteId);
        if (cIt != contentCache.end()) {
            return cIt->second;
        }

        auto raw = blobStore.getBlob(meta.blobKey);
        if (!raw.has_value()) return nullopt;
        contentCache[pasteId] = *raw;
        return raw;
    }

    void flagPaste(const string& pasteId) {
        lock_guard<mutex> lk(mtx);
        auto mIt = metadataDb.find(pasteId);
        if (mIt != metadataDb.end()) {
            mIt->second.flagged = true;
        }
        contentCache.erase(pasteId);
    }

    uint64_t getViews(const string& pasteId) const {
        lock_guard<mutex> lk(mtx);
        auto mIt = metadataDb.find(pasteId);
        return (mIt == metadataDb.end()) ? 0 : mIt->second.viewCount;
    }
};

int main() {
    PastebinService svc(/*maxBytes=*/1048576, /*maxWrites=*/2, /*windowSec=*/60);

    auto id1 = svc.createPaste("ip:1.2.3.4", "int main() { return 0; }", 1000, 300);
    auto id2 = svc.createPaste("ip:1.2.3.4", "SELECT * FROM users;", 1005, 300);
    auto id3 = svc.createPaste("ip:1.2.3.4", "spam paste", 1010, 300); // Exceeds 2/60s limit

    cout << "Created paste 1: " << id1.value_or("BLOCKED") << "\n";
    cout << "Created paste 2: " << id2.value_or("BLOCKED") << "\n";
    cout << "Created paste 3 (rate-limited): " << id3.value_or("429_RATE_LIMITED") << "\n";

    auto body1 = svc.getPaste(*id1, 1020);
    cout << "Read paste 1: " << body1.value_or("NOT_FOUND")
         << " (views=" << svc.getViews(*id1) << ")\n";

    // Moderation flags paste 2 -> immediately blocked & evicted from cache
    svc.flagPaste(*id2);
    cout << "Read flagged paste 2: " << (svc.getPaste(*id2, 1025).has_value() ? "VISIBLE" : "HIDDEN") << "\n";

    // Paste 1 expires at t=1300 (1000 + 300)
    cout << "Read paste 1 after TTL (t=1300): "
         << (svc.getPaste(*id1, 1300).has_value() ? "VISIBLE" : "EXPIRED") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread pastebin_service_lld.cpp -o pastebin_service_lld
./pastebin_service_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Metadata vs. Blob Separation:** `PasteMeta` holds small indexing/lifecycle attributes while `BlobStore` holds the actual text payload keyed by `blobKey`.
- **Immediate Moderation Invalidation:** `flagPaste()` marks `flagged = true` in metadata and erases `pasteId` from `contentCache` so abusive content stops serving immediately.

### Implementation-Focused Follow-Ups
1. **In `createPaste`, if `blobStore.putBlob` succeeds but a crash happens before `metadataDb` records it, what happens?**
   - An orphaned blob sits in object storage without a metadata pointer; periodic garbage collection comparing referenced `blobKey`s against object storage prefixes (or writing a pending record first) cleans up orphans safely.
2. **How would you prevent `clientWriteTimestamps` from growing unboundedly for millions of distinct IPs?**
   - Store a compact fixed-size counter/bucket per key in a TTL-backed cache (like Redis) rather than a `vector<long long>` per IP in process memory.
3. **Why check `meta.expiresAtSec` inside `getPaste` even if the item is present in `contentCache`?**
   - Cache entries can outlive or drift slightly from authoritative metadata expiration; checking `meta.expiresAtSec` guarantees a paste is never served past its declared TTL.
