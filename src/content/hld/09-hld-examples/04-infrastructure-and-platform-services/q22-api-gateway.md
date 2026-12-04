---
title: "Q22: Design an API Gateway"
order: 1322
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q22]
---

# Q22: Design an API Gateway — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
An API Gateway sits as a unified front-door entry point between external/internal clients and backend microservices, handling TLS/SSL termination, authentication/authorization, dynamic routing & protocol translation (e.g., REST/HTTP to gRPC), rate limiting, observability/logging, and resilience patterns (timeouts, retries, circuit breakers).

In Tier-1 interviews (Amazon, Netflix), Q22 tests **high-concurrency non-blocking I/O & stateless data-plane design**, **control plane vs. data plane separation for zero-downtime dynamic config updates**, **circuit breakers & bulkheads to stop cascading downstream failures**, and **service discovery & auth caching**.

---

## 2. Clarifying Questions to Ask First
Before designing the gateway data plane and control plane, clarify operational scope:
1. **Throughput & Protocols:** What is target peak QPS and p99 added gateway latency, and do we proxy HTTP/REST, gRPC, and/or WebSockets?
2. **Dynamic Config & Plugins:** How quickly must routing rules, rate limits, or auth/CORS policies propagate across gateway instances without restarts?
3. **Resilience & Downstream Coupling:** Should the gateway enforce request timeouts, bounded retries (only on idempotent/safe methods), and circuit breakers per upstream service?
4. **Edge vs. Internal:** Is this an external public edge gateway (with WAF/TLS/JWT/API-key checks) or an internal east-west service gateway?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a platform handles `100,000` avg QPS (`~300,000` peak QPS) across `50` microservices:
- **Gateway Added Latency Budget:** Because every external API call traverses the gateway, gateway processing overhead should stay tight (`~2–10 ms` p99)—meaning **authentication tokens/JWTs or API keys should be validated locally or via fast cached lookups**, not by calling an auth DB synchronously on every single request.
- **Fleet Sizing:** If each non-blocking event-loop gateway instance (Envoy / Netty / NGINX / Rust/Go proxy) sustains `~10,000–15,000` RPS with CPU/TLS headroom, `300,000` peak QPS requires roughly `20–30` gateway instances (with autoscaling + multi-AZ redundancy).

---

## 4. API Design & Data Model

### Control Plane / Admin Config API
- **Publish / Update Route & Policy:** `PUT /v1/gateway/routes/{route_id}` (`{"path_prefix": "/v1/orders", "upstream_service": "order-service", "timeout_ms": 500, "circuit_breaker": {"error_threshold": 0.5, "open_duration_sec": 15}}`) $\rightarrow$ versions config and pushes updates to data-plane gateways.

### Core Gateway Routing & Resilience Models
- **Route Entry:** `route_id`, `host_matcher`, `path_matcher`, `methods[]`, `upstream_cluster`, `auth_policy`, `rate_limit_rule_id`, `timeout_ms`, `retry_policy`.
- **Upstream Endpoint / Service Discovery:** `cluster_name`, `endpoints[]` (`ip:port`, `zone`, `weight`, `health_status` [`HEALTHY`, `UNHEALTHY`]).
- **Circuit Breaker State per Upstream/Route:** `CLOSED` (healthy), `OPEN` (fast-fail without hitting overloaded downstream), `HALF_OPEN` (probe limited requests to check recovery).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Clients] ---> [L4 LB / Anycast] ---> [API Gateway Data Plane (Event Loop / Non-Blocking I/O)]
                                         |-- (1) TLS Termination & Auth (JWT / Cached Key)
                                         |-- (2) Rate Limiter Middleware (Local/Redis)
                                         |-- (3) Circuit Breaker + Timeout + Idempotent Retry
                                         +-- (4) Service Discovery Route -> [Microservices]
                                                ^
                 [Control Plane / xDS / Config] +---- (Dynamic route & policy push, no restart)
```

### Real-World Examples & Industry Patterns
- **Envoy / Istio / Kong / Netflix Zuul:** Separate the **Control Plane** (where operators/services define routes, rate limits, and cluster weights) from the **Data Plane** (event-driven non-blocking workers serving live traffic using a hot in-memory routing table).
- **Circuit Breaker + Timeouts + Retries:** Retrying a timed-out request against an already-overloaded service multiplies load; combining tight per-hop timeouts, bounded retries (primarily for idempotent reads/requests), and **circuit breakers** lets unhealthy upstreams recover instead of cascading across the entire fleet.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Keep Data Plane Fast & Stateless:** *"I'll use non-blocking I/O gateway instances with an in-memory routing table and cached auth/rate-limit checks so per-request overhead stays minimal and instances scale horizontally."*
2. **Separate Control Plane from Data Plane:** *"Routing and policy changes are pushed asynchronously from a control plane (like xDS/config watch) into gateway memory so rules update in real time without restarting proxies."*
3. **Protect Downstream Services:** *"I'll enforce explicit upstream timeouts, circuit breakers, and capped retries on safe/idempotent calls so one slow or failing microservice doesn't exhaust gateway threads or cascade failures."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent one failing downstream microservice from causing cascading failures across the gateway?
Use **Circuit Breakers**, **explicit request timeouts**, and **bounded retries / bulkheads**:
- When a downstream service's error rate or timeout rate crosses a threshold over a rolling window, the circuit breaker trips from `CLOSED` to `OPEN` and immediately fails/falls back requests at the gateway without waiting on hung sockets.
- After a cool-down period, it enters `HALF_OPEN` and lets a small probe set through; if healthy, it closes again, or re-opens if probes fail.

### Follow-Up 2: How do you update gateway routing rules in real time without restarting gateway instances?
Store versioned configuration in a control-plane store and stream/push deltas over a **gRPC control stream (xDS-style) or config-watch mechanism** to data-plane instances. Gateways validate the new config snapshot in memory and swap the active routing table pointer atomically—zero restarts and zero dropped in-flight connections.

### Follow-Up 3: Why must retries at the API Gateway be restricted or tied to idempotency?
If a downstream service is slow (`> timeout`) rather than dead, blindly retrying `POST /payments` or `POST /orders` on every gateway timeout can double traffic or duplicate side effects; retries should be bounded, jittered, and limited to idempotent/retry-safe operations or requests carrying an `Idempotency-Key`.

<!-- HLD_CODE_TAB -->

# Q22: C++17 LLD Implementation & Interview Follow-Ups — API Gateway

## 1. LLD Design Overview
This C++17 implementation models a core **API Gateway Router, Atomic Dynamic Config Swap & Per-Upstream Circuit Breaker** with:
- **Atomic Route Table Snapshot Swap** (`updateRoutes`) allowing live routing/timeout changes without restarting or locking readers mid-swap.
- **Per-Upstream Circuit Breaker (`CLOSED` -> `OPEN` -> `HALF_OPEN`)** that trips on consecutive/windowed failures and probes recovery after `openDurationSec`.
- **Request Dispatch Pipeline** (`dispatch`) checking auth, route matching, circuit breaker state, and recording upstream success/failure.

---

## 2. Complete C++17 Code (`api_gateway_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <memory>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class CbState { CLOSED, OPEN, HALF_OPEN };

struct RouteConfig {
    string routeId;
    string pathPrefix;
    string upstreamCluster;
    int timeoutMs = 500;
    bool requiresAuth = true;
};

struct RoutingSnapshot {
    uint64_t version = 0;
    vector<RouteConfig> routes;
};

class CircuitBreaker {
private:
    CbState state = CbState::CLOSED;
    int consecutiveFailures = 0;
    int failureThreshold;
    long long openDurationSec;
    long long openedAtSec = 0;
    bool halfOpenProbeInFlight = false;

public:
    CircuitBreaker(int failThresh = 3, long long openSec = 10)
        : failureThreshold(max(1, failThresh)), openDurationSec(max<long long>(1, openSec)) {}

    bool allowRequest(long long nowSec) {
        if (state == CbState::CLOSED) {
            return true;
        }
        if (state == CbState::OPEN) {
            if ((nowSec - openedAtSec) >= openDurationSec) {
                state = CbState::HALF_OPEN;
                halfOpenProbeInFlight = true;
                return true; // Allow one probe request
            }
            return false; // Fast-fail while OPEN
        }
        // HALF_OPEN: allow only one concurrent probe
        if (!halfOpenProbeInFlight) {
            halfOpenProbeInFlight = true;
            return true;
        }
        return false;
    }

    void recordSuccess() {
        consecutiveFailures = 0;
        halfOpenProbeInFlight = false;
        state = CbState::CLOSED;
    }

    void recordFailure(long long nowSec) {
        halfOpenProbeInFlight = false;
        ++consecutiveFailures;
        if (state == CbState::HALF_OPEN || consecutiveFailures >= failureThreshold) {
            state = CbState::OPEN;
            openedAtSec = nowSec;
        }
    }

    string stateName() const {
        switch (state) {
            case CbState::CLOSED: return "CLOSED";
            case CbState::OPEN: return "OPEN";
            case CbState::HALF_OPEN: return "HALF_OPEN";
        }
        return "UNKNOWN";
    }
};

struct GatewayResponse {
    int httpStatus;
    string body;
};

class ApiGateway {
private:
    mutable mutex mtx;
    uint64_t configSeq = 0;
    shared_ptr<const RoutingSnapshot> activeRoutes;
    unordered_set<string> validTokens;
    unordered_map<string, CircuitBreaker> breakers;

    optional<RouteConfig> matchRouteLocked(const string& path) const {
        size_t bestLen = 0;
        optional<RouteConfig> best;
        for (const auto& r : activeRoutes->routes) {
            if (path.rfind(r.pathPrefix, 0) == 0 && r.pathPrefix.size() > bestLen) {
                bestLen = r.pathPrefix.size();
                best = r;
            }
        }
        return best;
    }

public:
    ApiGateway(int cbFailThresh = 3, long long cbOpenSec = 10)
        : activeRoutes(make_shared<const RoutingSnapshot>()) {
        (void)cbFailThresh;
        (void)cbOpenSec;
    }

    void registerToken(const string& token) {
        lock_guard<mutex> lk(mtx);
        validTokens.insert(token);
    }

    // Hot-swaps routing table without restarting gateway
    uint64_t applyRoutingConfig(const vector<RouteConfig>& newRoutes,
                                int cbFailThresh = 3,
                                long long cbOpenSec = 10) {
        lock_guard<mutex> lk(mtx);
        auto snap = make_shared<RoutingSnapshot>();
        snap->version = ++configSeq;
        snap->routes = newRoutes;
        activeRoutes = move(snap);

        for (const auto& r : newRoutes) {
            if (!breakers.count(r.upstreamCluster)) {
                breakers.emplace(r.upstreamCluster, CircuitBreaker(cbFailThresh, cbOpenSec));
            }
        }
        return activeRoutes->version;
    }

    // upstreamSimulator(cluster, timeoutMs) returns true on healthy response, false on failure/timeout
    template <typename UpstreamFn>
    GatewayResponse dispatch(const string& path,
                             const string& bearerToken,
                             long long nowSec,
                             UpstreamFn&& upstreamSimulator) {
        RouteConfig route;
        {
            lock_guard<mutex> lk(mtx);
            auto rOpt = matchRouteLocked(path);
            if (!rOpt.has_value()) {
                return GatewayResponse{404, "Route not found"};
            }
            route = *rOpt;
            if (route.requiresAuth && !validTokens.count(bearerToken)) {
                return GatewayResponse{401, "Unauthorized"};
            }
            auto& cb = breakers.at(route.upstreamCluster);
            if (!cb.allowRequest(nowSec)) {
                return GatewayResponse{503, "Circuit open for " + route.upstreamCluster};
            }
        }

        bool ok = upstreamSimulator(route.upstreamCluster, route.timeoutMs);

        lock_guard<mutex> lk(mtx);
        auto& cb = breakers.at(route.upstreamCluster);
        if (ok) {
            cb.recordSuccess();
            return GatewayResponse{200, "OK from " + route.upstreamCluster};
        } else {
            cb.recordFailure(nowSec);
            return GatewayResponse{502, "Upstream failure on " + route.upstreamCluster};
        }
    }

    string breakerState(const string& cluster) const {
        lock_guard<mutex> lk(mtx);
        return breakers.at(cluster).stateName();
    }
};

int main() {
    ApiGateway gw;
    gw.registerToken("tok_valid");

    gw.applyRoutingConfig({
        RouteConfig{"r_orders", "/v1/orders", "order-service", 300, true},
        RouteConfig{"r_public", "/v1/health", "health-service", 100, false}
    }, /*cbFailThresh=*/2, /*cbOpenSec=*/10);

    bool orderServiceDown = true;
    auto upstream = [&](const string& cluster, int) {
        if (cluster == "order-service") return !orderServiceDown;
        return true;
    };

    // Trip circuit breaker after 2 failures
    auto res1 = gw.dispatch("/v1/orders/123", "tok_valid", 100, upstream);
    auto res2 = gw.dispatch("/v1/orders/124", "tok_valid", 101, upstream);
    auto res3 = gw.dispatch("/v1/orders/125", "tok_valid", 102, upstream); // Fast-fails with 503!
    cout << "Req1=" << res1.httpStatus << " Req2=" << res2.httpStatus
         << " Req3=" << res3.httpStatus << " | CB=" << gw.breakerState("order-service") << "\n";

    // After 10s (t=112), breaker enters HALF_OPEN; order-service recovers -> CLOSED!
    orderServiceDown = false;
    auto res4 = gw.dispatch("/v1/orders/126", "tok_valid", 112, upstream);
    cout << "Req4 at t=112 -> " << res4.httpStatus << " (" << res4.body
         << ") | CB=" << gw.breakerState("order-service") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread api_gateway_lld.cpp -o api_gateway_lld
./api_gateway_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Longest-Prefix Match (`matchRouteLocked`):** Picks the most specific matching `pathPrefix` (`bestLen`) so `/v1/orders/VIP` or nested routes can override broader prefixes cleanly.
- **Releases Lock Before Calling `upstreamSimulator`:** `dispatch` unlocks `mtx` before invoking the simulated network/upstream call so a slow upstream call doesn't block routing config updates or other routes.

### Implementation-Focused Follow-Ups
1. **Why release `mtx` before calling `upstreamSimulator` in `dispatch`?**
   - Holding a gateway-wide mutex across a network call would stall concurrent requests and config updates; checking/updating state around the call keeps concurrency high.
2. **What happens in `HALF_OPEN` if a second request arrives while the first probe request is still in flight?**
   - `halfOpenProbeInFlight` blocks extra requests until the probe completes, preventing a burst of requests from hitting a half-recovered upstream before its health is verified.
3. **Why use `shared_ptr<const RoutingSnapshot>` for `activeRoutes`?**
   - Allows hot-reloading a new routing table with zero downtime while any thread currently reading `activeRoutes` finishes safely against its snapshot.
