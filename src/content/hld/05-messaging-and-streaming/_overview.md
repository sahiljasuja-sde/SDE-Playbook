---
title: "Messaging and Streaming"
order: 0
---

# Messaging and Streaming

This section develops high-level design decisions from requirements through operating trade-offs. Use the capacity examples as worked estimates, not service guarantees: replace assumptions with measured workload shape, failure-domain layout, and recovery objectives.

## Guides

- [Apache Kafka Internals](apache-kafka-internals.md) — Kafka-style logs divide a topic into ordered partitions.
- [Message Queues and Dead-Letter Queues](message-queues-and-dlq.md) — A queue decouples producers from workers and absorbs bursts.
- [CQRS and Event Sourcing](cqrs-and-event-sourcing.md) — CQRS separates command handling from read models; event sourcing stores state changes as an append-only event history and reconstructs projections.

## Architecture flow

```mermaid
flowchart LR
  P[Producers] --> B[(Durable broker or log)]
  B --> C1[Consumer group A]
  B --> C2[Consumer group B]
  C1 --> D[(Read model or result)]
  B --> X[(Dead-letter or replay path)]
```

## Capacity and operations

**Example estimate:** Assume 50,000 events/s averaging 1 KiB: about 49 MiB/s logical ingress. Three stored copies can require roughly 147 MiB/s of aggregate write traffic before protocol and storage overhead.

**Bottlenecks:** Partition skew, slow consumers, retention capacity, and repeated delivery of poison messages can grow queue age and recovery lag.

**Failure handling:** Acknowledge only after durable processing, make consumers idempotent, cap retries with backoff, and alert on oldest-message age and dead-letter growth. Reprocess at a controlled rate after fixing the cause.

## How to use this section

Start with access patterns and correctness requirements, estimate steady and peak load, identify the first shared bottleneck, and define recovery behavior before choosing a product. For every design, validate tail latency, capacity headroom, failure-domain independence, and restore procedures. The diagrams show logical boundaries; actual managed services and vendor internals vary by configuration and release.
