---
title: "Q1: Design a URL Shortener (TinyURL)"
order: 1301
subsection: "HLD Examples - Core Services and Storage"
tags: [hld, system-design, example, q01]
---

# Q1: Design a URL Shortener (TinyURL) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A URL shortener takes a long URL (often with query parameters, UTM tags, or deep paths) and generates a compact, globally unique short alias (typically a 7-character Base62 string like `https://sho.rt/aB9xK2p`). When a client requests the short URL, the service resolves it and redirects the client to the target destination with ultra-low latency (`< 50 ms`).

In interviews for **Google, Meta, Amazon**, etc., Q1 tests whether you can avoid over-engineering trivial problems while still handling **high read fan-out, key generation without collisions, hot-key spikes, 301 vs. 302 semantics, and TTL expiration**.

---

## 2. Clarifying Questions to Ask First
Before drawing boxes, ask targeted questions to lock scope:
1. **Aliases & Customization:** Do users only get system-generated 7-character aliases, or can they supply custom aliases (`POST /urls` with `custom_alias`)?
2. **Expiration & Mutability:** Do links have a default TTL, custom expiration timestamps, or never expire? Can an existing short URL's destination be edited or deactivated?
3. **Analytics & Telemetry:** Do we need real-time click counts, referrer/user-agent/geo breakdowns, or coarse aggregate counts?
4. **Consistency vs. Availability:** Since redirects are read-heavy and tolerating a brief replication lag on a newly created link is usually fine, do we prioritize **high availability and low latency** over strict cross-region read-after-write consistency?
5. **Security & Abuse:** Should we block malicious/phishing domains, enforce per-user/IP creation rate limits, and prevent sequential ID scraping?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `100M` new URLs/day and a `10:1` read/write ratio:
- **Write QPS:** `100,000,000 / 86,400 s` $\approx 1,157\text{ writes/sec}$ (`~3,500` peak QPS at `3x` burst).
- **Read QPS:** `10 * 1,157` $\approx 11,574\text{ reads/sec}$ (`~35,000` peak QPS; `~1B` redirects/day).
- **Key Space (7-char Base62):** `62^7` $\approx 3.52\text{ trillion}$ unique codes (`62^6` $\approx 56.8\text{ billion}$, which is already huge, and 7 chars gives abundant headroom).
- **Storage Growth (5 Years):**
  - Assume `~500 bytes` average record size (short code, long URL, user/tenant ID, created/expiry timestamps, flags).
  - Daily new raw data: `100M * 500 B` $\approx 50\text{ GB/day}$.
  - 5-year raw storage: `50 GB * 365 * 5` $\approx 91.25\text{ TB}$ (plus indexes and replication overhead).
- **Cache Sizing (80/20 Pareto Rule):** If `20%` of daily reads (`200M` reads/day) hit a hot working set of, say, `10M` active URLs at `~500 bytes` each $\approx 5\text{ GB}$ of hot payload data (plus Redis memory overhead/replication, ~`15–30 GB` across a small shard cluster).

---

## 4. API Design & Data Model

### REST APIs
- **Create Short URL:** `POST /api/v1/urls`
  - Request: `{"long_url": "https://example.com/very/long/path?utm_source=spring", "custom_alias": "opt123", "ttl_seconds": 864000}`
  - Response (`201 Created`): `{"short_url": "https://sho.rt/opt123", "expires_at": "2027-01-01T00:00:00Z"}`
- **Redirect:** `GET /{short_code}`
  - Response: `302 Found` (or `301 Moved Permanently`) with `Location: <long_url>` and `Cache-Control` headers.

### Data Model
- **Primary Mapping Table (`url_mappings`):**
  - Partition/Primary Key: `short_code` (`VARCHAR(16)` / `PK`)
  - Columns: `long_url` (`TEXT`), `created_at` (`TIMESTAMP`), `expires_at` (`TIMESTAMP NULL`), `owner_id` (`VARCHAR`), `is_active` (`BOOL`), `redirect_type` (`SMALLINT`)
- **Optional Analytics Event Stream:** Emit `(short_code, timestamp, country, device, referer)` asynchronously to a message log (e.g., Kafka) rather than synchronously updating a hot DB row on every single click.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
                +-----------------------------------+
                |   Clients (Web / Mobile / API)    |
                +-----------------+-----------------+
                                  |
                 +----------------+----------------+
                 v                                 v
      [Edge CDN / WAF / Rate Limit]       [Redirect Fleet (Stateless)]
                 |                                 |
      POST /api/v1/urls                  +---------+---------+
                 v                     v                   v
     [Shortener Write Service]   [Redis L2 Cache]   [Primary / Read DB]
          |           |                ^                   ^
          v           v                |                   |
    [KGS Range]  [DB Primary] ---(populate on miss)--------+
     Allocator
```

### Real-World Examples & Industry Patterns
- **Bitly & TinyURL Style Systems:** Pair a fast in-memory/Redis cache layer with durable key-value/relational storage and asynchronous click-stream pipelines so redirect p99 stays low even during viral traffic spikes.
- **High-Throughput ID Generation:** Inspired by Twitter Snowflake IDs and range-allocation Key Generation Services (KGS), pre-allocating blocks (e.g., `1,000,000` IDs per lease in DB/ZooKeeper/etcd) lets stateless app workers encode IDs locally in **Base62** (`0-9`, `a-z`, `A-Z`) with zero lock contention per request and zero hash-collision loops.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
When asked *"Walk me through your design and key choices"*, structure your answer cleanly:
1. **Start with workload shape:** *"Because redirects outnumber writes by ~10x and must stay under 50 ms, I'll optimize the read path with a cache-aside layer in front of a `short_code`-keyed store while keeping writes non-blocking."*
2. **Explain ID generation:** *"Instead of hashing a long URL and checking for collisions on every write—where two distinct long URLs could collide or the same long URL might need distinct links—I'll use a range-based Key Generation Service with Base62 encoding so each issued code is unique by construction."*
3. **State consistency & failure stance:** *"If a newly created short URL takes a few milliseconds to propagate across read replicas or caches, that's acceptable for high availability; if a KGS instance crashes, at most its unissued pre-allocated ID block is skipped, leaving tiny harmless gaps in Base62 strings."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent hash collisions with MD5/SHA-256 + Base62?
If you hash `long_url` with MD5/SHA-256 and take the first 7 Base62 characters, truncation creates collision risk, and salting the same `long_url` can produce multiple short codes. **Best practice:** Use a **Key Generation Service (KGS)** (or distributed atomic sequence/Snowflake ID) that hands out unique integers—for instance, allocating IDs from `100,000,000` upward so 7-character Base62 codes have a uniform length and zero collision checks on the hot write path. If custom aliases are allowed, validate uniqueness against a `short_code` unique index/constraint.

### Follow-Up 2: How do you handle a viral short link getting 100k+ requests/sec?
A single Redis key (`url:{code}`) can become a hot key if a popular creator shares a link:
- **Edge CDN caching:** Cache `301`/`302` or edge-resolved redirects at CDN PoPs when appropriate.
- **Local in-process L1 cache + short TTL (e.g., 2–5s):** Absorbs bursty reads inside app memory without hammering one Redis shard.
- **Hot-key replication / key salting:** Replicate hot keys across `N` suffixed keys (`url:{code}#0` .. `url:{code}#{N-1}`) if a single Redis shard hits network/CPU limits.
- **Singleflight coalescing:** Coalesce concurrent cache misses for the same key so only one worker queries the DB on a miss.

### Follow-Up 3: Why choose `302 Found` vs. `301 Moved Permanently`?
- **`301 Moved Permanently`:** Tells browsers/proxies to permanently cache the mapping locally. Subsequent visits by that browser go straight to the target URL without hitting your redirect servers—cutting your server load/cost, **but making click analytics incomplete and preventing instant link updates/revocation**.
- **`302 Found` (or `307 Temporary Redirect`):** Instructs clients to keep asking your service for the redirect target, preserving **accurate click telemetry** and allowing you to change destinations or expire links dynamically.

### Follow-Up 4: How do you expire old links without running expensive full-table scans?
Never run `SELECT * FROM urls WHERE expires_at < NOW()` across hundreds of millions of rows unindexed. Instead:
1. **Lazy check on read:** Check `now >= expires_at` when resolving `short_code` and return `404`/`410` (evicting from cache).
2. **Indexed / time-bucketed background sweep:** Partition or index by `expires_at` and run batched background deletion/archival jobs during off-peak windows (or rely on DB/storage native TTL where supported).

<!-- HLD_CODE_TAB -->

# Q1: C++17 LLD Implementation & Interview Follow-Ups — URL Shortener

## 1. LLD Design Overview
This C++17 implementation models a thread-safe **URL Shortener** containing:
- `RangeKeyGenerator`: Allocates disjoint ID ranges (`[startId, endId]`) to simulate a KGS block lease and encodes IDs in **Base62**.
- `UrlShortenerEngine`: Handles `shorten` (with optional custom alias, TTL, and `301`/`302` flag) and `resolve` (with lazy TTL expiration, cache lookup, and click tracking).

---

## 2. Complete C++17 Code (`url_shortener_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>

using namespace std;

class Base62 {
public:
    static constexpr const char* ALPHABET =
        "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

    static string encode(uint64_t value) {
        if (value == 0) return string(1, ALPHABET[0]);
        string encoded;
        while (value > 0) {
            encoded.push_back(ALPHABET[value % 62]);
            value /= 62;
        }
        reverse(encoded.begin(), encoded.end());
        return encoded;
    }
};

// Simulates a KGS allocating non-overlapping ID blocks to avoid collision checks
class BlockKeyGenerator {
private:
    mutex mtx;
    uint64_t nextBlockStart;
    uint64_t blockSize;

public:
    explicit BlockKeyGenerator(uint64_t initialId = 1000000000ULL, uint64_t leaseSize = 1000)
        : nextBlockStart(initialId), blockSize(leaseSize) {}

    pair<uint64_t, uint64_t> leaseBlock() {
        lock_guard<mutex> lk(mtx);
        uint64_t start = nextBlockStart;
        uint64_t end = start + blockSize - 1;
        nextBlockStart += blockSize;
        return {start, end};
    }
};

struct ShortUrlEntry {
    string longUrl;
    long long createdAtSec;
    long long expiresAtSec; // -1 means no expiration
    bool isPermanent301;
    uint64_t clickCount = 0;
};

class UrlShortener {
private:
    mutable mutex mtx;
    BlockKeyGenerator kgs;
    uint64_t localCursor = 0;
    uint64_t localBlockEnd = 0;
    bool hasLocalBlock = false;

    unordered_map<string, ShortUrlEntry> primaryDb;
    unordered_map<string, string> readCache; // shortCode -> longUrl

    uint64_t nextUniqueId() {
        if (!hasLocalBlock || localCursor > localBlockEnd) {
            auto [start, end] = kgs.leaseBlock();
            localCursor = start;
            localBlockEnd = end;
            hasLocalBlock = true;
        }
        return localCursor++;
    }

public:
    string createShortUrl(const string& longUrl, long long nowSec,
                          long long ttlSec = -1, const string& customAlias = "",
                          bool permanentRedirect = false) {
        if (longUrl.empty()) {
            throw invalid_argument("longUrl must not be empty");
        }

        lock_guard<mutex> lk(mtx);
        string code;
        if (!customAlias.empty()) {
            if (primaryDb.count(customAlias)) {
                throw runtime_error("Custom alias already exists: " + customAlias);
            }
            code = customAlias;
        } else {
            code = Base62::encode(nextUniqueId());
        }

        long long expiry = (ttlSec > 0) ? (nowSec + ttlSec) : -1;
        primaryDb[code] = ShortUrlEntry{longUrl, nowSec, expiry, permanentRedirect, 0};
        readCache[code] = longUrl;
        return code;
    }

    // Returns {httpStatusCode, longUrl} or nullopt if missing/expired
    optional<pair<int, string>> resolveUrl(const string& code, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = primaryDb.find(code);
        if (it == primaryDb.end()) {
            return nullopt;
        }

        if (it->second.expiresAtSec != -1 && nowSec >= it->second.expiresAtSec) {
            primaryDb.erase(it);
            readCache.erase(code);
            return nullopt;
        }

        it->second.clickCount++;
        string targetUrl;
        auto cIt = readCache.find(code);
        if (cIt != readCache.end()) {
            targetUrl = cIt->second;
        } else {
            targetUrl = it->second.longUrl;
            readCache[code] = targetUrl;
        }

        int status = it->second.isPermanent301 ? 301 : 302;
        return make_pair(status, targetUrl);
    }

    uint64_t clicksFor(const string& code) const {
        lock_guard<mutex> lk(mtx);
        auto it = primaryDb.find(code);
        return (it == primaryDb.end()) ? 0 : it->second.clickCount;
    }
};

int main() {
    UrlShortener service;

    string s1 = service.createShortUrl("[https://cloud.google.com/architecture](https://cloud.google.com/architecture)", 1000, 600, "", false);
    string s2 = service.createShortUrl("[https://example.com/custom-promo](https://example.com/custom-promo)", 1000, -1, "promo26", true);

    auto r1 = service.resolveUrl(s1, 1050);
    auto r2 = service.resolveUrl(s2, 1050);
    cout << "Resolved " << s1 << " -> " << r1->first << " " << r1->second << "\n";
    cout << "Resolved " << s2 << " -> " << r2->first << " " << r2->second << "\n";

    // After 600s TTL (at t=1600), s1 expires lazily on resolve
    auto r1Expired = service.resolveUrl(s1, 1600);
    cout << "Resolved " << s1 << " at t=1600: "
         << (r1Expired.has_value() ? "FOUND" : "EXPIRED/NOT_FOUND") << "\n";
    cout << "Total clicks on " << s1 << ": " << service.clicksFor(s1) << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread url_shortener_lld.cpp -o url_shortener_lld
./url_shortener_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`BlockKeyGenerator`:** Leases contiguous numeric ranges (`[start, end]`) so `nextUniqueId()` can serve most IDs locally without hitting a shared counter on every write. If a node crashes mid-block, remaining IDs in that block are simply abandoned—safe and gap-tolerant.
- **Lazy Expiration in `resolveUrl`:** Checks `nowSec >= expiresAtSec` on lookup and removes expired entries from both `primaryDb` and `readCache`.

### Implementation-Focused Follow-Ups
1. **How would you make `UrlShortener` scale across multiple app instances without locking a single global `mutex` on every `resolveUrl`?**
   - Partition `primaryDb` by `short_code` across shards/threads, use `std::shared_mutex` (reader-writer lock) for cache reads vs. writes, and decouple click counting into an atomic per-key counter or async ring buffer instead of mutating `ShortUrlEntry` under the main read lock.
2. **What happens if `readCache` is evicted or restarted—how do you prevent a cache stampede on popular links?**
   - Use **Singleflight** request coalescing per `short_code` on cache misses and keep a short-TTL local cache in front of distributed Redis.
3. **Why did `createShortUrl` reject duplicate `customAlias` strings even though generated Base62 codes don't collide?**
   - Generated IDs come from disjoint numeric blocks encoded bijectively into Base62, whereas user-supplied custom aliases live in the same `short_code` namespace and must be checked for uniqueness.
