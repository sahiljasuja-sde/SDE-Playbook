---
title: "Blob Storage and S3-Style Architecture"
order: 6
---

# Blob Storage and S3-Style Architecture

Object storage exposes objects by key and metadata rather than mutable filesystem blocks. A typical design uses authenticated API front doors, metadata/index services, durable object chunks, and background repair; provider-specific implementations vary and should not be inferred from this abstraction.

## Architecture

```mermaid
flowchart LR
  C[Client] --> A[Auth and object API]
  A --> M[Metadata and placement]
  M --> O1[(Object chunk A)]
  M --> O2[(Object chunk B)]
  O1 --> R[Repair and integrity jobs]
  O2 --> R
```

## Example capacity estimate

Assume 100,000 uploads/day at 50 MiB each: about 4.77 TiB/day of new data. With an illustrative three-copy durability scheme that is roughly 14.3 TiB/day raw before metadata, erasure coding, and lifecycle deletion. Distinguish logical capacity from physical capacity.

## Design details

Object storage exposes objects by key and metadata rather than mutable filesystem blocks. A typical design uses authenticated API front doors, metadata/index services, durable object chunks, and background repair; provider-specific implementations vary and should not be inferred from this abstraction. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Small-object request rates can dominate byte throughput; multipart orphan parts, hot prefixes, metadata listing, and cross-region egress can become bottlenecks. Large restores are limited by bandwidth and throttling. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use checksums, multipart completion verification, lifecycle cleanup, versioning where required, and periodic restore drills. Retry idempotently by upload ID; repair damaged copies from verified replicas and avoid deleting the last known-good version. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Object PUT/GET atomicity for an individual key does not imply a transaction across objects or listings. Replication may be delayed across regions; versioning and immutable retention improve recovery but cost storage. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Filesystem or block storage for mutable low-latency access; database large-object columns for tightly transactional small payloads; CDN for repeated public reads; self-managed erasure-coded stores when control outweighs operations. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
