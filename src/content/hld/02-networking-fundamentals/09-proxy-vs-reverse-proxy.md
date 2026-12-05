---
title: "Forward Proxy vs. Reverse Proxy"
order: 1109
subsection: "HLD Concepts - Networking Fundamentals"
tags: [hld, system-design, topic-09]
---

# Forward Proxy vs. Reverse Proxy — Complete SDE2 Interview Guide

Proxies sit on the critical network path of every production architecture—appearing as **Forward Proxies** (egress gateways, corporate firewalls, VPNs) and **Reverse Proxies** (NGINX, Envoy, Cloudflare, API Gateways, Service Mesh sidecars).

You should be able to explain:
- Architectural placement and direction of protection (Forward Proxy protects/mediates *clients*; Reverse Proxy protects/mediates *servers*)
- Core responsibilities of a Reverse Proxy (TLS termination, L7 routing, caching, compression, rate limiting, DDoS protection)
- Sidecar proxies in Service Meshes (Envoy / Istio) and the data-plane vs. control-plane split
- Header propagation (`X-Forwarded-For`, `X-Forwarded-Proto`, `Forwarded`) and IP spoofing prevention
- Follow-up questions an interviewer might ask

---

## 1. Forward Proxy vs. Reverse Proxy

```text
FORWARD PROXY (Sits in front of Clients):
[Client A] ─┐
[Client B] ─┼─► [Forward Proxy] ───(Internet)───► [External Server]
[Client C] ─┘   (Hides client IPs, enforces egress policies, caches outbound)

REVERSE PROXY (Sits in front of Backend Servers):
[External Client] ───(Internet)───► [Reverse Proxy] ─┬─► [Backend 1]
                                    (Hides server    ├─► [Backend 2]
                                     IPs, TLS, LB)   └─► [Backend 3]
```

| Dimension | Forward Proxy | Reverse Proxy |
| :--- | :--- | :--- |
| **Position** | Edge of client network | Edge of backend server infrastructure |
| **Who It Hides** | Hides client identities/IPs from destination servers | Hides backend server topologies/IPs from external clients |
| **Primary Use Cases** | Corporate internet filtering, outbound audit logging, bypassing geo-restrictions, caching shared outbound downloads | Load balancing, SSL/TLS termination, static/API caching, WAF/DDoS shielding, canary routing |
| **Examples** | Squid Proxy, corporate HTTP/SOCKS5 proxies | NGINX, Envoy, HAProxy, Cloudflare, AWS ALB |

---

## 2. Six Core Responsibilities of a Production Reverse Proxy

1. **TLS Termination & Certificate Rotation:** Offloads CPU-intensive TLS handshakes from application workers and centralizes certificate management.
2. **Layer 7 Path & Header Routing:** Routes `/api/v1/orders` to the Order service and `/static/*` to object storage.
3. **Response Caching & Compression:** Serves cached HTTP responses (`Cache-Control`, `ETag`) and compresses payloads (`Brotli` / `Gzip`) before sending over slower client networks.
4. **Security & DDoS / WAF Shielding:** Absorbs SYN floods, drops malformed HTTP headers, enforces request body size limits, and blocks malicious IPs before they reach application servers.
5. **Connection Multiplexing & Keep-Alive:** Maintains warm persistent TCP/HTTP2 connection pools to backend instances, shielding backends from slow mobile clients ("Slowloris" protection).
6. **Observability & Access Logging:** Emits uniform request latency, status codes (`2xx/4xx/5xx`), and distributed tracing headers (`traceparent`).

---

## 3. Header Forwarding & Preventing `X-Forwarded-For` Spoofing

Because the backend server sees the Reverse Proxy's internal IP as the TCP peer, the proxy injects standard forwarding headers:
- `X-Forwarded-For: <client-ip>, <proxy1-ip>`
- `X-Forwarded-Proto: https`
- `X-Real-IP: <client-ip>`

**Security Pitfall:** A malicious client can send a forged header `X-Forwarded-For: 1.2.3.4` directly to the edge proxy! Edge proxies must **overwrite or strip untrusted external `X-Forwarded-For` headers** (or backend services must read only the rightmost IP appended by their own trusted edge proxy).

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. How does a Reverse Proxy protect backends from "Slowloris" / slow mobile clients?**
If a mobile client on a 2G connection takes 30 seconds to upload a 50 KB request body, connecting it directly to an application worker ties up an expensive app thread/DB connection for 30 seconds. A reverse proxy (like NGINX) buffers the full incoming request asynchronously in event-driven memory and only hands it off to the backend worker once complete—keeping backend request duration down to ~15 ms.

**Q2. What is a Service Mesh Sidecar Proxy (e.g., Envoy), and what problem does it solve?**
In polyglot microservices (C++, Go, Java, Python), implementing mTLS, retries, circuit breaking, metrics, and distributed tracing in every language library is error-prone. A **sidecar proxy** runs alongside every service container on `localhost`, intercepting all inbound/outbound traffic transparently so cross-cutting networking policies are managed uniformly by a central control plane.

**Q3. What is the performance overhead of a Service Mesh sidecar, and how is it mitigated?**
Every service-to-service hop traverses loopback TCP/iptables twice (client -> local Envoy -> network -> remote Envoy -> server), adding ~0.5–2 ms latency and CPU overhead. Mitigated via **eBPF socket-level redirection** (bypassing TCP/IP stack on localhost) or sidecar-less ambient mesh architectures.

**Q4. Can a Reverse Proxy cache authenticated or personalized responses?**
Only if keyed carefully (e.g., keying by `Authorization` / user ID with `Cache-Control: private` or short TTLs). Misconfiguring a shared reverse proxy cache without `Vary` headers can leak User A's private profile response to User B—a severe security vulnerability.

**Q5. How does a Reverse Proxy enable zero-downtime Canary Deployments?**
The reverse proxy splits incoming traffic using weighted routing rules—sending e.g. `99%` of requests to `v1` and `1%` (or internal beta headers `X-Canary: true`) to `v2`, rolling back instantly to `0%` if `v2`'s 5xx error rate spikes.

**Q6. What is the difference between a Reverse Proxy and a NAT Gateway?**
A NAT gateway translates IP addresses and TCP/UDP ports at **Layer 3/4** without terminating TCP connections or understanding HTTP. A reverse proxy terminates client connections (typically at **Layer 7**), inspects application payloads, and opens separate backend connections.

**Q7. How does HTTP/2 connection coalescing work on a Reverse Proxy?**
If two domains (`api.shop.com` and `cdn.shop.com`) resolve to the same Reverse Proxy IP and are covered by the same SAN wildcard TLS certificate (`*.shop.com`), HTTP/2 browsers reuse a single TCP+TLS connection for both domains, eliminating extra handshakes.

**Q8. Why should you configure distinct connect, read, and write timeouts on a Reverse Proxy?**
- `connect_timeout` (e.g., 1s): Fast detection if a backend port is unreachable.
- `read_timeout` (e.g., 5s): Prevents a hung backend query from tying up proxy buffers indefinitely.
- `client_body_timeout` (e.g., 10s): Drops slow/stalled client uploads early.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Forward Proxy** | Sits in front of clients; hides client IPs and enforces outbound rules |
| **Reverse Proxy** | Sits in front of servers; handles TLS, L7 routing, caching, and DDoS shielding |
| **Slow-Client Buffering** | Buffers slow mobile uploads at edge so backend workers never stall |
| **`X-Forwarded-For`** | Preserves real client IP; edge proxy must sanitize untrusted client headers |
| **Sidecar Proxy (Envoy)** | Out-of-process proxy handling mTLS, retries, and telemetry per service |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 07 — Proxy vs. Reverse Proxy

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Forward Proxy, Reverse Proxy, API Gateway, TLS Termination, Caching, Load Balancing

---

### [Topic 07] 1. Detailed Explanation

Both a **forward proxy** and a **reverse proxy** act as intermediaries between clients and servers, but they sit on **opposite sides of the trust/network boundary** and serve **different actors**:

#### Forward Proxy (Acts on Behalf of Clients)
* Sits between **clients** and the **external internet/origin servers**.
* Origin servers see the **proxy's IP address**, not the individual client's IP.
* **Common Uses:** Enterprise egress filtering/content controls, hiding client identity/IP, caching popular external downloads for a corporate LAN.

#### Reverse Proxy (Acts on Behalf of Origin Servers)
* Sits in front of **one or more backend origin servers** (e.g., `Nginx`, `Envoy`, `HAProxy`, `Cloudflare`).
* Clients connect to the **reverse proxy's IP/domain**, completely unaware of internal backend hosts, ports, or scaling changes.
* **Common Uses:**
  1. **Load balancing** across upstream replicas.
  2. **TLS/SSL termination** (offloading expensive asymmetric crypto at the edge).
  3. **Caching** static assets or cacheable GET responses.
  4. **Compression (`gzip`/`zstd`), request buffering, rate limiting, and WAF/header filtering**.

---

### [Topic 07] 2. Example with Walkthrough

#### Scenario: Reverse Proxy (`Envoy` / `Nginx`) in Front of Microservices
1. Client resolves `api.shop.com` to the Reverse Proxy's public IP and completes a single **TLS handshake** at the proxy.
2. Client sends `GET /api/v1/products/42` with `Accept-Encoding: gzip`.
3. Reverse Proxy inspects the request:
   * Checks **edge cache**; if fresh cached response exists, returns `200 OK` immediately without touching origin services.
   * On cache miss, applies rate limits/headers, picks a healthy `Product Service` instance via round-robin/least-connections, and forwards `GET /products/42` over an internal keep-alive connection.
4. `Product Service` returns JSON; Reverse Proxy compresses it (`gzip`) and streams it back to the client.

---

### [Topic 07] Interview Patterns & When to Apply
* **Edge Architecture:** Whenever a question involves external clients hitting an API, web app, or media service, place a **Reverse Proxy / Load Balancer / API Gateway** at the perimeter to decouple public ingress from internal service topology.
* **Reverse Proxy vs. API Gateway:** A reverse proxy handles transport/HTTP routing, TLS, caching, and load balancing; an **API Gateway** adds API-specific concerns like auth/JWT validation, per-client rate limiting, quota enforcement, and request/response transformation.

---

### [Topic 07] Tradeoffs
| Dimension | Forward Proxy | Reverse Proxy |
| :--- | :--- | :--- |
| **Represents** | Clients / internal users | Origin servers / backend services |
| **Hides** | Client identity & internal client IP | Backend server topology, internal IPs, instance count |
| **Primary Location** | Corporate/campus/ISP egress boundary | Data center / cloud edge / DMZ ingress boundary |
| **Failure Impact** | Blocks outbound access for clients behind it | Can become an availability or latency bottleneck if not replicated/tuned |

---

### [Topic 07] Interview Follow-Ups & Q&A
1. **Q: How does a backend service know the *original client's IP* when sitting behind a reverse proxy?**
   * **A:** The reverse proxy appends the client IP to standard HTTP headers such as `X-Forwarded-For` and `X-Real-IP` (or uses the `PROXY` protocol at L4), while the backend is configured to trust those headers only from known proxy IPs to prevent header spoofing.
2. **Q: Why do teams terminate TLS at the reverse proxy instead of decrypting TLS on every backend container?**
   * **A:** TLS handshakes and encryption consume significant CPU; terminating at the edge centralizes certificate management/rotation and lets internal nodes process plaintext or lightweight mTLS/service-mesh traffic cleanly.

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Layer-7 Reverse Proxy Router with Path Rules, Cache & Header Sanitization — SDE2 LLD Implementation

We'll implement an in-memory **Layer-7 Reverse Proxy Engine** in C++17 demonstrating:
1. **Prefix-based L7 Path Routing** (`/products/* -> ProductService`, `/orders/* -> OrderService`)
2. **Security Header Sanitization** (stripping untrusted client `X-Forwarded-For` headers and appending the real peer IP)
3. **Edge Response Caching** for idempotent `GET` requests respecting `Cache-Control: no-store` and TTLs
4. **Canary Traffic Splitting** (percentage-based routing between stable and canary backend pools)

---

## 1. Design

```text
ReverseProxy
 ├── RouteTable: longest prefix match -> RouteRule {backendPool, canaryPool, canaryPct, cacheTtlSec}
 ├── CacheStore: (method + path) -> {HttpResponse, expiresAtSec}
 └── handleRequest(clientPeerIp, HttpRequest, nowSec):
       ├── 1. Sanitize X-Forwarded-For & inject X-Forwarded-Proto
       ├── 2. Serve GET from edge cache if valid
       ├── 3. Select stable vs. canary backend pool
       └── 4. Forward to backend & cache cacheable 200 GET responses
```

---

## 2. Complete C++17 Code (`reverse_proxy.cpp`)

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct HttpRequest {
    string method; // "GET", "POST", etc.
    string path;
    unordered_map<string, string> headers;
    string body;
};

struct HttpResponse {
    int statusCode;
    unordered_map<string, string> headers;
    string body;
};

using BackendHandler = function<HttpResponse(const HttpRequest&)>;

struct RouteConfig {
    string pathPrefix;
    string stablePoolName;
    BackendHandler stableHandler;
    string canaryPoolName;
    BackendHandler canaryHandler;
    int canaryPercent = 0; // 0..100
    long long cacheTtlSec = 0;
};

class ReverseProxy {
private:
    struct CachedEntry {
        HttpResponse response;
        long long expiresAtSec;
    };

    vector<RouteConfig> routes;
    mutable mutex cacheMutex;
    mutable unordered_map<string, CachedEntry> responseCache;
    mutable size_t requestCounter = 0;

    const RouteConfig* matchRoute(const string& path) const {
        const RouteConfig* best = nullptr;
        size_t bestLen = 0;
        for (const auto& r : routes) {
            if (path.rfind(r.pathPrefix, 0) == 0 && r.pathPrefix.size() > bestLen) {
                best = &r;
                bestLen = r.pathPrefix.size();
            }
        }
        return best;
    }

    static bool isNoStore(const unordered_map<string, string>& headers) {
        auto it = headers.find("Cache-Control");
        return it != headers.end() && it->second.find("no-store") != string::npos;
    }

public:
    void addRoute(RouteConfig cfg) {
        routes.push_back(move(cfg));
    }

    HttpResponse handleRequest(const string& clientPeerIp, HttpRequest req, long long nowSec) {
        // 1. Sanitize spoofable forwarding headers at trusted edge
        req.headers["X-Forwarded-For"] = clientPeerIp;
        req.headers["X-Forwarded-Proto"] = "https";

        const RouteConfig* route = matchRoute(req.path);
        if (!route) {
            return HttpResponse{404, {}, "404 Not Found: No matching upstream route"};
        }

        // 2. Check edge response cache for cacheable GET requests
        string cacheKey = req.method + " " + req.path;
        bool cacheAllowed = (req.method == "GET" && route->cacheTtlSec > 0 && !isNoStore(req.headers));

        if (cacheAllowed) {
            lock_guard<mutex> lk(cacheMutex);
            auto cIt = responseCache.find(cacheKey);
            if (cIt != responseCache.end()) {
                if (nowSec < cIt->second.expiresAtSec) {
                    HttpResponse hit = cIt->second.response;
                    hit.headers["X-Cache"] = "HIT";
                    return hit;
                }
                responseCache.erase(cIt);
            }
        }

        // 3. Canary vs. Stable backend routing
        size_t seq = ++requestCounter;
        bool useCanary = (route->canaryHandler && route->canaryPercent > 0 &&
                          static_cast<int>(seq % 100) < route->canaryPercent);

        const string& targetPool = useCanary ? route->canaryPoolName : route->stablePoolName;
        HttpResponse resp = useCanary ? route->canaryHandler(req) : route->stableHandler(req);
        resp.headers["X-Upstream-Pool"] = targetPool;
        resp.headers["X-Cache"] = "MISS";

        // 4. Populate edge cache if eligible
        if (cacheAllowed && resp.statusCode == 200 && !isNoStore(resp.headers)) {
            lock_guard<mutex> lk(cacheMutex);
            responseCache[cacheKey] = CachedEntry{resp, nowSec + route->cacheTtlSec};
        }

        return resp;
    }
};

int main() {
    ReverseProxy proxy;

    proxy.addRoute(RouteConfig{
        "/products",
        "product-v1",
        [](const HttpRequest& req) {
            return HttpResponse{200, {}, "Product payload for " + req.path +
                                         " (clientIp=" + req.headers.at("X-Forwarded-For") + ")"};
        },
        "product-v2-canary",
        [](const HttpRequest& req) {
            return HttpResponse{200, {}, "[CANARY v2] Product payload for " + req.path};
        },
        /*canaryPercent=*/50,
        /*cacheTtlSec=*/30
    });

    proxy.addRoute(RouteConfig{
        "/orders",
        "order-service",
        [](const HttpRequest& req) {
            return HttpResponse{201, {{"Cache-Control", "no-store"}}, "Order created"};
        },
        "", nullptr, 0, 0
    });

    // Request 1: Client attempts to spoof X-Forwarded-For -> proxy overwrites with real peer IP
    HttpRequest r1{"GET", "/products/42", {{"X-Forwarded-For", "9.9.9.9"}}, ""};
    auto res1 = proxy.handleRequest("198.51.100.25", r1, 100);
    cout << "Req 1: status=" << res1.statusCode << " cache=" << res1.headers["X-Cache"]
         << " pool=" << res1.headers["X-Upstream-Pool"] << " body=" << res1.body << "\n";

    // Request 2: Served directly from Reverse Proxy edge cache (t=110s < 130s)
    auto res2 = proxy.handleRequest("198.51.100.99", {"GET", "/products/42", {}, ""}, 110);
    cout << "Req 2: status=" << res2.statusCode << " cache=" << res2.headers["X-Cache"]
         << " body=" << res2.body << "\n";

    // Request 3: POST /orders bypasses cache
    auto res3 = proxy.handleRequest("198.51.100.25", {"POST", "/orders", {}, "{}"}, 115);
    cout << "Req 3: status=" << res3.statusCode << " pool=" << res3.headers["X-Upstream-Pool"]
         << " body=" << res3.body << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread reverse_proxy.cpp -o reverse_proxy
./reverse_proxy
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Edge Header Sanitization (`req.headers["X-Forwarded-For"] = clientPeerIp`):** Prevents clients from spoofing arbitrary IPs to bypass IP-based rate limits or geo-restrictions downstream.
- **Longest-Prefix L7 Routing:** Matching `path.rfind(r.pathPrefix, 0) == 0` with `bestLen` ensures specific sub-paths (e.g., `/products/featured`) take precedence over broader prefixes (`/products`).
Topic 10: HTTP/HTTPS, TLS Handshake, TCP vs. UDP & Checksums
