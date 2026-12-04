---
title: "Caching Strategies and Eviction"
order: 1
---

# Caching Strategies and Eviction

Choose cache-aside, read-through, write-through, or write-back based on ownership and durability. Eviction by LRU approximates recency, LFU protects repeated hot entries, and TTL bounds staleness; cache hit ratio alone is not a performance objective.

## Architecture

```mermaid
flowchart LR
  C[Client] --> A[Application]
  A -->|hit| K[(Cache)]
  A -->|miss| D[(System of record)]
  D --> A --> K
```

## Example capacity estimate

Assume 8,000 reads/s, 85% hit ratio, and a 4 ms cache lookup vs. 25 ms database read. Database load falls to about 1,200 reads/s; ideal mean read service time shifts from 25 ms to about 7.2 ms, excluding network and queueing.

## Design details

Choose cache-aside, read-through, write-through, or write-back based on ownership and durability. Eviction by LRU approximates recency, LFU protects repeated hot entries, and TTL bounds staleness; cache hit ratio alone is not a performance objective. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Poor key choice, stampedes, oversized values, and scan pollution reduce effective hit rate. Cache memory pressure drives eviction churn; invalidation fan-out can cost more than reads. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Cache-aside misses fall through to the source with bounded concurrency; add TTL jitter, single-flight loads, negative caching, and versioned invalidation. Treat cache loss as cold-start load and rate-limit refill. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Write-through reduces stale windows but makes writes depend on cache availability. Write-back is faster but risks acknowledged data loss. Cache-aside commonly offers eventual freshness with explicit invalidation lag. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Local in-process cache for tiny hot data; CDN for public content; materialized views for expensive aggregations; database buffer pool when the database already owns caching. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Pattern comparison and selection

| Pattern | Read behavior | Write behavior | Failure cost |
|---|---|---|---|
| Cache-aside | Load on miss, then cache. | Application updates the database and explicitly invalidates or refreshes the cache. | Straightforward, but there is a stale window during invalidation or concurrent writes. |
| Write-through | Reads use the populated cache. | Write database and cache synchronously. | Cache stays fresher, at the cost of higher write latency and coupled availability. |
| Write-back | Reads use cache. | Return after cache write; persist to the database later. | Fast writes and batching, but the highest acknowledged-data-loss risk. |

Choose cache-aside for read-heavy data with manageable invalidation, write-through when consistency justifies waiting for both destinations, and write-back only for loss-tolerant or replayable workloads with explicit durability policy. For example, a storefront can use a relational database for orders, an append-oriented store for event history, and cache-aside for catalog reads. A database/key-value comparison should name access pattern, consistency, scale boundary, failure mode, and operating ownership—not present a single performance ranking.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
