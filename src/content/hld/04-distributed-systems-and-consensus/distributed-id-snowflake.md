---
title: "Distributed IDs and Snowflake-Style IDs"
order: 4
---

# Distributed IDs and Snowflake-Style IDs

A Snowflake-style identifier combines time, worker identity, and per-time-unit sequence so generators can produce roughly time-sortable unique IDs without a central round trip. Bit layouts, epoch, clock handling, and worker allocation are design choices, not universal constants.

## Architecture

```mermaid
flowchart LR
  A[API request] --> G[ID generator]
  G --> T[Clock timestamp]
  G --> W[Unique worker ID]
  G --> S[Per-tick sequence]
  T --> I[Compose identifier]
  W --> I
  S --> I
```

## Example capacity estimate

Assume 80 generator workers each producing 20,000 IDs/s = 1.6 million IDs/s aggregate. If a worker has 12 sequence bits per millisecond, its theoretical per-millisecond ceiling is 4,096 IDs, or 4.096 million/s; actual layout and clock granularity must be validated.

## Design details

A Snowflake-style identifier combines time, worker identity, and per-time-unit sequence so generators can produce roughly time-sortable unique IDs without a central round trip. Bit layouts, epoch, clock handling, and worker allocation are design choices, not universal constants. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Clock rollback can duplicate or stall IDs; worker-ID collisions can create widespread duplicates; sequence exhaustion forces waiting or an alternate path. IDs also reveal approximate creation time. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Allocate worker IDs with leases/fencing, detect clock rollback, persist or fence generator epochs, and alert on sequence saturation. On restart ensure identity cannot be reused concurrently; use random/UUID fallback only if downstream ordering assumptions permit. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Time ordering is approximate and cross-worker ordering is not a total causal order. Central coordination reduces collision risk but adds a dependency; decentralized generators trade strict chronology for availability. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

UUIDv4 for simple uniqueness; UUIDv7/ULID-like time-sortable random IDs; database sequences for centralized ordering; domain-specific compound keys. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
