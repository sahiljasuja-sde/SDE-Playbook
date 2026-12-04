---
title: "Sharding and Partitioning"
order: 3
---

# Sharding and Partitioning

Partitioning splits data by a key or range; sharding usually means partitions are distributed across independently managed database nodes. Good keys balance writes, isolate queries, and allow predictable movement.

## Architecture

```mermaid
flowchart LR
  A[Application] --> R[Shard router]
  R --> H[Hash or range key]
  H --> S1[(Shard 1)]
  H --> S2[(Shard 2)]
  H --> S3[(Shard 3)]
  S1 -. rebalance .-> S3
```

## Example capacity estimate

Assume 12,000 writes/s and 12 shards: ideal average is 1,000 writes/s/shard. If the largest tenant produces 18% of traffic, naive tenant-key routing gives one shard at 2,160 writes/s while others average much less. Quantify skew, not just totals.

## Design details

Partitioning splits data by a key or range; sharding usually means partitions are distributed across independently managed database nodes. Good keys balance writes, isolate queries, and allow predictable movement. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Hot tenants, cross-shard joins/transactions, global uniqueness, and resharding data movement are common limits. Uneven shard sizes create capacity stranded on idle nodes. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use tenant bucketing or a hot-key split, dual-read/dual-write migration with verification, throttled backfill, and a routing epoch. Keep a rollback map until validation and avoid moving the same data twice concurrently. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Single-shard transactions can remain strong; cross-shard operations need coordination or sagas. More partitions can improve availability isolation but complicate global reads and consistency. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Range partitioning for time scans; hash partitioning for spread; tenant sharding for isolation; consistent hashing or directory-based routing for elastic membership. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
