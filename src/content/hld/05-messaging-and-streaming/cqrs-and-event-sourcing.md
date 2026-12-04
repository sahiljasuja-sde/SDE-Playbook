---
title: "CQRS and Event Sourcing"
order: 3
---

# CQRS and Event Sourcing

CQRS separates command handling from read models; event sourcing stores state changes as an append-only event history and reconstructs projections. They are separate patterns: CQRS does not require event sourcing, and event sourcing does not guarantee useful query models automatically.

## Architecture

```mermaid
flowchart LR
  C[Command] --> W[Command handler]
  W --> E[(Event log)]
  E --> P[Projection worker]
  P --> R[(Read model)]
  Q[Query] --> R
  E --> V[Audit or replay consumer]
```

## Example capacity estimate

Assume 1,500 commands/s generating 2 events/command at 700 bytes/event: about 2.0 MiB/s logical event data or 173 GiB/day before replication and indexes. A projection lag of 5 s means approximately 15,000 commands may not yet be reflected in reads.

## Design details

CQRS separates command handling from read models; event sourcing stores state changes as an append-only event history and reconstructs projections. They are separate patterns: CQRS does not require event sourcing, and event sourcing does not guarantee useful query models automatically. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Schema evolution, projection rebuilds, hot aggregates, event ordering, and poison events are operationally expensive. Read models can drift or lag despite a healthy write path. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use versioned event schemas, snapshots for long streams, idempotent projection offsets, replay into a new model before cutover, and reconciliation against source events. Keep backups and test rebuild duration. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Command acceptance can be strong while query views are eventually consistent. Event history improves audit/replay but increases data retention and privacy-erasure complexity; projections may need compensating deletion. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

CQRS with ordinary relational writes; transactional outbox plus projections; audit log rather than full event sourcing; materialized views maintained inside a database. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
