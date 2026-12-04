---
title: "Design Uber-Style Ride Hailing"
order: 5
---

# Design Uber-Style Ride Hailing

Coordinate trip state, nearby-driver discovery, offers, acceptance, location updates, and payments. Treat dispatch and trip transitions as explicit state machines; geospatial proximity is candidate generation, not a guarantee of assignment.

## Architecture

```mermaid
flowchart LR
  D[Driver app] --> L[Location ingest]
  L --> G[(Geo index)]
  R[Rider app] --> T[Trip service]
  T --> M[Matching service]
  M --> G
  M -->|offer with lease| D
  D -->|accept| T
  T --> E[Trip events and payment]
```

## Example capacity estimate

Assume 1 million active drivers sending a location every 5 s: 200,000 updates/s. At 100 bytes/update that is ~19 MiB/s raw ingress before protocol overhead. If 100,000 rides/hour are requested, average demand is ~28/s; geography and commute peaks create much higher local hotspots.

## Design details

Coordinate trip state, nearby-driver discovery, offers, acceptance, location updates, and payments. Treat dispatch and trip transitions as explicit state machines; geospatial proximity is candidate generation, not a guarantee of assignment. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Geo-cell hotspots, stale GPS, offer races, cell boundary effects, dispatch under load, and payment callbacks create bottlenecks. City-wide aggregate capacity can hide one overloaded downtown cell. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use location TTLs, region/cell partitioning, lease-based offers, atomic trip-state transitions, and idempotent payment events. On matching outage, retry nearby cells with bounded expansion; preserve trip state and reconcile provider callbacks after recovery. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Location is approximate and eventually consistent; trip assignment and financial transitions need stronger conditional updates. Cross-region active-active writes risk duplicate assignment unless ownership/fencing is explicit. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Geohash/S2/H3-like indexing; push vs. pull driver discovery; central matching vs. regional cells; reserve/auction dispatch; route estimates from cached vs. live traffic. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
