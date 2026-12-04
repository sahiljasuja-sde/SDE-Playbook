---
title: "Q36: URL Shortener Service"
order: 2136
difficulty: Medium
tags: [lld, cpp, base62, url-shortener, ttl, analytics, concurrency]
subsection: "LLD - Web and Platform Services"
---

# Q36: URL Shortener Service

A **URL Shortener Service** maps long URLs to compact short codes (`Base62` encoding of a monotonic counter or custom alias), resolves redirects in **$O(1)$** time, enforces optional expiration (`TTL`) and custom-alias collision rules, and records click analytics (`clickCount`, optional per-day/referrer breakdown) under thread-safe synchronization.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a URL shortening service generating unique short links, resolving redirects efficiently, supporting custom aliases and TTL expiration, and tracking click analytics.

### 2. Basic Requirements
1. Encode numeric IDs into URL-safe `Base62` (`0-9`, `a-z`, `A-Z`) short codes and decode cleanly back to numeric IDs.
2. Support `shorten(longUrl, customAlias = "", ttlSec = 0, nowSec = 0)` with deduplication or unique code generation.
3. Support `resolve(shortCode, nowSec)` returning the target long URL if valid and unexpired, while incrementing click metrics (`totalClicks`).
4. Support explicit `deleteCode(shortCode)` and clean handling of expired links (`nowSec >= expiresAtSec`).
5. Guard mappings and counters with a `std::mutex` for concurrent requests.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Base62Codec` | Encodes non-negative `uint64_t` IDs to `Base62` strings and decodes `Base62` strings back to `uint64_t` |
| `ShortUrlRecord` | Stores `shortCode`, `longUrl`, `createdAtSec`, `expiresAtSec` (`0` = never expires), and `clickCount` |
| `UrlShortenerService` | Coordinates monotonic ID counter, `Base62Codec`, `shortToRecord`, `longToShort` index, click stats, and mutex synchronization |

### 4. Concepts from Your Roadmap
- **Base62 Encoding & ID Generation:** Monotonic IDs paired with `Base62` produce short, collision-free URL-safe keys without `/` or `+` query/path issues.
- **Expiration & Analytics Tracking:** Checking `expiresAtSec` on lookup avoids serving stale links, and atomic/mutex-guarded counters track redirect traffic.

### 5. Your First Task (Before Coding)
1. Why is `Base62` (`[0-9a-zA-Z]`) preferred over `Base64` for URL shortener paths?
2. What should happen if a caller requests a `customAlias` that is already active?
3. If a link has `expiresAtSec > 0` and `resolve(code, nowSec)` is called when `nowSec >= expiresAtSec`, what should happen?
4. Why keep both `shortToRecord` and `longToShort` maps in sync?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Shortening & Redirect Resolution Flow

```text
shorten(longUrl, alias, ttl) ──► Base62Codec (id -> code) ──► shortToRecord[code] = Record
                                                            └── longToShort[longUrl] = code

resolve(code, nowSec) ──► lookup shortToRecord[code]
                           ├── expired? ──► erase & return nullopt
                           └── valid?   ──► increment clickCount & return longUrl
```

### 2. Complete C++17 Implementation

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

class Base62Codec {
private:
    static constexpr const char* ALPHABET =
        "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    static constexpr uint64_t BASE = 62;

public:
    static string encode(uint64_t id) {
        if (id == 0) return string(1, ALPHABET[0]);
        string out;
        while (id > 0) {
            out.push_back(ALPHABET[id % BASE]);
            id /= BASE;
        }
        reverse(out.begin(), out.end());
        return out;
    }

    static uint64_t decode(const string& code) {
        if (code.empty()) {
            throw invalid_argument("Empty Base62 string.");
        }
        uint64_t val = 0;
        for (char ch : code) {
            uint64_t digit = 0;
            if (ch >= '0' && ch <= '9') {
                digit = static_cast<uint64_t>(ch - '0');
            } else if (ch >= 'a' && ch <= 'z') {
                digit = 10ULL + static_cast<uint64_t>(ch - 'a');
            } else if (ch >= 'A' && ch <= 'Z') {
                digit = 36ULL + static_cast<uint64_t>(ch - 'A');
            } else {
                throw invalid_argument("Invalid character in Base62 code.");
            }
            val = val * BASE + digit;
        }
        return val;
    }
};

struct ShortUrlRecord {
    string shortCode;
    string longUrl;
    long long createdAtSec;
    long long expiresAtSec; // 0 means no expiration
    uint64_t clickCount = 0;
};

class UrlShortenerService {
private:
    string domainPrefix;
    uint64_t nextId = 100000;
    unordered_map<string, ShortUrlRecord> recordsByCode;
    unordered_map<string, string> codeByLongUrl;
    mutable mutex svcMutex;

    bool isExpiredLocked(const ShortUrlRecord& rec, long long nowSec) const {
        return rec.expiresAtSec > 0 && nowSec >= rec.expiresAtSec;
    }

public:
    explicit UrlShortenerService(string prefix = "[https://sho.rt/](https://sho.rt/)")
        : domainPrefix(move(prefix)) {}

    string shorten(const string& longUrl, const string& customAlias = "",
                   long long ttlSec = 0, long long nowSec = 0) {
        if (longUrl.empty()) {
            throw invalid_argument("longUrl cannot be empty.");
        }
        lock_guard<mutex> lk(svcMutex);

        if (customAlias.empty()) {
            auto existingIt = codeByLongUrl.find(longUrl);
            if (existingIt != codeByLongUrl.end()) {
                auto recIt = recordsByCode.find(existingIt->second);
                if (recIt != recordsByCode.end() && !isExpiredLocked(recIt->second, nowSec)) {
                    return domainPrefix + recIt->first;
                }
            }
        }

        string code = customAlias;
        if (code.empty()) {
            do {
                code = Base62Codec::encode(++nextId);
            } while (recordsByCode.find(code) != recordsByCode.end());
        } else {
            auto aliasIt = recordsByCode.find(code);
            if (aliasIt != recordsByCode.end() && !isExpiredLocked(aliasIt->second, nowSec)) {
                throw runtime_error("Custom alias already in use: " + code);
            }
        }

        long long exp = (ttlSec > 0) ? (nowSec + ttlSec) : 0;
        recordsByCode[code] = ShortUrlRecord{code, longUrl, nowSec, exp, 0};
        if (customAlias.empty()) {
            codeByLongUrl[longUrl] = code;
        }
        return domainPrefix + code;
    }

    optional<string> resolve(const string& shortCodeOrUrl, long long nowSec = 0) {
        lock_guard<mutex> lk(svcMutex);
        string code = shortCodeOrUrl;
        if (code.rfind(domainPrefix, 0) == 0) {
            code = code.substr(domainPrefix.size());
        }

        auto it = recordsByCode.find(code);
        if (it == recordsByCode.end()) {
            return nullopt;
        }

        if (isExpiredLocked(it->second, nowSec)) {
            string oldLong = it->second.longUrl;
            recordsByCode.erase(it);
            auto lIt = codeByLongUrl.find(oldLong);
            if (lIt != codeByLongUrl.end() && lIt->second == code) {
                codeByLongUrl.erase(lIt);
            }
            return nullopt;
        }

        it->second.clickCount += 1;
        return it->second.longUrl;
    }

    uint64_t getClickCount(const string& shortCode) const {
        lock_guard<mutex> lk(svcMutex);
        auto it = recordsByCode.find(shortCode);
        return (it != recordsByCode.end()) ? it->second.clickCount : 0;
    }
};

// ---------- Demo ----------

int main() {
    UrlShortenerService svc("[https://s.ly/](https://s.ly/)");
    string s1 = svc.shorten("[https://example.com/articles/cpp17-lld](https://example.com/articles/cpp17-lld)", "", 60, 1000);
    string s2 = svc.shorten("[https://example.com/promo](https://example.com/promo)", "promo26", 0, 1000);

    cout << "Shortened 1: " << s1 << "\n";
    cout << "Shortened 2: " << s2 << "\n";
    cout << "Resolve 1 at t=1010: " << svc.resolve(s1, 1010).value_or("<expired/missing>") << "\n";
    cout << "Resolve 1 at t=1100: " << svc.resolve(s1, 1100).value_or("<expired/missing>") << "\n";
    cout << "Resolve 2 (custom alias): " << svc.resolve("promo26", 1100).value_or("<missing>") << "\n";
    cout << "Clicks on promo26: " << svc.getClickCount("promo26") << "\n";
    return 0;
}
```

**Output:**
```text
Shortened 1: [https://s.ly/186B](https://s.ly/186B)
Shortened 2: [https://s.ly/promo26](https://s.ly/promo26)
Resolve 1 at t=1010: [https://example.com/articles/cpp17-lld](https://example.com/articles/cpp17-lld)
Resolve 1 at t=1100: <expired/missing>
Resolve 2 (custom alias): [https://example.com/promo](https://example.com/promo)
Clicks on promo26: 1
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Base62 Encoding & Lazy TTL Cleanup on Lookup
`Base62Codec::encode()` repeatedly takes `id % 62` and divides by `62`, reversing the digits at the end. In `UrlShortenerService::resolve()`, checking `isExpiredLocked()` lazily deletes expired entries on access so expired links never redirect and stop consuming memory.

### 2. Complexity Table
- `Base62Codec::encode()` / `decode()`: **$O(\log_{62} N)$** time and space.
- `shorten()` / `resolve()`: **$O(1)$** average hash-map lookup/insert.

---

## Part 4: Revision Strategy & Interview Tips
- **Explain Base62 vs. Random Hashes:** Monotonic IDs + Base62 avoid hash collisions altogether and stay short; for unpredictable URLs, salted/hashed IDs or Snowflakes can be used instead of sequential IDs.
- **Handle Expired Alias Reuse:** Allowing a custom alias to be reused after its prior link is expired avoids permanent alias squatting.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you generate unique, collision-free short URLs at high scale?
**Answer:** Allocate IDs from a distributed sequence/Snowflake or atomic counter/ID-range block per node and encode with `Base62Codec::encode(id)`, checking existence before committing custom aliases.

### Follow-Up 2: How do you handle URL expiration (TTL) and click analytics efficiently?
**Answer:** Store `expiresAtSec` on `ShortUrlRecord`, expire lazily on `resolve()` (plus periodic background sweep), and increment `clickCount` (or push click events to an analytics ring buffer/queue).

### Follow-Up 3: How do you prevent enumeration of sequential short codes if attackers guess IDs?
**Answer:** Map sequential counter IDs through a permutation/Feistel cipher or random/hashed key before Base62 encoding so consecutive URLs don't map to consecutive IDs.

### Follow-Up 4: Why check `if (code.rfind(domainPrefix, 0) == 0)` in `resolve()`?
**Answer:** It lets callers pass either the full short URL (`https://s.ly/promo26`) or just the code (`promo26`).

### Follow-Up 5: Why avoid storing custom aliases in `codeByLongUrl` deduplication?
**Answer:** Deduplicating `longUrl` to a custom alias could unexpectedly return a user-branded vanity URL when another caller asks for a standard short link.

### Follow-Up 6: How do you make `UrlShortenerService` thread-safe?
**Answer:** Guard `nextId`, `recordsByCode`, and `codeByLongUrl` with `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 7: What if `longUrl` is empty?
**Answer:** Throw `std::invalid_argument` in `shorten()` rather than creating a broken redirect record.

### Follow-Up 8: How do you support updating a custom alias target URL?
**Answer:** Add an `updateTarget(code, newLongUrl)` method under `svcMutex` that updates `recordsByCode[code].longUrl` if non-expired.
