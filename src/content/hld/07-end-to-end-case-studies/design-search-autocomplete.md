---
title: "Design Search Autocomplete"
order: 7
---

# Design Search Autocomplete

Serve low-latency prefix suggestions from compact, frequently refreshed ranking data. Separate candidate retrieval from personalized re-ranking, and treat keystrokes as high-volume but disposable queries.

## Architecture

```mermaid
flowchart LR
  C[Client keystrokes] --> A[Autocomplete API]
  A --> T[Prefix trie or FST index]
  T --> R[Candidate ranker]
  R --> K[(Hot prefix cache)]
  Q[Query logs] --> B[Batch aggregation]
  B --> I[Index builder] --> T
```

## Example capacity estimate

Assume 10 million daily users × 20 searches/day × 5 keystrokes/search = 1 billion prefix requests/day, about 11,600/s average; 5× peak is ~58,000/s. Debounce to one request per 150 ms while typing can cut redundant calls substantially.

## Design details

Serve low-latency prefix suggestions from compact, frequently refreshed ranking data. Separate candidate retrieval from personalized re-ranking, and treat keystrokes as high-volume but disposable queries. The system should make ownership explicit: which component is authoritative, which data is derived, and which work can be retried. Separate the synchronous user-visible path from asynchronous enrichment or repair. Define a measurable service objective for latency, correctness, and recovery rather than sizing only for average throughput.

## Bottlenecks and operating limits

Popular prefixes, index memory, freshness lag, abusive queries, and personalization fanout limit scale. Ranking features can become stale; a large index rebuild can contend with serving. Track p95/p99 latency, queue age, saturation, skew by key/tenant/region, and recovery backlog. Capacity headroom should include failover load, background repair, and deploy-time overlap.

## Failure handling and recovery

Cache hot prefixes, cap result count, timeout personalization and serve generic results, build versioned indexes offline, then atomically swap. Rate-limit and filter unsafe inputs; retain prior index for rollback. Test this behavior with an explicit failure exercise: loss of one node or zone, delayed dependencies, malformed input, and a cold recovery path. Preserve enough logs or snapshots to rebuild derived state and confirm restoration with checksums or business-level reconciliation.

## Consistency and availability trade-offs

Suggestions are naturally eventually consistent as query popularity shifts. Strong freshness for every keystroke is expensive; a stale index may still provide useful results. Privacy policy determines whether logs can train suggestions. State the guarantee at the operation boundary: what is acknowledged, what can be stale, and what happens during a partition. Favor bounded degradation over unbounded retries.

## Key alternatives

Trie/FST prefix index; search-engine completion suggester; precomputed top prefixes; client-side popular terms; personalized ranking vs. privacy-preserving global suggestions. Compare alternatives against the same workload, SLO, failure model, staffing, and migration cost. A simpler single-region or single-database design is often preferable until measured constraints justify distribution.

## Design checklist

- Identify the source of truth, request/ordering key, and idempotency boundary.
- Estimate average and peak load with units; account for replication, indexes, retries, and skew.
- Set timeouts, retry limits, overload behavior, and recovery objectives.
- Validate observability, backups, restore procedures, and safe schema/configuration rollout.
