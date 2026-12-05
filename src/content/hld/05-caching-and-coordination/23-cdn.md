---
title: "Content Delivery Network (CDN)"
order: 1123
subsection: "HLD Concepts - Caching, Coordination, and Consensus"
tags: [hld, system-design, topic-23]
---

# Content Delivery Network (CDN) — Complete SDE2 Interview Guide

A **CDN** is a globally distributed network of Edge Points of Presence (PoPs) that caches static and dynamic/API content physically close to end users, slashing round-trip latency and offloading 80–95%+ of bandwidth from origin servers.

You should be able to explain:
- How CDN request routing works (**BGP Anycast** vs. **GeoDNS**) and **Edge PoP -> Regional Mid-Tier Shield -> Origin** hierarchy
- **Push CDN vs. Pull CDN** tradeoffs
- Cache invalidation & versioning strategies (**Content-Hashed URLs** like `app.9f8a2b.js` vs. explicit Purge/Surrogate-Key invalidation)
- HTTP caching headers (`Cache-Control: max-age, s-maxage, stale-while-revalidate`, `ETag`, `Vary`)
- Dynamic Site Acceleration (DSA) and Edge Compute (Cloudflare Workers / Lambda@Edge)
- Follow-up questions an interviewer might ask

---

## 1. Multi-Tier CDN Architecture (Edge PoP + Origin Shield)

```text
Users (Bengaluru) ---> [Edge PoP: BLR] --(Miss)--+
                                                 v
Users (Mumbai)    ---> [Edge PoP: BOM] --(Miss)--> [Regional Origin Shield] --(1 Miss)--> [Origin S3 / LB]
```

- **Origin Shield:** An intermediate caching layer between global Edge PoPs and your Origin. Instead of 200 global PoPs all hitting your Origin on a cache miss, they coalesce through one Origin Shield PoP—protecting your Origin from global cache-miss storms.

---

## 2. Push CDN vs. Pull CDN

| Dimension | Pull CDN (Origin Pull) | Push CDN |
| :--- | :--- | :--- |
| **How Content Arrives** | Edge PoP fetches from Origin automatically on first user miss and caches per `Cache-Control` | You upload/push assets directly to CDN storage on deploy/upload |
| **Maintenance** | Minimal; CDN manages cache eviction automatically | You manage uploads, updates, and deletions explicitly |
| **First-Request Latency** | Slightly slower for the very first user in each PoP (cold miss) | Fast immediately for all users |
| **Best Fit** | High-traffic web assets, API responses, streaming video segments (HLS/DASH) | Large static files, firmware/game downloads, rarely-changing media |

---

## 3. Cache Invalidation & HTTP Cache Headers

1. **Content-Hashed Filenames (Best Practice for Static Assets):** Embed the file's SHA-256 hash in its URL (`bundle.a3f91c.js`) and set `Cache-Control: public, max-age=31536000, immutable`. Deploying a new version changes the HTML's script URL—giving instant zero-purge atomic updates!
2. **`s-maxage` vs. `max-age`:** `Cache-Control: public, max-age=60, s-maxage=3600` tells browsers to cache for 60 seconds while allowing shared CDN edges to cache for 1 hour.
3. **`stale-while-revalidate`:** Allows the CDN to serve a slightly expired asset immediately (zero latency penalty) while asynchronously refreshing it from Origin in the background.
4. **Surrogate Keys (Cache Tags):** Tag product pages with `Surrogate-Key: product-42 category-shoes` so updating Product 42 purges every affected CDN URL in milliseconds via tag invalidation.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. How does a CDN speed up *uncacheable* dynamic API requests (Dynamic Site Acceleration)?**
1. **Persistent Warm Connections:** Edge PoPs maintain pre-warmed, multiplexed TLS/HTTP2 connections to the Origin, saving end users 2–3 transoceanic TCP + TLS handshake RTTs.
2. **Optimized Backbone Routing:** Instead of relying on default public internet BGP hops, CDNs route traffic across private/optimized backbone links with lower packet loss.
3. **Edge TLS Termination & Compression:** Handshakes and Brotli compression happen within 10 ms of the user.

**Q2. How do you serve private, user-specific media (e.g., private videos or paid downloads) via a CDN without exposing them publicly?**
Use **Signed URLs** or **Signed Cookies** (HMAC/RSA signature embedding `resourcePath`, `expiresAt`, and optional `clientIp`). The CDN edge verifies the signature and expiration locally in microseconds without calling your Origin auth service.

**Q3. What is the `Vary` HTTP header, and how can misusing it destroy CDN cache hit ratios?**
`Vary: Accept-Encoding` tells the CDN to cache separate variants for `gzip` vs. `br`. However, setting `Vary: User-Agent` creates thousands of fragmented cache keys for every minor browser version, tanking your CDN hit ratio to near zero. Normalize headers at the edge instead.

**Q4. How does adaptive bitrate video streaming (HLS / DASH) leverage CDNs?**
Videos are segmented into tiny 2–6 second immutable `.ts` / `.m4s` chunks at multiple bitrates (`1080p`, `720p`, `480p`) indexed by a manifest playlist (`.m3u8` / `.mpd`). Every video chunk is a plain static HTTP file cached aggressively at CDN edges with 98%+ cache hit ratios.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Origin Shield** | Mid-tier cache coalescing misses from global PoPs before hitting Origin |
| **Content-Hashed URLs** | `app.<hash>.js` + `immutable` eliminates manual cache purges on deploy |
| **`stale-while-revalidate`** | Serves stale copy instantly while refreshing asynchronously in background |
| **Signed URLs** | Edge-verified time-bound tokens protecting private CDN objects |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 32 — Content Delivery Network (CDN)

* **Category:** Caching Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Edge PoPs, Anycast Routing, Push vs Pull CDN, `Cache-Control` & `s-maxage`, Origin Shield & Cache Key Design

---

### [Topic 32] 1. Detailed Explanation

A **Content Delivery Network (CDN)** is a globally distributed network of **Edge Points of Presence (PoPs)** that caches static and cacheable dynamic content closer to end users—reducing **network RTT/latency**, **origin server load**, and **long-haul backbone bandwidth costs**.

#### How a CDN Works in Practice
1. **Anycast DNS / Routing:** Users across the globe resolve the same domain to the **nearest healthy Edge PoP** topologically/geographically.
2. **Cache Hit vs. Cache Miss:**
   * **Edge Hit:** Edge PoP serves the cached object directly (`~5–20 ms` RTT) without contacting your origin.
   * **Edge Miss:** Edge PoP fetches from **Origin Shield** (an optional mid-tier caching layer) or directly from your **Origin** (object store like S3 or web/API origin), caches the response according to cache headers, and returns it to the user.
3. **Pull CDN vs. Push CDN:**
   * **Pull CDN (Most Common):** CDN automatically pulls content from origin on first cache miss and caches it until TTL/eviction.
   * **Push CDN:** Origin proactively uploads large/static assets to CDN storage ahead of time.

---

### [Topic 32] 2. Example with Walkthrough

#### Scenario: Serving Video Segments, Images & JS Bundles Globally
1. A user in **Bengaluru** requests `https://cdn.example.com/assets/app.v14.js`.
2. DNS/Anycast routes the TLS connection to the **Bengaluru Edge PoP**.
3. If `app.v14.js` is cached and fresh (`Cache-Control: public, max-age=31536000, immutable`), the Bengaluru PoP serves it immediately.
4. For **cache-busting** on new deployments, build pipelines emit a **versioned/content-hashed filename** (`app.v15.js`) rather than relying on purging `app.js` across hundreds of global PoPs.

---

### [Topic 32] Interview Patterns & When to Apply
* **Static & Media Assets:** Whenever a design serves **images, videos/HLS/DASH chunks, JS/CSS bundles, downloadable files, or public static pages**, place a **CDN** in front of object storage (`S3`) / origin servers.
* **Cache-Key Hygiene:** Include only meaningful variations in the CDN cache key (`URL + path`, plus normalized query params or `Accept-Encoding` for gzip/brotli)—avoid including unnormalized query strings (`?utm_source=...`) or per-user cookies/headers on public assets, which **fragment the cache** and tank hit rates.

---

### [Topic 32] Tradeoffs
| CDN Aspect | Benefit | Tradeoff / Cost |
| :--- | :--- | :--- |
| **Edge Caching** | Lower latency globally + huge origin offload | Stale content until TTL expires or global purge propagates (`seconds` to minutes) |
| **Origin Shield** | Consolidates cache misses from many PoPs into fewer origin requests | Adds one extra hop on cache misses + modest shield cost |
| **Dynamic / Auth Responses** | Can cache short-TTL or personalized edge responses | Private/user-specific data must use `private`/`no-store` or carefully scoped cache keys to prevent cross-user leaks |

---

### [Topic 32] Interview Follow-Ups & Q&A
1. **Q: Why is *versioned URLs* (`style.a91f3c.css`) preferred over *cache purging* when deploying frontend updates?**
   * **A:** Purging across hundreds of global edge PoPs is eventually consistent and takes time, whereas a new content-hashed URL is an instant **cache miss** that fetches the fresh file immediately while old pages still referencing the prior hash continue working seamlessly.
2. **Q: How does `s-maxage` differ from `max-age` in `Cache-Control`?**
   * **A:** `max-age` applies to all caches (including browser/client caches), whereas `s-maxage` specifically overrides `max-age` for **shared caches** (such as CDNs and reverse proxies)—letting you cache for `10 minutes` on the CDN (`s-maxage=600`) while keeping browser caching short (`max-age=60`).

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Multi-Tier CDN Simulator (Edge PoPs + Origin Shield + Signed URLs + Tag Purge) — SDE2 LLD Implementation

We'll implement a clean **Multi-Tier CDN Edge & Origin Shield Simulator** in C++17 demonstrating:
1. **Hierarchical Pull Caching (`Edge PoP -> Regional Origin Shield -> Origin Server`)** so misses across multiple global PoPs coalesce at the Origin Shield
2. **Signed URL Verification** (time-bound HMAC-style token checking at the Edge without touching Origin)
3. **Surrogate-Key (Cache Tag) Invalidation** purging all cached objects associated with a tag across tiers

---

## 1. Design

```text
Client -> EdgePoP (e.g. BLR / BOM)
            |-- Verifies Signed URL (if protected)
            |-- HIT  -> returns immediately
            +-- MISS -> queries OriginShield
                          |-- HIT  -> returns & populates EdgePoP
                          +-- MISS -> fetches OriginServer -> populates Shield & EdgePoP
```

---

## 2. Complete C++17 Code (`cdn_edge_shield.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct CdnObject {
    string path;
    string content;
    long long ttlSec;
    vector<string> surrogateTags;
};

// ============================================================
// 1. Origin Server
// ============================================================

class OriginServer {
private:
    unordered_map<string, CdnObject> objects;
    size_t originHits = 0;

public:
    void publish(CdnObject obj) {
        objects[obj.path] = move(obj);
    }

    optional<CdnObject> fetch(const string& path) {
        ++originHits;
        auto it = objects.find(path);
        if (it == objects.end()) return nullopt;
        return it->second;
    }

    size_t getOriginHitCount() const { return originHits; }
};

// ============================================================
// 2. Reusable Caching Tier (Used by both Origin Shield & Edge PoPs)
// ============================================================

class CacheTier {
private:
    struct Entry {
        CdnObject obj;
        long long expiresAtSec;
    };

    string tierName;
    unordered_map<string, Entry> entries;
    unordered_map<string, unordered_set<string>> tagToPaths;

public:
    explicit CacheTier(string name) : tierName(move(name)) {}

    optional<CdnObject> get(const string& path, long long nowSec) {
        auto it = entries.find(path);
        if (it == entries.end()) return nullopt;
        if (nowSec >= it->second.expiresAtSec) {
            entries.erase(it);
            return nullopt;
        }
        return it->second.obj;
    }

    void put(const CdnObject& obj, long long nowSec) {
        entries[obj.path] = Entry{obj, nowSec + obj.ttlSec};
        for (const auto& tag : obj.surrogateTags) {
            tagToPaths[tag].insert(obj.path);
        }
    }

    size_t purgeByTag(const string& tag) {
        auto it = tagToPaths.find(tag);
        if (it == tagToPaths.end()) return 0;
        size_t removed = 0;
        for (const auto& path : it->second) {
            removed += entries.erase(path);
        }
        tagToPaths.erase(it);
        return removed;
    }

    const string& name() const { return tierName; }
};

// ============================================================
// 3. Edge PoP with Signed URL Validation & Shield Fallback
// ============================================================

class EdgePop {
private:
    CacheTier edgeCache;
    CacheTier& originShield;
    OriginServer& origin;
    string signingSecret;

    static uint64_t hashToken(const string& s) {
        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : s) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        return h;
    }

public:
    EdgePop(string popName, CacheTier& shield, OriginServer& orig, string secret)
        : edgeCache(move(popName)), originShield(shield), origin(orig), signingSecret(move(secret)) {}

    string generateSignedToken(const string& path, long long expiresAtSec) const {
        return to_string(hashToken(signingSecret + "|" + path + "|" + to_string(expiresAtSec)));
    }

    bool verifySignedUrl(const string& path, long long expiresAtSec,
                         const string& token, long long nowSec) const {
        if (nowSec > expiresAtSec) return false;
        return generateSignedToken(path, expiresAtSec) == token;
    }

    pair<string, optional<string>> serve(const string& path, long long nowSec) {
        // 1. Edge PoP Cache Lookup
        if (auto hit = edgeCache.get(path, nowSec)) {
            return {"EDGE_HIT(" + edgeCache.name() + ")", hit->content};
        }

        // 2. Origin Shield Lookup
        if (auto shieldHit = originShield.get(path, nowSec)) {
            edgeCache.put(*shieldHit, nowSec);
            return {"SHIELD_HIT(" + originShield.name() + ")", shieldHit->content};
        }

        // 3. Origin Pull
        auto origObj = origin.fetch(path);
        if (!origObj) {
            return {"404_NOT_FOUND", nullopt};
        }
        originShield.put(*origObj, nowSec);
        edgeCache.put(*origObj, nowSec);
        return {"ORIGIN_MISS", origObj->content};
    }

    size_t purgeTag(const string& tag) {
        return edgeCache.purgeByTag(tag);
    }
};

int main() {
    OriginServer origin;
    origin.publish(CdnObject{"/catalog/item-42.json", "{\"price\":999}", 300, {"item-42", "electronics"}});

    CacheTier indiaShield("Shield-AP-South");
    EdgePop popBlr("Edge-BLR", indiaShield, origin, "cdn-secret-key");
    EdgePop popBom("Edge-BOM", indiaShield, origin, "cdn-secret-key");

    // 1. First user in Bengaluru misses Edge-BLR & Shield -> hits Origin once
    auto [status1, body1] = popBlr.serve("/catalog/item-42.json", 100);
    cout << "BLR Req 1: " << status1 << " -> " << body1.value_or("") << "\n";

    // 2. First user in Mumbai misses Edge-BOM, but HITS Origin Shield -> Origin NOT touched!
    auto [status2, body2] = popBom.serve("/catalog/item-42.json", 105);
    cout << "BOM Req 1: " << status2 << " -> " << body2.value_or("") << "\n";
    cout << "Total Origin fetches across both PoPs: " << origin.getOriginHitCount() << "\n\n";

    // 3. Surrogate-Key purge invalidates item-42 across PoPs and Shield
    popBlr.purgeTag("item-42");
    popBom.purgeTag("item-42");
    indiaShield.purgeByTag("item-42");

    auto [status3, _] = popBlr.serve("/catalog/item-42.json", 110);
    cout << "BLR after tag purge: " << status3 << " (Origin fetches=" << origin.getOriginHitCount() << ")\n";

    // 4. Signed URL verification at the edge
    string sig = popBlr.generateSignedToken("/vip/video.m3u8", 500);
    cout << "Signed URL valid at t=450: " << popBlr.verifySignedUrl("/vip/video.m3u8", 500, sig, 450) << "\n";
    cout << "Signed URL valid at t=550: " << popBlr.verifySignedUrl("/vip/video.m3u8", 500, sig, 550) << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 cdn_edge_shield.cpp -o cdn_edge_shield
./cdn_edge_shield
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Origin Shield Coalescing:** When `Edge-BLR` fetches `/catalog/item-42.json`, it populates both `Edge-BLR` and `Shield-AP-South`. When `Edge-BOM` subsequently misses locally, it hits `Shield-AP-South` without hitting `OriginServer`.
- **Surrogate Tag Invalidation:** Reverse-indexing `tagToPaths` enables $O(1)$ lookup of all URLs tagged with `"item-42"` for instant purging.
Topic 24: Distributed Locking & Fencing Tokens
