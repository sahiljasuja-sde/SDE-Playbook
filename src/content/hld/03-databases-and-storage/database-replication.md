---
title: "Database Replication"
order: 2
---

# Database Replication

Replication copies data for availability, read scaling, or geographic locality. Synchronous replication waits for selected replicas before acknowledging; asynchronous replication returns sooner but accepts a lag window.

## Architecture

```mermaid
flowchart LR
  W[Writer] --> P[Primary] --> L[Replication log]
  L --> R1[Replica zone A]
  L --> R2[Replica zone B]
  C[Reader] -->|route by freshness| R1
  P --> B[(Backup archive)]
```

## Example capacity estimate

Assume 5,000 writes/s averaging 1 KiB and two replicas: primary emits about 5 MiB/s of logical change data and replicas must sustain at least that rate plus index/log overhead. A 30 s lag can represent 150,000 writes at that rate.

## Design details

Replication copies data for availability, read scaling, or geographic locality. Synchronous replication waits for selected replicas before acknowledging; asynchronous replication returns sooner but accepts a lag window. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Replication bandwidth, long transactions, slow replicas, and failover election can limit throughput. Read scaling may overload primary if replicas lag and reads are redirected. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Monitor lag by bytes and time, remove unhealthy replicas from freshness-sensitive reads, promote only one writer, and rebuild replicas from a consistent snapshot plus log. Keep backups independent of replication. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Synchronous quorum lowers acknowledged data loss but increases write latency and can reduce availability under partition. Async replicas improve write availability while reads can be stale and failover can lose acknowledged tail updates. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Single-writer multi-region with async followers; quorum replication; active-active with conflict resolution; CDC into analytical stores; replicas plus cache for read-heavy serving. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
