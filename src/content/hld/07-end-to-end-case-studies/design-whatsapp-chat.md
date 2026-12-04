---
title: "Design WhatsApp-Style Chat"
order: 2
---

# Design WhatsApp-Style Chat

Support 1:1 and group messaging, low-latency online delivery, offline history, media references, presence, and receipts. Delivery and read status are different facts; the system should not claim a message is delivered merely because it entered an in-memory gateway buffer.

## Architecture

```mermaid
flowchart LR
  C[Mobile client] <-->|WebSocket| G[Gateway]
  G --> S[Chat service]
  S --> D[(Message store)]
  S --> Q[Durable queue]
  Q --> F[Fanout workers]
  F --> G
  S --> P[(TTL presence)]
  C --> M[Media upload] --> O[(Object storage)]
```

## Example capacity estimate

Assume 100 million daily users × 40 messages/day = 4 billion messages/day, about 46,300 messages/s average; 5× peak is ~231,500/s. At 1 KiB per text record, raw text payload is ~4 TiB/day before indexes and replication. Media should use separate object storage and CDN paths.

## Design details

Support 1:1 and group messaging, low-latency online delivery, offline history, media references, presence, and receipts. Delivery and read status are different facts; the system should not claim a message is delivered merely because it entered an in-memory gateway buffer. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Group fanout, hot celebrity/public groups, connection churn, multi-device receipt state, and offline backlog dominate. A single conversation partition can become hot; one write per member scales poorly for very large groups. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Acknowledge sender only after durable message acceptance. Use immutable message IDs for retries, sequence/cursor recovery after reconnect, durable offline queues, push for long-offline devices, and idempotent fanout. Gateway loss reconnects clients and fetches missed sequence ranges. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Conversation ordering is typically scoped to a chat/partition; presence and receipts are eventually consistent. Synchronous cross-region writes improve durability but add latency; async replication allows low-latency local sends with a bounded loss/failover window. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

WebSockets for active sessions; push notifications for offline devices; fanout-on-write for small groups, fanout-on-read for huge groups; relational metadata plus partitioned message log; object storage for media. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Message lifecycle and data model

Persist conversations, participants, and immutable message records. Partition history by conversation or chat ID and maintain a monotonic conversation sequence (or equivalent cursor) for gap detection. A client retries with the same message ID, making acceptance idempotent. Delivery state belongs in separate per-device/per-recipient records so receipts do not rewrite the message body. Store media as object references, not chat-row blobs.

WebSockets carry active sessions; durable queues cover disconnected delivery; TTL-based presence is eventually consistent. Large groups should avoid unbounded synchronous per-recipient database writes: use inbox partitioning, asynchronous fanout, and per-user unread counters. On gateway loss, clients reconnect and request missed sequence ranges. If the durable queue is unavailable, do not report delivery based only on an in-memory buffer; retain/retry safely at the sender boundary.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
