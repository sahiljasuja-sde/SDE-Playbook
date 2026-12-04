---
title: "Design YouTube-Style Streaming"
order: 6
---

# Design YouTube-Style Streaming

Separate upload ingestion, media processing, metadata/search, and adaptive playback. Store immutable encoded renditions in object storage and serve through a CDN; clients choose among bitrates based on measured network and buffer state.

## Architecture

```mermaid
flowchart LR
  C[Creator client] --> U[Upload API]
  U --> O[(Original object store)]
  O --> Q[Transcode queue]
  Q --> T[Transcoding workers]
  T --> R[(Renditions and manifests)]
  V[Viewer] --> E[CDN edge] --> R
  T --> M[Metadata and search]
```

## Example capacity estimate

Assume 5 million uploads/day at 200 MiB average = about 954 TiB/day of source data before renditions. At 100 million viewers averaging 30 min/day and 4 Mbit/s, egress is ~75 PB/day (100M × 1,800s × 4 Mbit/s ÷ 8); real bitrate distribution and cache hit ratio dominate.

## Design details

Separate upload ingestion, media processing, metadata/search, and adaptive playback. Store immutable encoded renditions in object storage and serve through a CDN; clients choose among bitrates based on measured network and buffer state. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Transcoding GPU/CPU capacity, hot premieres, cache misses, egress, storage lifecycle, and upload retries are costly. Manifest or codec incompatibility can break playback despite stored segments. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Use resumable multipart uploads with checksums, job retries and poison isolation, multi-rendition validation, CDN origin shielding, and redundant object copies. If transcoding is delayed, provide a lower-quality fallback rendition where safe. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Metadata and processing status are eventually consistent; uploaded bytes should be durably acknowledged. CDN caches delay takedown and deletion, requiring purge/version strategy and careful privacy handling. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

HLS/DASH-like adaptive manifests; server-side vs. client-side encoding; direct upload to object storage; peer-assisted distribution where appropriate; just-in-time transcoding vs. pre-encoding. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
