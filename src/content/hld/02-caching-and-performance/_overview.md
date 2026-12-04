---
title: "Caching and Performance"
order: 0
---

# Caching and Performance

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [Caching Strategies and Eviction](caching-strategies-and-eviction.md) — Choose cache-aside, read-through, write-through, or write-back based on ownership and durability.
- [Redis Architecture and Clustering](redis-architecture-and-clustering.md) — Redis-like in-memory data stores can act as cache, ephemeral coordination store, or carefully configured durable data service.
- [Cache Stampede, Penetration, and Avalanche](cache-stampede-penetration-avalanche.md) — A stampede is concurrent refill of an expired hot key; penetration is repeated lookup of absent keys; avalanche is many expirations or cache loss at once.

## Architecture flow

```mermaid
flowchart LR
  A[Application] --> C[(Cache tier)]
  C -->|miss| D[(System of record)]
  D --> C
  C -->|hit| A
  A --> Q[Refresh or invalidation work]
```

## Capacity and operations

**Example estimate:** Assume 8,000 reads/s and an 85% hit rate. The origin handles about 1,200 reads/s; if the cache is lost, it may suddenly receive the full 8,000 reads/s.

**Bottlenecks:** Hot keys, synchronized expirations, cache memory pressure, and expensive refill computations can overwhelm either cache nodes or the origin.

**Failure handling:** Use TTL jitter, request coalescing, bounded stale serving, and origin concurrency limits. Treat cold-cache recovery as a load event and warm only high-value keys at a controlled rate.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
