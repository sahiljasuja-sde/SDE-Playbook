---
title: "Consistent Hashing"
order: 4
---

# Consistent Hashing

With modulo hashing, changing node count can remap most keys. Consistent hashing maps both keys and nodes to a ring, assigning each key to the next node clockwise. Adding or removing a node then moves keys from nearby intervals rather than reshuffling the whole keyspace.

## Architecture

```mermaid
flowchart LR
  K[Key] --> H[Hash function]
  H --> R[(Hash ring)]
  R -->|next clockwise point| V[Virtual node]
  V --> N[Physical node]
  N -->|replicate to next distinct owners| Q[Replica set]
```

## Example capacity estimate

Assume 100 million keys across 10 equal nodes. Ideal placement is 10 million keys/node. Adding one node ideally moves about 1/11 of keys (~9.1 million), not nearly all keys as modulo-10 to modulo-11 would. This estimate assumes uniform hashes and equal capacity.

## Design details

With modulo hashing, changing node count can remap most keys. Consistent hashing maps both keys and nodes to a ring, assigning each key to the next node clockwise. Adding or removing a node then moves keys from nearby intervals rather than reshuffling the whole keyspace. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Skewed key popularity remains a hot-key problem; ring metadata and migrations can race; too few virtual nodes produce imbalance. Replica placement may accidentally share a rack or zone. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use many virtual nodes weighted for host capacity, versioned ring snapshots, throttled background migration, and temporary dual reads/writes. Replicate to distinct physical nodes with rack/zone constraints and verify checksums before retiring old copies. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Ownership changes are eventually propagated unless membership updates are coordinated. A stale ring can route writes to old owners; consistency requires epochs, forwarding, or an explicit migration protocol. Replicas trade write cost for availability. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Rendezvous hashing for simple deterministic membership; range directories for query locality; fixed partitions for stable fleets; database-native partitioning when it handles movement and repair. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Core mechanics

A hash function maps each key and each node identity to a point on a ring. A key belongs to the first node clockwise from its hash. With uniform hashing, adding one of N equal nodes moves approximately 1/(N+1) of keys. Virtual nodes add multiple ring points per physical host, smoothing imbalance and allowing capacity weighting. Replication walks clockwise to the next R distinct physical nodes, with rack and availability-zone constraints applied separately.

The previous guide's practical cautions remain important: consistent hashing is not monitoring, does not fix a hot key, and ring state must be published consistently. Split exceptionally hot keys, use read replicas/cache sharding where semantics allow, and ask how ownership changes, how many keys move, and how replicas avoid correlated failure domains.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
