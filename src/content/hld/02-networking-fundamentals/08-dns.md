---
title: "Domain Name System (DNS)"
order: 1108
subsection: "HLD Concepts - Networking Fundamentals"
tags: [hld, system-design, topic-08]
---

# Domain Name System (DNS) — Complete SDE2 Interview Guide

DNS is the entry point for almost every user request on the internet—and a frequent source of production outages, stale failover delays, and global traffic-routing tradeoffs in SDE2 interviews.

You should be able to explain:
- End-to-end hierarchical DNS resolution (`Browser/OS Cache -> Recursive Resolver -> Root -> TLD -> Authoritative`)
- Core DNS record types (`A`, `AAAA`, `CNAME`, `ALIAS/ANAME`, `NS`, `MX`, `TXT`)
- How **DNS TTL** governs caching vs. failover speed (and why lowering TTL too far hurts performance)
- Global load balancing via **GeoDNS** and **Latency-based DNS routing**
- Why DNS alone is insufficient for backend load balancing (ISP caching, no per-request awareness, no connection draining)
- Follow-up questions an interviewer might ask

---

## 1. Hierarchical DNS Resolution Flow

```text
Client Browser
  | (1) Cache miss for api.shop.com
  v
Recursive Resolver (ISP / 1.1.1.1 / 8.8.8.8)
  |-- (2) Query Root (.) ----------> Returns .com TLD NS IP
  |-- (3) Query .com TLD ----------> Returns shop.com Authoritative NS IP
  |-- (4) Query Authoritative NS --> Returns A Record: 203.0.113.10 (TTL=60s)
  v
Caches answer for 60s & returns 203.0.113.10 to Client
```

---

## 2. Essential DNS Record Types

| Record Type | Purpose | Example | Key Interview Nuance |
| :--- | :--- | :--- | :--- |
| **`A`** | Maps hostname to 32-bit **IPv4** address | `api.shop.com -> 203.0.113.10` | Multiple `A` records enable basic Round-Robin DNS |
| **`AAAA`** | Maps hostname to 128-bit **IPv6** address | `api.shop.com -> 2001:db8::1` | Dual-stack clients prefer `AAAA` via Happy Eyeballs |
| **`CNAME`** | Canonical Name alias pointing one domain to another domain | `www.shop.com -> prod-lb.aws.com` | **Cannot** be used at zone apex (`shop.com`) per RFC 1034! |
| **`ALIAS / ANAME`** | Provider-specific virtual record resolving target at authoritative server | `shop.com -> prod-lb.aws.com` | Solves `CNAME` restriction at root/apex domains |
| **`NS`** | Delegates a domain/subdomain to authoritative nameservers | `shop.com -> ns1.dnsprovider.com` | Enables subdomain delegation (e.g., `eu.shop.com`) |
| **`TXT`** | Arbitrary text metadata | SPF/DKIM email auth, domain ownership | Critical for TLS cert validation & anti-spoofing |

---

## 3. DNS TTL Tradeoffs & Failover Behavior

| TTL Setting | Advantages | Disadvantages | Best Used When |
| :--- | :--- | :--- | :--- |
| **Long TTL (e.g., 3600s–86400s)** | High cache hit ratio, ultra-low lookup latency, minimal query load on authoritative NS | Slow failover (clients keep hitting dead IP for up to 1 hour) | Stable static endpoints, `NS` records |
| **Short TTL (e.g., 30s–60s)** | Fast DNS-based failover and blue/green traffic cutover | Higher DNS query volume, extra ~20–50 ms lookup latency on cache expiry | Load balancer endpoints, active-active multi-region routing |

**Operational Best Practice:** 24 hours *before* a planned DNS migration, lower the record's TTL from `3600s` to `60s`, wait for old caches to expire, perform the cutover, and raise TTL back once verified.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why can't you put a `CNAME` record on a zone apex (root domain like `example.com`)?**
Per DNS RFC rules, if a domain name has a `CNAME` record, it cannot coexist with any other record types (`NS`, `SOA`, `MX`) at that exact same name. Because the root domain (`example.com`) *must* have `SOA` and `NS` records, `CNAME` is forbidden at the apex. Cloud DNS providers solve this with proprietary `ALIAS` / `ANAME` records that dynamically flatten the target's `A` record.

**Q2. Why do some clients ignore low DNS TTLs (e.g., `TTL = 5s`)?**
Stub resolvers in older JVM versions (historically `networkaddress.cache.ttl` defaulted to forever!), corporate forward proxies, and mobile OS caches sometimes clamp minimum TTLs (e.g., enforcing a 30s or 60s floor) to protect upstream resolvers. Therefore, DNS failover is never instantaneous—pair DNS routing with **BGP Anycast** or **Elastic/Virtual IPs** when sub-second failover is required.

**Q3. How does GeoDNS work, and what is EDNS Client Subnet (ECS)?**
GeoDNS returns different IP addresses based on the requester's geographic location (routing Bengaluru users to `ap-south-1` and Frankfurt users to `eu-central-1`). Normally, the authoritative DNS server only sees the *Recursive Resolver's* IP—which might be in a different country if the user uses a public resolver. **EDNS Client Subnet (ECS)** forwards the user's truncated IP prefix (`/24`) so GeoDNS routes accurately to the user's actual region.

**Q4. What happens during a DNS amplification DDoS attack, and how is it mitigated?**
Attackers spoof the victim's source IP and send tiny 60-byte `ANY` / `DNSSEC` queries to open recursive resolvers, which reflect 3,000-byte responses ($50\times$ amplification) at the victim. Mitigated via Response Rate Limiting (RRL), disabling open recursion, and Anycast scrubbing edges.

**Q5. How do modern browsers prevent IPv6 blackholes ("Happy Eyeballs" / RFC 8305)?**
When a domain returns both `AAAA` (IPv6) and `A` (IPv4) records, broken IPv6 paths could otherwise cause 20-second TCP timeouts. **Happy Eyeballs** initiates the IPv6 TCP connection first and, if it doesn't connect within ~250 ms, races an IPv4 connection in parallel, using whichever completes first.

**Q6. What is Negative Caching (`NXDOMAIN` TTL)?**
When a client queries a non-existent domain (`typo.shop.com`), the authoritative server returns `NXDOMAIN` along with the `SOA` record's `MINIMUM` field telling recursive resolvers how long to cache the *absence* of the record, preventing repeated queries for non-existent names.

**Q7. How do you ensure the DNS provider itself isn't a Single Point of Failure?**
Use **Multi-DNS Provider** setups (e.g., Route 53 + Cloudflare DNS) with secondary zone transfers (`AXFR/IXFR`) or Terraform-synced records across two independent Anycast networks so an outage at one DNS vendor does not take your entire domain offline.

**Q8. Why does DNS run primarily over UDP port 53, and when does it switch to TCP port 53?**
Standard DNS queries and responses fit inside a single UDP packet (<512 bytes, or up to 4096 bytes with EDNS0), avoiding TCP's 3-way handshake latency. DNS automatically falls back to **TCP port 53** when a response exceeds the UDP payload limit (truncation `TC=1` bit set, e.g., large DNSSEC responses) or during zone transfers (`AXFR`).

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Resolution Chain** | `Local Cache -> Recursive Resolver -> Root -> TLD -> Authoritative NS` |
| **`CNAME` vs. `ALIAS`** | `CNAME` aliases subdomains; `ALIAS/ANAME` flattens records at zone apex |
| **TTL Tradeoff** | Low TTL = fast failover + higher query load; High TTL = better caching |
| **EDNS Client Subnet** | Passes user's `/24` subnet so GeoDNS routes to user's region, not resolver's |
| **DNS over UDP vs. TCP** | UDP 53 for fast single-packet lookups; TCP 53 for responses >512B/EDNS or AXFR |

<!-- HLD_CODE_TAB -->

# C++ Hierarchical DNS Resolver with TTL Cache & CNAME Chaining — SDE2 LLD Implementation

We'll implement an in-memory **Recursive & Authoritative DNS Resolver** in C++17 supporting:
1. Authoritative zone records (`A`, `CNAME`, `NS`) with per-record **TTL (Time-To-Live)**
2. **Recursive `CNAME` chain resolution** with **cycle / max-depth protection** (preventing infinite `CNAME` loops)
3. **Round-Robin `A` record rotation** across multiple healthy IPs
4. Thread-safe **Recursive Resolver Cache** with lazy TTL expiration and `NXDOMAIN` negative caching

---

## 1. Design

```text
RecursiveDnsResolver (mutex)
 ├── Cache: domain -> {records, expiresAtSec, isNegative}
 └── On Cache Miss:
       ├── Resolve NS delegation -> AuthoritativeZone
       ├── Follow CNAME chains (maxDepth = 8, visited set prevents loops)
       └── Cache resolved A records (or NXDOMAIN) for record.ttlSec
```

---

## 2. Complete C++17 Code (`dns_resolver.cpp`)

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class DnsRecordType {
    A,
    CNAME
};

struct DnsRecord {
    string name;
    DnsRecordType type;
    string value; // IPv4 for A, canonical domain for CNAME
    long long ttlSec;
};

// ============================================================
// 1. Authoritative Nameserver Zone
// ============================================================

class AuthoritativeDnsServer {
private:
    unordered_map<string, vector<DnsRecord>> recordsByDomain;

public:
    void addRecord(const DnsRecord& rec) {
        recordsByDomain[rec.name].push_back(rec);
    }

    vector<DnsRecord> query(const string& domain) const {
        auto it = recordsByDomain.find(domain);
        if (it == recordsByDomain.end()) {
            return {};
        }
        return it->second;
    }
};

// ============================================================
// 2. Recursive DNS Resolver with TTL Cache & CNAME Chaining
// ============================================================

class RecursiveDnsResolver {
private:
    struct CacheEntry {
        vector<string> ips;
        long long expiresAtSec;
        bool isNxDomain;
        size_t rrIndex = 0;
    };

    const AuthoritativeDnsServer& authServer;
    long long negativeCacheTtlSec;
    mutable mutex mtx;
    mutable unordered_map<string, CacheEntry> cache;

    static string normalize(string domain) {
        while (!domain.empty() && domain.back() == '.') {
            domain.pop_back();
        }
        transform(domain.begin(), domain.end(), domain.begin(),
                  [](unsigned char c) { return static_cast<char>(tolower(c)); });
        return domain;
    }

public:
    RecursiveDnsResolver(const AuthoritativeDnsServer& auth, long long negTtlSec = 30)
        : authServer(auth), negativeCacheTtlSec(negTtlSec) {}

    // Resolves domain to an IPv4 address (round-robin across multiple A records)
    optional<string> resolve(const string& rawDomain, long long nowSec) const {
        string domain = normalize(rawDomain);
        lock_guard<mutex> lk(mtx);

        // 1. Check recursive cache
        auto cIt = cache.find(domain);
        if (cIt != cache.end()) {
            if (nowSec < cIt->second.expiresAtSec) {
                if (cIt->second.isNxDomain || cIt->second.ips.empty()) {
                    cout << "[DNS Cache HIT: NXDOMAIN] " << domain << "\n";
                    return nullopt;
                }
                string ip = cIt->second.ips[cIt->second.rrIndex % cIt->second.ips.size()];
                cIt->second.rrIndex++;
                cout << "[DNS Cache HIT] " << domain << " -> " << ip << "\n";
                return ip;
            }
            cache.erase(cIt); // Expired TTL
        }

        // 2. Recursive authoritative resolution following CNAME chains safely
        string current = domain;
        unordered_set<string> visited;
        long long minChainTtl = 3600;
        const int MAX_CNAME_DEPTH = 8;

        for (int depth = 0; depth < MAX_CNAME_DEPTH; ++depth) {
            if (!visited.insert(current).second) {
                throw runtime_error("DNS CNAME loop detected involving: " + current);
            }

            vector<DnsRecord> recs = authServer.query(current);
            if (recs.empty()) {
                // Cache NXDOMAIN negative result
                cache[domain] = CacheEntry{{}, nowSec + negativeCacheTtlSec, true, 0};
                cout << "[DNS Cache MISS -> NXDOMAIN] " << domain << "\n";
                return nullopt;
            }

            vector<string> aRecords;
            optional<string> cnameTarget;
            for (const auto& r : recs) {
                minChainTtl = min(minChainTtl, r.ttlSec);
                if (r.type == DnsRecordType::A) {
                    aRecords.push_back(r.value);
                } else if (r.type == DnsRecordType::CNAME) {
                    cnameTarget = normalize(r.value);
                }
            }

            if (!aRecords.empty()) {
                cache[domain] = CacheEntry{aRecords, nowSec + minChainTtl, false, 1};
                cout << "[DNS Cache MISS -> Authoritative] " << domain
                     << " -> " << aRecords[0] << " (TTL=" << minChainTtl << "s)\n";
                return aRecords[0];
            }

            if (cnameTarget.has_value()) {
                current = *cnameTarget;
                continue;
            }
            break;
        }

        throw runtime_error("DNS CNAME chain exceeded max depth for: " + domain);
    }
};

int main() {
    AuthoritativeDnsServer auth;
    // [www.shop.com](https://www.shop.com) -> CNAME prod-lb.shop.com -> two A records (Round-Robin)
    auth.addRecord(DnsRecord{"[www.shop.com](https://www.shop.com)", DnsRecordType::CNAME, "prod-lb.shop.com", 120});
    auth.addRecord(DnsRecord{"prod-lb.shop.com", DnsRecordType::A, "203.0.113.10", 60});
    auth.addRecord(DnsRecord{"prod-lb.shop.com", DnsRecordType::A, "203.0.113.11", 60});

    RecursiveDnsResolver resolver(auth, /*negTtl=*/30);

    // t=100s: Cache miss -> walks CNAME -> caches min TTL (60s -> expires at 160s)
    resolver.resolve("WWW.SHOP.COM.", 100);
    // t=110s: Cache hit -> round-robins to second A record
    resolver.resolve("[www.shop.com](https://www.shop.com)", 110);
    // t=165s: TTL expired -> re-queries authoritative server
    resolver.resolve("[www.shop.com](https://www.shop.com)", 165);
    // Non-existent domain -> NXDOMAIN cached
    resolver.resolve("missing.shop.com", 170);
    resolver.resolve("missing.shop.com", 175);
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread dns_resolver.cpp -o dns_resolver
./dns_resolver
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Minimum TTL Across CNAME Chains (`minChainTtl`):** When `www.shop.com` (`TTL=120s`) aliases `prod-lb.shop.com` (`TTL=60s`), the cached mapping uses `min(120, 60) = 60s` so an IP change at the target record is never held stale past its own TTL.
- **Cycle & Depth Protection (`visited` + `MAX_CNAME_DEPTH`):** Prevents misconfigured circular `CNAME` records (`A -> B -> A`) from hanging the resolver thread in an infinite loop.
Topic 9: Proxy vs. Reverse Proxy
