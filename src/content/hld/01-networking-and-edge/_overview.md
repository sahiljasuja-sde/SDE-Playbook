---
title: "Networking and Edge"
order: 0
---

# Networking and Edge

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [DNS and CDN](dns-and-cdn.md) — Resolve a hostname to a nearby edge, then use a cache hierarchy to serve static and cacheable dynamic content close to users.
- [Load Balancers: Layer 4 vs. Layer 7](load-balancers-l4-vs-l7.md) — Layer 4 balances TCP/UDP connections using transport metadata; Layer 7 terminates application protocols and can route by host, path, headers, or identity.
- [API Gateway and Reverse Proxy](api-gateway-and-reverse-proxy.md) — A reverse proxy fronts one or more services; an API gateway additionally commonly centralizes API-specific authentication, quotas, protocol adaptation, and request shaping.
- [Distributed Rate-Limiting Algorithms](distributed-rate-limiting-algorithms.md) — Token bucket supports bursts at a controlled long-term rate; leaky bucket smooths output; fixed and sliding windows are simpler counters with different boundary errors.

## Architecture flow

```mermaid
flowchart LR
  U[Client] --> D[DNS steering]
  D --> E[CDN or edge]
  E --> G[Load balancer or gateway]
  G --> S[Regional services]
  S --> L[Distributed limiter]
```

## Capacity and operations

**Example estimate:** Assume 2 million daily users making 20 requests each: 40 million requests/day, about 463 requests/s average. At a 10× peak, edge and origin capacity should be considered separately; a 90% edge hit rate still leaves about 4,630 origin requests/s at peak.

**Bottlenecks:** Cache misses, TLS termination, hot limiter keys, and uneven backend pools can concentrate load at the edge.

**Failure handling:** Keep multiple healthy edge/gateway instances, cap retries, and fail over only to capacity-tested regions. Serve stale cacheable responses when safe; return controlled overload responses rather than retrying indefinitely.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
