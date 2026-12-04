---
title: "Distributed Systems and Consensus"
order: 0
---

# Distributed Systems and Consensus

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [CAP and PACELC Theorems](cap-and-pacelc-theorems.md) — CAP says that during a network partition, a distributed data system must choose between a consistency guarantee and availability for affected operations; it does not mean every system permanently chooses two of three.
- [Raft Consensus Explained](raft-consensus-explained.md) — Raft elects a leader and replicates an ordered log to a majority.
- [Distributed Transactions: 2PC and Saga](distributed-transactions-2pc-and-saga.md) — Two-phase commit asks a coordinator to prepare participants, then commit or abort; prepared participants may block if the coordinator is unavailable.
- [Distributed IDs and Snowflake-Style IDs](distributed-id-snowflake.md) — A Snowflake-style identifier combines time, worker identity, and per-time-unit sequence so generators can produce roughly time-sortable unique IDs without a central round trip.
- [Distributed Locking and Redlock-Style Leases](distributed-locking-redlock.md) — A distributed lock attempts to grant temporary exclusive ownership.

## Architecture flow

```mermaid
flowchart LR
  C[Client command] --> L[Leader or coordinator]
  L --> Q[Quorum or participant set]
  Q --> S[(Replicated state)]
  L --> I[ID and lease services]
  S --> R[Recovery and reconciliation]
```

## Capacity and operations

**Example estimate:** Assume a replicated state service accepts 4,000 writes/s and quorum coordination adds 20 ms per write. Little’s law implies about 80 writes in flight on average, before bursts and tail-latency headroom.

**Bottlenecks:** Quorum loss, leader hot spots, slow participants, clock drift, and retry storms can block otherwise healthy operations.

**Failure handling:** Use explicit timeouts, idempotent commands, epochs or fencing tokens, and durable decision logs. After a partition, restore one authoritative history and reconcile pending work; do not assume lease expiry stops a paused client from writing.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
