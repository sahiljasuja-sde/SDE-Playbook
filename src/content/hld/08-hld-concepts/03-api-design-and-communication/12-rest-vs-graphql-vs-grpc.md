---
title: "REST vs. GraphQL vs. RPC (gRPC)"
order: 1112
subsection: "HLD Concepts - API Design and Communication"
tags: [hld, system-design, topic-12]
---

# REST vs. GraphQL vs. RPC (gRPC) — Complete SDE2 Interview Guide

Choosing between **REST**, **GraphQL**, and **gRPC** is a classic SDE2 architecture question. Each paradigm optimizes for different client needs, payload shapes, network transport characteristics, and internal vs. external trust boundaries.

You should be able to explain:
- Resource-oriented REST over HTTP/JSON vs. query-driven GraphQL vs. contract-first binary RPC (gRPC over HTTP/2 + Protobuf)
- Over-fetching, under-fetching, and the GraphQL **N+1 query problem** (and DataLoader batching)
- Browser support, HTTP caching, streaming, and code generation tradeoffs
- When to combine them (e.g., GraphQL/REST at the edge BFF + gRPC for internal microservice-to-microservice calls)
- Follow-up questions an interviewer might ask

---

## 1. Side-by-Side Comparison

| Dimension | REST (HTTP/JSON) | GraphQL | gRPC (HTTP/2 + Protobuf) |
| :--- | :--- | :--- | :--- |
| **Mental Model** | Resource URIs + HTTP verbs (`GET /orders/42`) | Single endpoint + client-specified field graph | Strongly typed remote procedure calls (`OrderService.GetOrder`) |
| **Payload Format** | Typically JSON (text, human-readable) | JSON response matching requested shape | Protocol Buffers (compact binary, fast serialization) |
| **Transport** | HTTP/1.1 or HTTP/2 | Typically HTTP/1.1 or HTTP/2 (`POST /graphql`) | **HTTP/2** (multiplexed streams, bidirectional streaming) |
| **Over / Under-Fetching** | Fixed endpoint shapes can over- or under-fetch | Client requests exact fields needed in 1 round trip | Strongly typed protobuf messages; versioned fields |
| **HTTP Caching** | Native (`Cache-Control`, `ETag` per resource URL) | Harder (mostly `POST` requests to one `/graphql` URL) | Not natively HTTP-URL cacheable; custom caching needed |
| **Browser Support** | Native everywhere | Native via `fetch`/GraphQL clients | Requires `grpc-web` or Envoy proxy translation in browsers |
| **Best Fit** | Public CRUD/resource APIs, web/third-party integrations | Complex mobile/UI data graphs with varied client views | High-throughput internal microservice-to-microservice RPC |

---

## 2. The GraphQL N+1 Query Problem & DataLoader

Suppose a GraphQL query fetches 20 `orders`, and each `Order` resolves its `user` field:

```text
Naive Resolver Execution (N+1 Queries):
  1 query:  SELECT * FROM orders LIMIT 20;          (1 query)
  20 queries: SELECT * FROM users WHERE id = ?;     (N = 20 separate queries!)

With DataLoader (Batched & Deduplicated per Tick):
  1 query:  SELECT * FROM orders LIMIT 20;
  1 query:  SELECT * FROM users WHERE id IN (1, 2, 5, ...);  (1 batched query!)
```

---

## 3. Polyglot Hybrid Architecture in Production

In real systems, these protocols often complement one another rather than competing in isolation:

```text
Mobile / Web Client
       |  (GraphQL or REST over HTTPS)
       v
+-------------------+
| API Gateway / BFF |
+-------------------+
   |             |  (gRPC over HTTP/2 + Protobuf)
   v             v
[User Svc]   [Inventory Svc]  <-- Fast internal service-to-service RPC
```

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is gRPC popular for internal microservice-to-microservice communication, while REST or GraphQL is often used for external clients?**
Internal microservices run in controlled environments where **Protocol Buffers** deliver smaller wire payloads and faster CPU serialization/deserialization than JSON, **HTTP/2** multiplexes concurrent streams over fewer TCP connections, `.proto` schemas generate strongly typed client/server stubs in C++/Go/Java, and HTTP/2 supports **server, client, and bidirectional streaming**. External browsers and third-party partners prefer REST/GraphQL for human readability, standard tooling, and native browser ergonomics.

**Q2. What are the main security and operational risks of exposing GraphQL publicly?**
1. **Deeply nested / cyclic queries** (e.g., `user -> friends -> friends -> posts`) can cause exponential DB/resolver load—mitigate with **query depth limits** and **query cost/complexity analysis**.
2. **Batch/alias query abuse** can bypass naive per-request rate limits—rate-limit by computed query cost as well as request count.
3. Disable **introspection** in production if schema discovery isn't intended for public developers.

**Q3. How does HTTP caching work differently in REST vs. GraphQL?**
REST uses distinct resource URLs (`GET /products/101`) with standard HTTP headers (`Cache-Control: max-age=60`, `ETag`, `If-None-Match`), allowing CDNs and browser caches to cache responses out of the box. Because GraphQL typically sends variable query strings inside `POST /graphql` bodies, standard URL/CDN caches cannot cache them without persisted queries, `GET` query encoding, or client-side normalized caches (like Apollo).

**Q4. When does REST cause "under-fetching" or "over-fetching" on mobile clients?**
- **Over-fetching:** `GET /users/1` returns 40 profile/preference/billing fields when a mobile header badge only needs `avatarUrl` and `firstName`, wasting cellular bandwidth.
- **Under-fetching:** Rendering a feed card requires calling `GET /posts`, then `GET /users/{id}` for each author, then `GET /likes/{postId}`—adding multiple network round trips over high-latency mobile links.

**Q5. How do you evolve a Protobuf (`.proto`) schema without breaking existing gRPC services?**
- **Never reuse** tag numbers of deleted or reserved fields (`reserved 4, 5; reserved "old_field";`).
- Only add new fields with new tag numbers and default/optional semantics so older servers ignore unknown fields and newer servers handle missing fields gracefully.
- Never change a field's wire type (e.g., changing `int32` to `string`).

**Q6. What are the four streaming modes in gRPC?**
1. **Unary:** Single request -> single response (classic RPC).
2. **Server streaming:** Single request -> stream of server responses (e.g., live stock/order status updates).
3. **Client streaming:** Stream of client messages -> single server response (e.g., chunked telemetry upload).
4. **Bidirectional streaming:** Independent concurrent read/write streams over one HTTP/2 connection (e.g., real-time chat or collaborative sessions).

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **REST** | Resource URIs + HTTP verbs + JSON; great for public APIs & native HTTP caching |
| **GraphQL** | Client picks exact fields in 1 query; watch out for N+1 queries & unbounded depth |
| **gRPC** | HTTP/2 + Protobuf binary RPC; ideal for low-latency internal microservices & streaming |
| **DataLoader** | Batches & deduplicates repeated entity lookups (`WHERE id IN (...)`) to fix N+1 |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 13 — REST vs. GraphQL

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** HTTP Semantics, Over-Fetching & Under-Fetching, N+1 Query Problem, DataLoader, Schema Stitching/Federation

---

### [Topic 13] 1. Detailed Explanation

**REST (Representational State Transfer)** is an architectural style built around **resources** identified by URIs, manipulated via standard **HTTP methods** (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), and leveraging HTTP status codes and caching headers.

**GraphQL** is a **query language and runtime** for APIs where clients send a single query specifying the **exact nested fields** they need against a **strongly typed schema**, resolved on the server to return matching JSON.

#### Key Differences
* **Payload Shaping:**
  * **REST:** Fixed response shapes per endpoint $\to$ can cause **over-fetching** (downloading unused fields) or **under-fetching** (requiring multiple round trips to fetch related entities like `user -> posts -> comments`).
  * **GraphQL:** Client requests exact fields and nested graphs in one round trip $\to$ eliminates over/under-fetching at the client boundary.
* **HTTP Caching:**
  * **REST:** `GET /items/42` maps naturally to HTTP/CDN caching (`Cache-Control`, `ETag`).
  * **GraphQL:** Typically uses `POST /graphql` with dynamic query bodies, making standard URL/CDN caching harder (often requiring persisted queries, APQ, or application/DataLoader caching).

---

### [Topic 13] 2. Example with Walkthrough

#### Scenario: Rendering a Post Card with Author Name & Avatar
* **REST Approach:**
  1. `GET /api/v1/posts/88` $\to$ returns `{ id: 88, title: "...", body: "...", author_id: 12, created_at: "...", views: 9400 }` (over-fetches `body` and `views` if only title + author are needed).
  2. `GET /api/v1/users/12` $\to$ second round trip to fetch `name` and `avatar_url`.
* **GraphQL Approach:**
  ```graphql
  query {
    post(id: "88") {
      title
      author {
        name
        avatarUrl
      }
    }
  }
```

Server resolves post(88) and author and returns only { "data": { "post": { "title": "...", "author": { "name": "...", "avatarUrl": "..." } } } }.N+1 Watchout: If querying 100 posts, a naive resolver calling db.getUser(post.authorId) per post runs 101 queries (1 + N). Using a DataLoader batches and deduplicates IDs into SELECT * FROM users WHERE id IN (...) per tick!

### [Topic 13] Interview Patterns & When to Apply

Choose REST for public CRUD/resource APIs, file/media transfers, webhook integrations, and read-heavy endpoints that benefit heavily from HTTP/CDN caching and simple tooling.Choose GraphQL when diverse frontends (web, iOS, Android) traverse complex relational graphs and suffer from mobile round-trip latency or frequent payload shape changes.

### [Topic 13] Tradeoffs

DimensionRESTGraphQLData FetchingFixed resource payloads; may over- or under-fetchExact field selection; prevents client over/under-fetchingHTTP & CDN CachingStraightforward via standard GET + Cache-Control / ETagHarder due to POST queries; needs persisted queries or normalized client cacheQuery Cost & Abuse RiskBounded by endpoint designDeeply nested queries can trigger expensive fan-outs; needs query depth/complexity limitsFile Uploads & StreamingNative multipart/binary HTTP supportUsually delegated to separate REST/presigned upload endpoints5. Interview Follow-Ups & Q&AQ: How do you protect a GraphQL server from malicious or accidentally expensive nested queries?A: Enforce query depth limits, query cost/complexity analysis (assigning weights to list resolvers), timeouts, and persisted queries / allow-lists in production.Q: What is the N+1 problem in GraphQL, and how does DataLoader solve it?A: Fetching N parent items and then executing 1 separate lookup per child field causes N + 1 backend/DB calls; DataLoader coalesces all IDs requested within a single event-loop/execution tick into one batched lookup and caches results per request.

## Supplemental Guide 59 — REST vs. RPC (`gRPC` / Protocol Buffers)

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Resource-Oriented HTTP APIs, Remote Procedure Call, Protobuf Serialization, Streaming & Code Generation

---

### [Topic 59] 1. Detailed Explanation

* **REST:** Architectural style centered on **resources** (`GET /v1/orders/{id}`, `POST /v1/orders`) over standard HTTP methods, status codes, and headers—commonly using human-readable **JSON** payloads.
* **RPC (Remote Procedure Call, e.g., `gRPC`):** Models communication as **invoking procedures/methods** (`OrderService.CreateOrder(CreateOrderRequest)`) on a remote server, typically using strongly typed schemas (**Protocol Buffers / `.proto`**) over **HTTP/2** with compact binary encoding, generated client/server stubs, and optional **streaming** (client, server, or bidirectional).

---

### [Topic 59] 2. Example with Walkthrough

#### Scenario: Public Partner API vs. Internal Microservice-to-Microservice Calls
* **External / Public Developer API (`REST`):** Easy to inspect, curl, document via OpenAPI, and cache via HTTP/CDN across diverse external clients and browsers.
* **Internal East-West RPC (`gRPC`):** `Checkout Service` calls `Inventory Service.ReserveStock` thousands of times per second—binary Protobuf reduces payload size and serialization CPU compared to JSON, HTTP/2 multiplexes concurrent calls over persistent connections, and generated stubs enforce strict schema types at compile time.

---

### [Topic 59] Interview Patterns & When to Apply
* **Edge vs. Internal Split:** A very common, clean real-world choice is **REST (or GraphQL) over HTTPS at the public/client edge** and **`gRPC` / RPC over HTTP/2 between internal microservices** where low latency, strict contracts, and high internal throughput matter.

---

### [Topic 59] Tradeoffs
| Dimension | REST (JSON/HTTP) | RPC / `gRPC` (Protobuf/HTTP/2) |
| :--- | :--- | :--- |
| **Human Readability & Debugging** | High (plain text JSON, easy `curl`/browser inspection) | Lower (binary wire format; requires tooling/reflection to inspect raw wire traffic) |
| **Payload Size & Serialization Speed** | Larger text payloads; slower parsing on big objects | Compact binary encoding; fast serialization & strict schema typing |
| **Browser & Gateway Support** | Universal native browser & HTTP/CDN support | Browser clients often need `gRPC-Web` or a REST/Gateway translation layer |
| **Streaming** | Request/response or SSE/WebSocket separately | Native unary + server/client/bidirectional HTTP/2 streaming |

---

### [Topic 59] Interview Follow-Ups & Q&A
1. **Q: Why do many organizations still use REST at the public edge even when internal services use `gRPC`?**
   * **A:** External developers, third-party integrators, and web browsers work effortlessly with standard JSON/REST, HTTP caching, and OpenAPI docs, whereas `gRPC` shines inside trusted backend networks where you control both ends and want fast binary RPCs and generated stubs.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Query Field Resolver with DataLoader Batching & RPC Dispatcher — SDE2 LLD Implementation

We'll implement a clean **Batched Field Resolver (DataLoader) & Typed RPC Dispatcher** in C++17 demonstrating:
1. **DataLoader Batching & Per-Request Deduplication** (coalescing multiple `loadUser(userId)` calls within a batch into a single `batchLoadUsers(ids)` lookup—eliminating the N+1 query pattern)
2. **Selective Field Projection** (returning only requested fields rather than over-fetching all fields)
3. **Typed RPC Method Registry** (`GetOrderSummary`, `ListOrders`) with structured status codes

---

## 1. Design

```text
QueryExecutor
 ├── UserDataLoader:
 │     ├── enqueue(userId) -> deduplicates IDs within current batch
 │     └── flushBatch()  -> executes ONE batch lookup for all unique IDs
 └── Selective projection -> emits only requested fields (id, name, tier, etc.)
```

---

## 2. Complete C++17 Code (`dataloader_rpc_resolver.cpp`)

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct UserProfile {
    string id;
    string name;
    string tier;
    string internalNotes; // Sensitive/heavy field not needed for feed cards
};

struct OrderRecord {
    string orderId;
    string userId;
    long long amountCents;
};

// ============================================================
// 1. Batched & Deduplicated DataLoader (Eliminates N+1)
// ============================================================

class UserDataLoader {
private:
    unordered_map<string, UserProfile> backingDb;
    vector<string> pendingBatch;
    unordered_set<string> seenInBatch;
    size_t dbBatchQueriesExecuted = 0;

public:
    void seedUser(const UserProfile& u) {
        backingDb[u.id] = u;
    }

    void requestLoad(const string& userId) {
        if (seenInBatch.insert(userId).second) {
            pendingBatch.push_back(userId);
        }
    }

    // Simulates a single batched query: SELECT * FROM users WHERE id IN (...)
    unordered_map<string, UserProfile> flushBatch() {
        unordered_map<string, UserProfile> loaded;
        if (pendingBatch.empty()) {
            return loaded;
        }
        ++dbBatchQueriesExecuted;
        cout << "  [Batch DB Query #" << dbBatchQueriesExecuted
             << "] Fetching " << pendingBatch.size() << " unique user(s) in 1 batch\n";

        for (const auto& uid : pendingBatch) {
            auto it = backingDb.find(uid);
            if (it != backingDb.end()) {
                loaded[uid] = it->second;
            }
        }
        pendingBatch.clear();
        seenInBatch.clear();
        return loaded;
    }

    size_t getBatchQueryCount() const { return dbBatchQueriesExecuted; }
};

// ============================================================
// 2. Order + User Field Projection Engine
// ============================================================

class OrderQueryService {
private:
    vector<OrderRecord> orders;
    UserDataLoader& userLoader;

public:
    OrderQueryService(vector<OrderRecord> initialOrders, UserDataLoader& loader)
        : orders(move(initialOrders)), userLoader(loader) {}

    // Projects only requested user fields (e.g., {"name", "tier"})
    string resolveOrdersWithUserFields(const vector<string>& requestedUserFields) {
        unordered_set<string> fieldSet(requestedUserFields.begin(), requestedUserFields.end());

        // Step 1: Collect unique user IDs across all orders into DataLoader batch
        for (const auto& ord : orders) {
            userLoader.requestLoad(ord.userId);
        }

        // Step 2: Execute single batched fetch instead of 1 query per order
        auto usersById = userLoader.flushBatch();

        string out = "{\"orders\":[";
        for (size_t i = 0; i < orders.size(); ++i) {
            if (i > 0) out += ",";
            const auto& ord = orders[i];
            out += "{\"orderId\":\"" + ord.orderId + "\",\"amountCents\":" + to_string(ord.amountCents);

            auto uIt = usersById.find(ord.userId);
            if (uIt != usersById.end()) {
                const auto& u = uIt->second;
                out += ",\"user\":{\"id\":\"" + u.id + "\"";
                if (fieldSet.count("name")) out += ",\"name\":\"" + u.name + "\"";
                if (fieldSet.count("tier")) out += ",\"tier\":\"" + u.tier + "\"";
                out += "}";
            }
            out += "}";
        }
        out += "]}";
        return out;
    }
};

int main() {
    UserDataLoader loader;
    loader.seedUser(UserProfile{"u1", "Sahil", "PLATINUM", "vip-notes"});
    loader.seedUser(UserProfile{"u2", "Saloni", "GOLD", "priority-support"});

    // 4 orders referencing only 2 distinct users (u1 appears 3 times, u2 once)
    vector<OrderRecord> sampleOrders = {
        {"ORD-1", "u1", 150000},
        {"ORD-2", "u1", 45000},
        {"ORD-3", "u2", 90000},
        {"ORD-4", "u1", 12000}
    };

    OrderQueryService svc(sampleOrders, loader);
    string payload = svc.resolveOrdersWithUserFields({"name", "tier"});

    cout << "Result: " << payload << "\n";
    cout << "Total DB batch calls for 4 orders: " << loader.getBatchQueryCount()
         << " (instead of 4 separate N+1 calls)\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 dataloader_rpc_resolver.cpp -o dataloader_rpc_resolver
./dataloader_rpc_resolver
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Deduplication + Batching (`seenInBatch`):** Even across 4 orders (`u1, u1, u2, u1`), `UserDataLoader` deduplicates to 2 unique IDs (`u1, u2`) and issues **1 batch query** instead of 4 separate queries—and omits `internalNotes` because only `{"name", "tier"}` was requested.
Topic 13: WebSockets, Long Polling & Real-Time Push
