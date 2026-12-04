---
title: "Databases and Storage"
order: 0
---

# Databases and Storage

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [SQL vs. NoSQL Internals](sql-vs-nosql-internals.md) — Relational engines organize rows, indexes, constraints, and transactions around schemas and query plans.
- [Database Replication](database-replication.md) — Replication copies data for availability, read scaling, or geographic locality.
- [Sharding and Partitioning](sharding-and-partitioning.md) — Partitioning splits data by a key or range; sharding usually means partitions are distributed across independently managed database nodes.
- [Consistent Hashing](consistent-hashing.md) — With modulo hashing, changing node count can remap most keys.
- [B-Trees vs. LSM Trees](b-trees-vs-lsm-trees.md) — B-trees update pages in place with logarithmic lookup and range-scan behavior; LSM trees buffer writes and merge sorted runs later.
- [Blob Storage and S3-Style Architecture](blob-storage-s3-architecture.md) — Object storage exposes objects by key and metadata rather than mutable filesystem blocks.

## Architecture flow

```mermaid
flowchart LR
  A[Application] --> R[Query or partition router]
  R --> P[(Primary partitions)]
  P --> F[Replica and recovery log]
  P --> O[(Object storage)]
  F --> B[Backup or repair]
```

## Capacity and operations

**Example estimate:** Assume 3,000 database writes/s at 2 KiB each: about 6 MiB/s logical payload before indexes, logs, and replication. Three copies may require roughly 18 MiB/s of replica payload, depending on the write path.

**Bottlenecks:** Hot partitions, index amplification, replication lag, and storage compaction or repair can constrain foreground work.

**Failure handling:** Monitor replica lag and disk headroom, fence writer promotion, retain independent backups, and test restore from backup plus logs. Throttle rebalancing and repair so recovery does not saturate serving capacity.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
