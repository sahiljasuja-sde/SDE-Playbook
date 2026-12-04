---
title: "Q28: Design a Distributed Web Crawler"
order: 1328
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q28]
---

# Q28: Design a Distributed Web Crawler — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed web crawler discovers, fetches, parses, deduplicates, and indexes billions of web pages continuously across the internet while respecting per-host **politeness delays (`robots.txt` & crawl rate limits)**, avoiding duplicate visits (**URL frontier & content deduplication**), and handling **spider traps / infinite URLs / unresponsive servers**.

In Tier-1 interviews, Q28 tests **politeness & frontier queue architecture (host queues + priority/recrawl queues)**, **large-scale URL deduplication (Bloom filters / sharded seen-URL sets) & near-duplicate content detection (SimHash / MinHash)**, **distributed DNS resolution caching & fetcher worker scaling**, and **resilience against spider traps and DNS/network failures**.

---

## 2. Clarifying Questions to Ask First
1. **Scale & Recrawl Cadence:** How many total pages/URLs do we crawl, what is target pages/sec throughput, and how often are pages recrawled (freshness vs. breadth)?
2. **Politeness & Scope:** Must we parse and honor `robots.txt` and per-domain rate limits (e.g., max `1 req / 2–5s` per host), and are there domain allowlists/blocklists?
3. **Deduplication & Traps:** How do we handle URL normalization/canonicalization, near-duplicate pages, and infinite calendar/pagination spider traps?
4. **Output / Downstream:** Are fetched HTML/text and extracted links written to object storage + Kafka for downstream search indexing / analytics?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a crawler fetches `1 billion` pages/day (`~11,574` avg pages/sec; `~25,000–30,000` peak pages/sec):
- **Raw Content Volume:** At `~50 KB` average fetched/compressed page size, `1B` pages/day $\approx 50\text{ TB/day}$ (`~18.2 PB/year`)—requiring scalable object storage + lifecycle/compression policies.
- **Seen-URL Set Sizing:** If tracking `10 billion` discovered URLs at `~32 bytes` per URL/hash (`10B * 32 B` $\approx 320\text{ GB}$), a sharded in-memory/KV URL registry (or a Bloom filter pre-check backed by an authoritative seen-URL store so `0` false negatives occur) keeps duplicate URL drops fast without re-fetching known pages.
- **Politeness Constraint:** If we enforce at most `1` request every `2` seconds per host (`0.5 req/sec/host`), `20,000` pages/sec requires active concurrency spread across **at least `40,000+` distinct hosts** simultaneously—meaning host-bucketed queues are essential so one slow or rate-limited domain doesn't stall the entire crawler.

---

## 4. API Design & Data Model

### Frontier / Control APIs
- **Seed URLs / Crawl Job:** `POST /v1/crawler/seeds` (`{"urls": ["https://example.com"], "priority": "HIGH", "recrawl_interval_sec": 86400}`) $\rightarrow$ `202 Accepted`.
- **Host Crawl Policy:** `GET /v1/crawler/hosts/{host}/policy` $\rightarrow$ returns `robots_rules`, `crawl_delay_sec`, `last_fetched_at`.

### Core Data Models
- **Frontier Queue Entry:** `(host_hash, priority, next_eligible_at_ms, url)` ordered so each host only dispatches one URL at a time once its politeness timer expires.
- **Seen URL / Crawl State (`crawl_urls`):** `url_hash` (`PK`), `canonical_url`, `host`, `last_crawled_at`, `next_crawl_at`, `etag`, `last_modified`, `content_simhash`.
- **Content Blob Ref:** `content_hash` (`PK`), `blob_uri`, `fetched_at`, `http_status`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Seed / Discovered Outlinks] ---> [URL Normalizer & Dedup Filter (Bloom + Seen Store)]
                                             | (New / due URL)
                                             v
                             [URL Frontier (Per-Host Politeness Queues)]
                                             | (Only when host delay elapsed & robots allowed)
                                             v
                              [Fetcher Workers + DNS Cache] ---> [Target Web Servers]
                                             | (Raw HTML + headers)
                                             v
                         [Parser & SimHash Dedup -> Outlink Extractor + Storage/Indexer]
```

### Real-World Examples & Industry Patterns
- **Mercator / Host-Partitioned URL Frontier:** Groups pending URLs by `host` / domain into separate FIFO/priority queues and schedules them through a min-heap/timer by `next_allowed_fetch_time` so polite per-domain rate limits are enforced naturally while keeping worker utilization high across many domains.
- **SimHash for Near-Duplicate Content:** Pages with minor differences (session IDs, ad banners, dynamic timestamps) can have different exact MD5/SHA-256 hashes yet nearly identical content; **SimHash** produces a locality-sensitive fingerprint where similar documents have small Hamming distance.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Enforce Politeness via Host-Keyed Frontier:** *"I'll partition the URL frontier by host/domain with per-host rate limits and `robots.txt` caching so we never hammer a single website or let one slow host block other domains."*
2. **Deduplicate URLs & Near-Duplicate Pages:** *"I'll normalize URLs, filter seen URLs using a Bloom filter + sharded seen store, and use SimHash to detect near-duplicate pages before indexing."*
3. **Bound Traps & Scale Fetchers:** *"I'll cap URL depth/length/parameters to mitigate spider traps, cache DNS lookups aggressively, and stream parsed content and extracted links into async pipelines."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you enforce per-domain politeness while crawling thousands of pages per second?
Maintain **per-host queues** alongside a **min-heap / time-ordered scheduler** keyed by `next_fetch_time` per host:
- When a fetcher finishes with `host_X`, `host_X`'s `next_fetch_time` is set to `now + max(crawl_delay_from_robots, default_delay)`.
- `host_X` cannot be popped/assigned to another fetcher until `now >= next_fetch_time`, while fetchers immediately pull ready URLs from other eligible hosts.

### Follow-Up 2: How do you detect and prevent spider traps (infinite URLs / calendar loops)?
Spider traps generate endless distinct URLs on the same site (e.g., `?page=1,2,3...` or endless calendar dates). Mitigations include:
- Enforcing **max crawl depth** per site/path and **max URL length / query parameter count**.
- Collapsing/normalizing tracking parameters and capping how many URLs are discovered/crawled per host within a window.

### Follow-Up 3: Why use a Bloom filter + authoritative seen-URL store instead of a Bloom filter alone?
A Bloom filter can have **false positives** (claiming an unseen URL was already seen and skipping it), though zero false negatives—so a Bloom filter acts as a fast in-memory pre-filter, while an authoritative sharded store/KV confirms or tracks exact crawl state without silently dropping valid new URLs when needed.

<!-- HLD_CODE_TAB -->

# Q28: C++17 LLD Implementation & Interview Follow-Ups — Distributed Web Crawler

## 1. LLD Design Overview
This C++17 implementation models a core **Polite URL Frontier, Seen-URL Deduplication, Spider-Trap Guard & SimHash Near-Duplicate Detector** with:
- **Per-Host Politeness Scheduler** (`enqueueUrl`, `popNextEligibleUrl`) enforcing a minimum per-host interval (`politenessDelaySec`) and honoring blocked hosts/`robots.txt` disallow prefixes.
- **URL Deduplication & Depth/Length Trap Guard** plus **Hamming-distance SimHash similarity check** (`isNearDuplicate`).

---

## 2. Complete C++17 Code (`distributed_web_crawler_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <deque>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct CrawlTask {
    string url;
    string host;
    string path;
    int depth;
};

// Computes a 64-bit SimHash over whitespace-separated tokens
static uint64_t computeSimHash64(const string& text) {
    int weights[64] = {0};
    size_t i = 0, n = text.size();
    while (i < n) {
        while (i < n && isspace(static_cast<unsigned char>(text[i]))) ++i;
        if (i >= n) break;
        size_t start = i;
        while (i < n && !isspace(static_cast<unsigned char>(text[i]))) ++i;
        string tok = text.substr(start, i - start);

        uint64_t h = 14695981039346656037ULL;
        for (unsigned char c : tok) {
            h ^= static_cast<uint64_t>(c);
            h *= 1099511628211ULL;
        }
        for (int bit = 0; bit < 64; ++bit) {
            if ((h >> bit) & 1ULL) weights[bit] += 1;
            else weights[bit] -= 1;
        }
    }
    uint64_t fp = 0;
    for (int bit = 0; bit < 64; ++bit) {
        if (weights[bit] > 0) fp |= (1ULL << bit);
    }
    return fp;
}

static int hammingDist64(uint64_t a, uint64_t b) {
#if defined(__GNUC__) || defined(__clang__)
    return __builtin_popcountll(a ^ b);
#else
    uint64_t x = a ^ b;
    int cnt = 0;
    while (x) { cnt += static_cast<int>(x & 1ULL); x >>= 1; }
    return cnt;
#endif
}

class PoliteCrawlerFrontier {
private:
    mutable mutex mtx;
    long long politenessDelaySec;
    int maxDepth;
    size_t maxUrlLen;

    unordered_set<string> seenUrls;
    // host -> disallowed path prefixes (from robots.txt)
    unordered_map<string, vector<string>> disallowedPrefixesByHost;
    // host -> earliest timestamp when next request to this host is allowed
    unordered_map<string, long long> nextAllowedSecByHost;
    // host -> FIFO queue of pending tasks for this host
    unordered_map<string, deque<CrawlTask>> queuesByHost;
    // round-robin host order
    vector<string> hostOrder;
    size_t rrIdx = 0;

    vector<uint64_t> seenSimHashes;
    int maxHammingDiff;

    static bool splitUrl(const string& url, string& host, string& path) {
        auto schemePos = url.find("://");
        size_t hostStart = (schemePos == string::npos) ? 0 : schemePos + 3;
        auto slashPos = url.find('/', hostStart);
        if (slashPos == string::npos) {
            host = url.substr(hostStart);
            path = "/";
        } else {
            host = url.substr(hostStart, slashPos - hostStart);
            path = url.substr(slashPos);
        }
        return !host.empty();
    }

public:
    PoliteCrawlerFrontier(long long delaySec = 2,
                          int depthLimit = 5,
                          size_t urlLenLimit = 200,
                          int simhashMaxDiff = 4)
        : politenessDelaySec(max<long long>(0, delaySec)),
          maxDepth(max(0, depthLimit)),
          maxUrlLen(max<size_t>(16, urlLenLimit)),
          maxHammingDiff(max(0, simhashMaxDiff)) {}

    void setRobotsDisallow(const string& host, const vector<string>& prefixes) {
        lock_guard<mutex> lk(mtx);
        disallowedPrefixesByHost[host] = prefixes;
    }

    bool enqueueUrl(const string& url, int depth) {
        lock_guard<mutex> lk(mtx);
        if (url.size() > maxUrlLen || depth > maxDepth) {
            return false; // Spider-trap / depth guard
        }
        if (seenUrls.count(url)) {
            return false; // Already discovered/crawled
        }

        string host, path;
        if (!splitUrl(url, host, path)) return false;

        if (disallowedPrefixesByHost.count(host)) {
            for (const auto& pfx : disallowedPrefixesByHost.at(host)) {
                if (path.rfind(pfx, 0) == 0) {
                    return false; // Disallowed by robots.txt
                }
            }
        }

        seenUrls.insert(url);
        if (!queuesByHost.count(host)) {
            hostOrder.push_back(host);
        }
        queuesByHost[host].push_back(CrawlTask{url, host, path, depth});
        return true;
    }

    optional<CrawlTask> popNextEligible(long long nowSec) {
        lock_guard<mutex> lk(mtx);
        if (hostOrder.empty()) return nullopt;

        for (size_t checked = 0; checked < hostOrder.size(); ++checked) {
            size_t idx = (rrIdx + checked) % hostOrder.size();
            const string& host = hostOrder[idx];

            auto& q = queuesByHost[host];
            if (q.empty()) continue;

            long long earliest = nextAllowedSecByHost.count(host) ? nextAllowedSecByHost.at(host) : 0;
            if (nowSec < earliest) continue; // Host still in politeness backoff

            CrawlTask task = q.front();
            q.pop_front();
            nextAllowedSecByHost[host] = nowSec + politenessDelaySec;
            rrIdx = (idx + 1) % hostOrder.size();
            return task;
        }
        return nullopt;
    }

    // Returns true if page text is near-duplicate of a previously seen page
    bool recordContentAndCheckNearDup(const string& pageText) {
        lock_guard<mutex> lk(mtx);
        uint64_t fp = computeSimHash64(pageText);
        for (uint64_t existing : seenSimHashes) {
            if (hammingDist64(fp, existing) <= maxHammingDiff) {
                return true;
            }
        }
        seenSimHashes.push_back(fp);
        return false;
    }
};

int main() {
    PoliteCrawlerFrontier crawler(/*delaySec=*/5, /*depthLimit=*/3, /*urlLenLimit=*/150, /*simhashMaxDiff=*/3);
    crawler.setRobotsDisallow("example.com", {"/private", "/admin"});

    crawler.enqueueUrl("[https://example.com/articles/1](https://example.com/articles/1)", 0);
    crawler.enqueueUrl("[https://example.com/articles/2](https://example.com/articles/2)", 1);
    crawler.enqueueUrl("[https://example.com/admin/secret](https://example.com/admin/secret)", 1); // Blocked by robots.txt
    crawler.enqueueUrl("[https://other.org/home](https://other.org/home)", 0);

    // At t=100: both example.com and other.org are eligible
    auto t1 = crawler.popNextEligible(100);
    auto t2 = crawler.popNextEligible(100);
    // Immediate second call to example.com at t=100 is throttled until t=105!
    auto t3Throttled = crawler.popNextEligible(100);
    // At t=105: example.com politeness timer has elapsed -> second URL pops
    auto t4AfterWait = crawler.popNextEligible(105);

    cout << "t1=" << t1->url << " | t2=" << t2->url
         << " | t3_at_100=" << (t3Throttled.has_value() ? t3Throttled->url : "<THROTTLED>")
         << " | t4_at_105=" << (t4AfterWait.has_value() ? t4AfterWait->url : "<NONE>") << "\n";

    bool firstPageDup = crawler.recordContentAndCheckNearDup(
        "Distributed systems consensus raft leader election quorum replication guide");
    bool nearDupPage = crawler.recordContentAndCheckNearDup(
        "Distributed systems consensus raft leader election quorum replication guide v2");
    cout << "firstPageDup=" << firstPageDup << " | nearDupPage=" << nearDupPage << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_web_crawler_lld.cpp -o distributed_web_crawler_lld
./distributed_web_crawler_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Per-Host Politeness Timer (`nextAllowedSecByHost`):** Sets `nextAllowedSecByHost[host] = nowSec + politenessDelaySec` whenever a task for `host` is dispatched, skipping that host until `nowSec >= earliest` while allowing other hosts to proceed.
- **SimHash Near-Duplicate Check (`recordContentAndCheckNearDup`):** Computes a 64-bit token-weighted SimHash and flags pages within `maxHammingDiff` bits of a previously seen page.

### Implementation-Focused Follow-Ups
1. **In `popNextEligible`, if `hostOrder` grows to `100,000` hosts and `99,900` of them are currently waiting on `nextAllowedSecByHost`, why might a linear scan across `hostOrder` become slow?**
   - Scanning `100,000` hosts per pop is `O(H)`; in production, pair per-host queues with a **min-heap keyed by `earliest_allowed_sec`** so the next eligible host can be found in `O(log H)` time.
2. **Why insert `url` into `seenUrls` at `enqueueUrl` time rather than waiting until `popNextEligible` finishes crawling it?**
   - Inserting at enqueue time prevents the same discovered link from being pushed into the frontier dozens of times while still queued.
3. **Why is `depth > maxDepth` helpful against spider traps, and what edge case can it miss?**
   - Caps deep/infinite traversal paths, though an infinite calendar or pagination trap might still generate many URLs within `maxDepth`—requiring per-host URL budgets or query-parameter rules too.
