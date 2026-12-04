---
title: Transaction Isolation Levels and MVCC
order: 44
subsection: "Databases / Isolation and MVCC"
tags: [cs-core, databases, mvcc]
---

# Transaction Isolation Levels and MVCC

Isolation defines which effects of concurrent transactions are visible. Common anomalies include a dirty read (seeing uncommitted data), a non-repeatable read (the same row changes between reads), a phantom (a repeated range query returns a different set), and write skew (independent writes jointly violate an invariant).

| Level (standard terminology) | Typical guarantee summary |
|---|---|
| Read Uncommitted | May permit dirty reads |
| Read Committed | Each statement avoids dirty reads; repeated reads may differ |
| Repeatable Read | Previously read rows remain stable, with implementation-specific range behavior |
| Serializable | Outcome is equivalent to some serial transaction order, often with blocking or retries |

Names do not guarantee identical behavior across database engines. For example, snapshot-based repeatable-read implementations may prevent some anomalies yet still permit write skew. Always verify the engine’s documented semantics.

## MVCC and snapshots

Multiversion concurrency control (MVCC) keeps multiple versions of rows. A reader uses a snapshot to select versions visible under its transaction’s rules; a writer can create a newer version without overwriting the version currently needed by an older reader. This often reduces reader/writer blocking, but writers can still conflict and locks may still be used.

Old versions require cleanup after no active snapshot can need them. Long-running transactions can pin versions, increasing storage use and slowing cleanup. PostgreSQL commonly stores tuple versions and reclaims dead tuples with vacuum; InnoDB uses undo records and purge. These are implementation examples, not universal MVCC behavior.

## Choosing isolation and handling failure

Read Committed often works for independent request-level operations. Snapshot-style repeatable reads suit consistent reports, provided the application understands write conflicts and predicate invariants. Use serializable behavior when correctness depends on an invariant spanning concurrent reads and writes; expect serialization failures and retry the entire transaction safely.

A common failure is checking a condition and then writing without protecting the condition from concurrent transactions—for example, two bookings each observing one remaining slot. Use a constraint, atomic conditional update, explicit locking, or serializable transaction semantics. Retries must be idempotent or isolated from external side effects; do not send an irreversible payment twice merely because a database transaction retried.

Interview answers should identify the exact anomaly, show the interleaving that causes it, name the database mechanism that prevents it, and explain conflict/retry behavior. “ACID compliant” alone does not answer which concurrent outcome is prevented.

