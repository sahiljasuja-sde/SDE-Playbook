---
title: "Raft Consensus Explained"
order: 2
---

# Raft Consensus Explained

Raft elects a leader and replicates an ordered log to a majority. The leader commits entries only when the protocol’s quorum and log rules are satisfied; followers apply committed commands in order. This conceptual model is useful, but deployed variants and optimizations differ.

## Architecture

```mermaid
flowchart LR
  C[Client command] --> L[Leader term t]
  L --> F1[Follower A]
  L --> F2[Follower B]
  F1 --> L
  F2 --> L
  L -->|majority replicated| K[Commit index]
  K --> S[(State machine)]
```

## Example capacity estimate

Assume a 5-node group with 3 failure domains and 2 ms intra-zone RTT. A majority write typically needs at least one replication round trip, so a rough lower bound is a few milliseconds plus queueing and disk persistence. At 5,000 entries/s, log and apply capacity must sustain that rate.

## Design details

Raft elects a leader and replicates an ordered log to a majority. The leader commits entries only when the protocol’s quorum and log rules are satisfied; followers apply committed commands in order. This conceptual model is useful, but deployed variants and optimizations differ. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Leader hot spots, slow disks, long pauses, quorum loss, and frequent elections reduce throughput. Large log entries increase replication bandwidth and snapshot/recovery time. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use odd-sized groups as appropriate, monitor commit lag and terms, persist logs before acknowledging per configured policy, and snapshot/compact logs. After leader loss, elect from an up-to-date quorum; rebuild lagging peers from snapshot plus log. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Majority consensus preserves a single committed order but loses write availability without a quorum. Reads may require a lease/read-index or leader confirmation; follower reads may be stale. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Paxos-family protocols; centralized single-writer with async backup when weaker durability suffices; CRDTs for mergeable multi-writer state; managed consensus-backed datastore. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
