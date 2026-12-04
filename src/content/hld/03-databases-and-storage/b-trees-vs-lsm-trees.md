---
title: "B-Trees vs. LSM Trees"
order: 5
---

# B-Trees vs. LSM Trees

B-trees update pages in place with logarithmic lookup and range-scan behavior; LSM trees buffer writes and merge sorted runs later. Both rely on caching and careful compaction/index design; neither is universally faster.

## Architecture

```mermaid
flowchart LR
  W[Writes] --> B[In-memory buffer]
  B -->|flush| L[(Sorted immutable runs)]
  L --> C[Compaction]
  Q[Reads] --> F[Bloom filters and indexes]
  F --> L
  U[Page update] --> T[B-tree pages]
  T --> Q
```

## Example capacity estimate

Assume 10,000 updates/s of 1 KiB each. An LSM engine receives about 10 MiB/s logical writes; with write amplification of an illustrative 5×, storage devices may see ~50 MiB/s. A B-tree can incur page and WAL writes; measure with the actual key distribution.

## Design details

B-trees update pages in place with logarithmic lookup and range-scan behavior; LSM trees buffer writes and merge sorted runs later. Both rely on caching and careful compaction/index design; neither is universally faster. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

LSM compaction creates write amplification and read amplification; tombstones delay space reclamation. B-tree random updates create page splits, cache misses, and write-ahead logging pressure. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Throttle compaction, reserve free disk for temporary runs, monitor amplification and tombstones, and use checksummed logs for recovery. B-tree recovery replays its WAL; backups still need consistency and restore testing. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Both can implement transactions and durability; the engine structure alone does not determine consistency. LSM write batching can improve throughput at the cost of read/compaction latency; B-tree page updates may offer predictable reads with write costs. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

B-tree for mixed transactional and range workloads; LSM for sustained write-heavy workloads; append-only log for event streams; columnar formats for analytical scans. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
