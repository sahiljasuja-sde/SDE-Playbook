---
title: "APIs & API Gateway"
order: 1111
subsection: "HLD Concepts - API Design and Communication"
tags: [hld, system-design, topic-11]
---

# APIs & API Gateway — Complete SDE2 Interview Guide

In microservices architectures, APIs define the formal contracts between clients and backend services, while an **API Gateway** sits at the edge to centralize cross-cutting concerns—authentication, authorization, rate limiting, routing, TLS termination, request/response transformation, and observability—so individual backend services don't reimplement them inconsistently.

You should be able to explain:
- What API contracts are and why versioning, backward compatibility, and pagination matter
- What an API Gateway does and how it differs from a pure Load Balancer or Reverse Proxy
- Edge vs. internal service-to-service traffic routing and Backend-for-Frontend (BFF) patterns
- Avoiding API Gateway bottlenecks, single points of failure, and business-logic leakage
- Follow-up questions an interviewer might ask

---

## 1. Role of an API Gateway in Microservices

Without an API Gateway, mobile and web clients must know the exact addresses, auth mechanisms, and schemas of dozens of internal microservices—creating tight coupling, chatty client round-trips, and duplicated security checks:

```text
                      Mobile / Web / Partner Clients
                                    |
                                    v
                       +------------------------+
                       |      API Gateway       |
                       |  - AuthN / AuthZ (JWT) |
                       |  - Rate Limiting       |
                       |  - Routing & BFF Agg   |
                       |  - TLS & Metrics       |
                       +------------------------+
                         /          |          \
                        v           v           v
                  [Order Svc]  [Catalog Svc] [User Svc]
```

**Key interview point:** An API Gateway should handle **edge/cross-cutting infrastructure concerns**, not core business rules or domain transactions.

---

## 2. API Gateway vs. Load Balancer vs. Reverse Proxy

| Dimension | Load Balancer | Reverse Proxy | API Gateway |
| :--- | :--- | :--- | :--- |
| **Primary Job** | Distribute traffic across healthy instances (L4/L7) | Mediate server side: TLS, caching, compression, routing | API lifecycle & edge policies: AuthN/Z, quotas, routing, aggregation |
| **Protocol Awareness** | L4 (TCP/UDP) or L7 (HTTP/gRPC) | Primarily L7 (HTTP/HTTPS) | Application/API-aware (REST, GraphQL, gRPC, JWTs, API keys) |
| **Typical Examples** | AWS NLB/ALB, HAProxy, LVS | NGINX, Envoy, Varnish | Kong, Envoy Gateway, AWS API Gateway, Apigee |

---

## 3. API Design Essentials: Versioning, Pagination & Backward Compatibility

1. **API Versioning:** Expose `/v1/orders` and `/v2/orders` (or header/media-type versioning) so breaking schema changes don't break older mobile apps still in the wild.
2. **Cursor vs. Offset Pagination:**
   - **Offset pagination (`?limit=20&offset=100000`):** Scans and discards 100,000 rows (`O(offset + limit)`), and suffers from **duplicate/skipped items** when new records insert concurrently.
   - **Cursor / Keyset pagination (`?limit=20&cursor=eyJpZCI6OTg0fQ`):** Uses an indexed monotonic column (`WHERE id < last_seen_id ORDER BY id DESC LIMIT 20`), giving consistent $O(\log N)$ performance even on deep pages.
3. **Backward Compatibility:** Add optional fields rather than renaming/removing existing response fields; tolerate unknown fields on consumers.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Can an API Gateway become a Single Point of Failure or a latency/throughput bottleneck?**
Yes, if deployed as a single instance or if it performs heavy synchronous aggregation/auth lookups on every request. Mitigate by running stateless gateway instances horizontally across multiple AZs/regions, caching JWT public keys and rate-limit decisions locally/in Redis, and keeping gateway filters lightweight.

**Q2. What is the Backend-for-Frontend (BFF) pattern, and when does it beat a single generic gateway?**
Mobile clients often need compact, aggregated payloads over spotty networks, while web dashboards or partner APIs need richer schemas or strict rate tiers. A **BFF** tailors gateway aggregation/shaping per client type (`mobile-bff`, `web-bff`) so one client's payload requirements don't bloat another client's responses.

**Q3. Where should token validation (JWT/OAuth) happen—at the API Gateway or inside each microservice?**
Validate JWT signatures, expiry (`exp`), issuer (`iss`), and audience (`aud`) at the **API Gateway** to reject unauthenticated traffic early at the edge. Inside microservices, still enforce **fine-grained authorization (AuthZ)** (e.g., *"Does `user_id=42` own `order_id=990`?"*) and verify internal mTLS/service identity so a compromised internal hop cannot bypass ownership checks.

**Q4. Why is cursor-based pagination preferred over offset pagination for live feeds and timelines?**
In a live feed where new posts arrive every second, offset pagination shifts rows under your feet—causing a user paging from page 1 to page 2 to see duplicate posts or skip items—and degrades linearly as offsets grow large. Cursor pagination anchors to the exact last seen item/timestamp.

**Q5. How do you handle breaking changes without forcing immediate downtime on clients?**
Introduce a new version (`/v2/...`), run `v1` and `v2` side-by-side with deprecation headers (`Sunset`, `Deprecation`), monitor `v1` traffic metrics until near-zero, communicate a sunset timeline, and retire `v1` only after migration completes.

**Q6. What is the difference between Authentication (AuthN) and Authorization (AuthZ)?**
- **Authentication:** Verifying *who* the caller is (e.g., validating a Bearer token or API key).
- **Authorization:** Verifying *what* that authenticated identity is allowed to do on a specific resource (e.g., `role == ADMIN` or `resource.ownerId == caller.userId`).

**Q7. Why should you avoid putting business orchestration (like multi-step order saga logic) inside an API Gateway?**
Embedding domain workflows inside the gateway couples edge routing to business releases, makes testing/debugging harder, and turns the gateway into a distributed monolith. Keep business orchestration in dedicated domain services or workflow orchestrators.

**Q8. How should error responses be structured across a microservices API?**
Return consistent HTTP status codes (`400` client validation error, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `429` rate limited, `500/503` server/upstream failure) paired with a structured JSON error body containing an error code, human-readable message, and `requestId` / `traceId` for support debugging.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **API Gateway** | Edge entry point enforcing AuthN, rate limits, routing, and telemetry |
| **BFF Pattern** | Dedicated gateway/aggregation layer tailored to Web vs. Mobile clients |
| **Cursor Pagination** | Uses keyset/cursor instead of `OFFSET` for stable deep-page performance |
| **AuthN vs. AuthZ** | Identity verification vs. resource/action permission enforcement |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 11 — APIs (Application Programming Interfaces)

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Contracts & Schemas, Pagination, Versioning, Error Semantics, Backward Compatibility

---

### [Topic 11] 1. Detailed Explanation

An **API (Application Programming Interface)** is a formal contract defining how software components communicate—specifying **endpoints/operations**, **input/output data schemas**, **authentication/authorization rules**, **error formats**, and **behavioral guarantees** (such as idempotency, timeouts, and pagination).

#### Core Pillars of Production APIs
1. **Explicit Contracts & Serialization:** `OpenAPI` / `JSON Schema` for HTTP/JSON APIs, or `Protocol Buffers` (`.proto`) for strongly typed `gRPC` RPCs—enabling code generation, validation at boundaries, and clear client-server decoupling.
2. **Pagination:** Never return unbounded lists (`SELECT * FROM orders` without limit).
   * **Offset / Limit (`?limit=20&offset=40`):** Simple, supports jumping to page `k`, but suffers from **page drift** (duplicate or skipped items when new rows are inserted) and **slow deep offsets** (`OFFSET 100000` scans and discards `100,000` rows).
   * **Cursor / Keyset Pagination (`?limit=20&after=<opaque_cursor>`):** Encodes the sort key of the last returned item (e.g., `(created_at, id)`); **stable under live inserts/deletes** and uses index range scans in $O(\log N)$ time.
3. **API Versioning:** Clients upgrade at different speeds than servers. Common strategies: **URI path** (`/v1/payments`), **header** (`API-Version: 2026-01-01`), or **additive evolution** (adding optional fields while never removing/repurposing existing fields).
4. **Standardized Error Responses:** Return consistent machine-readable error codes (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `502`, `503`, `504`), unique `request_id`s for tracing, and actionable messages.

---

### [Topic 11] 2. Example with Walkthrough

#### Scenario: Cursor-Paginated Activity Feed Endpoint
* **Request:** `GET /v1/users/u_109/activities?limit=2`
* **Response:**
  ```json
  {
    "items": [
      { "id": "act_902", "type": "ORDER_PLACED", "ts": "2026-12-04T10:15:00Z" },
      { "id": "act_901", "type": "PAYMENT_CAPTURED", "ts": "2026-12-04T10:14:10Z" }
    ],
    "pagination": {
      "next_cursor": "eyJ0cyI6IjIwMjYtMTItMDRUMTA6MTQ6MTBaIiwiaWQiOiJhY3RfOTAxIn0=",
      "has_more": true
    }
  }
```

Next Call: Client passes ?limit=2&after=<next_cursor>. Server decodes (ts, id) and queries (ts, id) < ('2026-12-04T10:14:10Z', 'act_901') using a composite B-tree index—even if 10 brand-new events arrive at the top in the meantime, no items are duplicated or skipped.

### [Topic 11] Interview Patterns & When to Apply

High-Frequency / Real-Time Feeds: Always default to cursor pagination for timelines, chat histories, transaction ledgers, and search/feed streams; reserve offset pagination for small admin tables or static catalogs.Strict Backward Compatibility: Treat external API schemas like public ABI contracts—require new fields to be optional or have safe defaults, and deprecate old versions with advance sunset windows and telemetry.

### [Topic 11] Tradeoffs

API Pattern / ChoiceStrengthTradeoff / CostCursor PaginationConstant-time seek via index; immune to live insert driftCannot jump directly to arbitrary page number NOffset PaginationEasy UI page numbers (Page 1, 2, 3...)Slow on deep offsets; skips/duplicates rows during concurrent writesURI Path Versioning (/v1/...)Immediately visible in logs, routing, and docsCan duplicate routing/code if many versions stay activeStrongly Typed Schemas (Protobuf)Compact wire size, fast parsing, strict type safetyLess human-readable over raw curl/browser than JSON; requires build toolchain5. Interview Follow-Ups & Q&AQ: Why should pagination cursors be opaque base64/encrypted tokens rather than raw database IDs or timestamps?A: Opaque cursors prevent clients from hardcoding or scraping internal primary key sequences/timestamps and let you change the underlying sort key (e.g., from id to (created_at, id)) without breaking client contracts.Q: How do you distinguish a client error (4xx) from a transient server error (5xx) in retry logic?A: Never blindly retry 400/401/403/404/422 (retrying invalid input or bad auth just wastes work); retry transient 429 (respecting Retry-After) and 502/503/504 responses with backoff and jitter.

## Supplemental Guide 12 — API Gateway

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Reverse Proxy, Service Mesh, Authentication & JWT, Rate Limiting, Request Aggregation

---

### [Topic 12] 1. Detailed Explanation

An **API Gateway** is a centralized ingress entry point that sits between external clients and internal microservices, handling **cross-cutting API concerns** so individual backend services don't have to re-implement them.

#### Core Responsibilities of an API Gateway
1. **Dynamic Routing & Protocol Translation:** Routes external HTTPS/REST/GraphQL requests to internal HTTP/REST or `gRPC` services based on path, method, headers, or host.
2. **Authentication & Authorization:** Verifies API keys, OAuth2/OIDC JWT tokens/signatures, or mTLS identities, and attaches normalized user/tenant claims (`X-User-Id`, `X-Roles`) to downstream headers.
3. **Rate Limiting & Quota Enforcement:** Throttles abusive or runaway clients per IP, API key, or tenant before load reaches downstream databases.
4. **Request/Response Aggregation & Transformation:** Combines multiple microservice calls into a single client response (BFF — *Backend for Frontend*) or adapts payload shapes for mobile vs. web clients.
5. **Observability & Resilience:** Emits centralized access logs, latency metrics, distributed trace headers (`traceparent`), timeouts, and circuit-breaking/fallback responses.

---

### [Topic 12] 2. Example with Walkthrough

#### Scenario: Mobile Home Screen Aggregation via API Gateway
* **Without API Gateway:** Mobile app makes `4` separate round trips over cellular networks (`GET /users/me`, `GET /wallet/balance`, `GET /notifications/unread`, `GET /promotions`), multiplying TLS/mobile radio latency and auth checks.
* **With API Gateway:**
  1. Mobile app sends one `GET /v1/home` with `Authorization: Bearer <jwt>`.
  2. Gateway validates JWT signature & expiry (`< 2 ms`) and checks per-user rate limit.
  3. Gateway fans out parallel internal calls to `User`, `Wallet`, `Notification`, and `Promo` services with tight per-service timeouts (`100 ms`).
  4. Gateway merges results (substituting a cached/empty fallback if non-critical `Promo` times out) and returns one compact JSON response.

---

### [Topic 12] Interview Patterns & When to Apply
* **Edge vs. East-West Traffic Split:** Use an **API Gateway** at the **North-South edge** (external client $\to$ internal cluster) and a **Service Mesh** (sidecar proxies like `Envoy`) for **East-West traffic** (service $\to$ service inside the cluster).
* **Avoid Business Logic Bloat:** Keep the gateway focused on routing, auth, rate limiting, and light aggregation—never embed complex domain state machines or heavy synchronous fan-outs that turn the gateway into a bottleneck.

---

### [Topic 12] Tradeoffs
| Aspect | Using an API Gateway | Direct Client-to-Service / Raw Reverse Proxy |
| :--- | :--- | :--- |
| **Cross-Cutting Consistency** | Single place for auth, rate limiting, logging, and CORS | Each service must implement/maintain auth & rate-limit logic |
| **Client Round Trips** | Can aggregate multiple calls into one edge request | Chatty clients over mobile networks face higher RTT overhead |
| **Latency & Bottleneck Risk** | Adds one network/processing hop; misconfiguration can affect all APIs | Fewer hops, but security/throttling policies risk inconsistency |
| **Operational Overhead** | Requires HA deployment, config rollout discipline, and latency monitoring | Simpler edge tier, but higher duplication across services |

---

### [Topic 12] Interview Follow-Ups & Q&A
1. **Q: How do you prevent an API Gateway from becoming a Single Point of Failure or performance bottleneck?**
   * **A:** Deploy it across multiple AZs behind an L4/L7 load balancer with horizontal autoscaling, keep auth/rate-limit checks fast (local cache or low-latency Redis), set strict timeouts, and avoid heavy CPU transformations on large payloads.
2. **Q: What is the difference between a *Backend for Frontend (BFF)* and a general *API Gateway*?**
   * **A:** A general API Gateway provides uniform routing, auth, and rate limiting across all consumers, whereas a **BFF** tailors aggregation and response schemas specifically to a single client experience (e.g., iOS app vs. partner webhook consumer).
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ API Gateway Pipeline (Auth, Routing, Cursor Pagination & Error Envelope) — SDE2 LLD Implementation

We'll implement a thread-safe **API Gateway Request Pipeline** in C++17 demonstrating:
1. **Ordered Middleware / Filter Chain** (`AuthFilter` -> `RoutingFilter` -> `UpstreamHandler` -> `ErrorEnvelopeFormatter`)
2. **Prefix + HTTP Method Route Matching** (`/v1/feeds` with cursor pagination, `/v1/orders` requiring auth)
3. **Cursor-Based Pagination** (`nextCursor` encoding the last returned item ID without offset drift)
4. **Standardized Error Responses** with `requestId` correlation

---

## 1. Design

```text
Incoming GatewayRequest (requestId, method, path, bearerToken, cursor, limit)
  ├── 1. AuthN Filter (validates token for protected routes -> 401 if missing/invalid)
  ├── 2. Route Match (method + pathPrefix -> handler)
  └── 3. Cursor Paginated Handler -> {items, nextCursor} or standardized error
```

---

## 2. Complete C++17 Code (`api_gateway_pipeline.cpp`)

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct GatewayRequest {
    string requestId;
    string method;
    string path;
    string authHeader; // e.g., "Bearer valid-token-sahil"
    optional<uint64_t> beforeIdCursor;
    size_t limit = 2;
};

struct GatewayResponse {
    int status;
    string body;
    string errorCode;
};

struct FeedItem {
    uint64_t id;
    string title;
};

class ApiGateway {
private:
    struct RouteEntry {
        string method;
        string pathPrefix;
        bool requiresAuth;
        function<GatewayResponse(const GatewayRequest&, const string& userId)> handler;
    };

    mutable mutex mtx;
    unordered_map<string, string> validTokens; // token -> userId
    vector<RouteEntry> routes;
    vector<FeedItem> feedItems; // Sorted ascending by ID

    static GatewayResponse makeError(int status, const string& code,
                                   const string& msg, const string& reqId) {
        return GatewayResponse{
            status,
            "{\"error\":\"" + code + "\",\"message\":\"" + msg +
                "\",\"requestId\":\"" + reqId + "\"}",
            code
        };
    }

public:
    ApiGateway() {
        validTokens["tok-sahil-123"] = "user_sahil";
        validTokens["tok-saloni-456"] = "user_saloni";

        // Seed sample items with IDs 1..5
        for (uint64_t i = 1; i <= 5; ++i) {
            feedItems.push_back(FeedItem{i, "System Design Note #" + to_string(i)});
        }

        // Register GET /v1/feeds (public read with cursor pagination)
        routes.push_back(RouteEntry{
            "GET", "/v1/feeds", false,
            [this](const GatewayRequest& req, const string&) -> GatewayResponse {
                uint64_t upperBound = req.beforeIdCursor.value_or(UINT64_MAX);
                vector<FeedItem> page;
                // Walk newest-first (descending ID)
                for (auto it = feedItems.rbegin(); it != feedItems.rend(); ++it) {
                    if (it->id < upperBound) {
                        page.push_back(*it);
                        if (page.size() == req.limit) break;
                    }
                }
                string json = "{\"items\":[";
                for (size_t i = 0; i < page.size(); ++i) {
                    if (i > 0) json += ",";
                    json += "{\"id\":" + to_string(page[i].id) +
                            ",\"title\":\"" + page[i].title + "\"}";
                }
                json += "]";
                if (!page.empty()) {
                    json += ",\"nextCursor\":" + to_string(page.back().id);
                }
                json += "}";
                return GatewayResponse{200, json, ""};
            }
        });

        // Register POST /v1/orders (protected write)
        routes.push_back(RouteEntry{
            "POST", "/v1/orders", true,
            [](const GatewayRequest& req, const string& userId) -> GatewayResponse {
                return GatewayResponse{
                    201,
                    "{\"status\":\"CREATED\",\"userId\":\"" + userId +
                        "\",\"requestId\":\"" + req.requestId + "\"}",
                    ""
                };
            }
        });
    }

    GatewayResponse dispatch(const GatewayRequest& req) const {
        lock_guard<mutex> lk(mtx);

        const RouteEntry* matched = nullptr;
        size_t bestLen = 0;
        for (const auto& r : routes) {
            if (r.method == req.method && req.path.rfind(r.pathPrefix, 0) == 0 &&
                r.pathPrefix.size() > bestLen) {
                matched = &r;
                bestLen = r.pathPrefix.size();
            }
        }

        if (!matched) {
            return makeError(404, "ROUTE_NOT_FOUND", "No route matches request", req.requestId);
        }

        string userId;
        if (matched->requiresAuth) {
            const string prefix = "Bearer ";
            if (req.authHeader.rfind(prefix, 0) != 0) {
                return makeError(401, "UNAUTHORIZED", "Missing Bearer token", req.requestId);
            }
            string token = req.authHeader.substr(prefix.size());
            auto tIt = validTokens.find(token);
            if (tIt == validTokens.end()) {
                return makeError(401, "INVALID_TOKEN", "Token expired or invalid", req.requestId);
            }
            userId = tIt->second;
        }

        return matched->handler(req, userId);
    }
};

int main() {
    ApiGateway gw;

    // 1. Page 1 of cursor-paginated feed (newest 2 items -> IDs 5, 4; nextCursor = 4)
    auto r1 = gw.dispatch(GatewayRequest{"req-1", "GET", "/v1/feeds", "", nullopt, 2});
    cout << "Page 1 (" << r1.status << "): " << r1.body << "\n";

    // 2. Page 2 using nextCursor = 4 -> IDs 3, 2; nextCursor = 2
    auto r2 = gw.dispatch(GatewayRequest{"req-2", "GET", "/v1/feeds", "", 4ULL, 2});
    cout << "Page 2 (" << r2.status << "): " << r2.body << "\n";

    // 3. Unauthenticated POST /v1/orders -> 401
    auto r3 = gw.dispatch(GatewayRequest{"req-3", "POST", "/v1/orders", "", nullopt, 1});
    cout << "Unauth (" << r3.status << "): " << r3.body << "\n";

    // 4. Authenticated POST /v1/orders -> 201
    auto r4 = gw.dispatch(GatewayRequest{"req-4", "POST", "/v1/orders", "Bearer tok-sahil-123", nullopt, 1});
    cout << "Auth   (" << r4.status << "): " << r4.body << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread api_gateway_pipeline.cpp -o api_gateway_pipeline
./api_gateway_pipeline
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Cursor Pagination Without Drift (`beforeIdCursor`):** Querying `id < upperBound` avoids `OFFSET` scans and stays consistent even if new items (`id = 6, 7`) are appended concurrently.
- **Fail-Fast AuthN Before Upstream Handler:** Unauthenticated requests are rejected with `401` and a `requestId` before ever invoking backend route logic.
Topic 12: REST vs. GraphQL vs. RPC (gRPC)
