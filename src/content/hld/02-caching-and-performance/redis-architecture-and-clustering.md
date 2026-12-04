---
title: "Redis Architecture and Clustering"
order: 2
---

# Redis Architecture and Clustering

Redis-like in-memory data stores can act as cache, ephemeral coordination store, or carefully configured durable data service. Cluster sharding typically distributes key slots, while replicas can serve failover or reads depending on the deployment and consistency needs.

## Architecture

```mermaid
flowchart LR
  A[Applications] --> P[Cluster-aware client]
  P --> M1[Primary shard 1]
  P --> M2[Primary shard 2]
  M1 --> R1[Replica 1]
  M2 --> R2[Replica 2]
  M1 -->|snapshot or log| V[(Persistent storage)]
```

## Example capacity estimate

Assume 300,000 ops/s peak, 1 KiB average value, and 50 million live keys. Raw value memory is about 48 GiB; object, index, allocator, and replication overhead can materially increase this. Plan memory headroom and per-shard throughput from measured workloads.

## Design details

Redis-like in-memory data stores can act as cache, ephemeral coordination store, or carefully configured durable data service. Cluster sharding typically distributes key slots, while replicas can serve failover or reads depending on the deployment and consistency needs. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Hot keys, large multi-key operations across slots, memory fragmentation, persistence forks, and resharding can create latency spikes. A single hot primary may saturate while total cluster capacity looks healthy. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use replicas and tested failover, back up snapshots/logs to independent storage, keep memory headroom, isolate hot keys, and rehearse resharding. Cache data should be repopulatable; durable state needs restore tests and acknowledged-write policy. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Async replication can lose recent acknowledged writes during failover. Replica reads may be stale. Persistence improves recovery but changes latency and does not replace independent backups. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

A relational database for transactional truth; Memcached for simple ephemeral caching; a managed key-value store for operationally managed persistence; local caches for low-latency immutable data. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
