---
title: ACID and Write-Ahead Logging
order: 43
subsection: "Databases / Transactions and Recovery"
tags: [cs-core, databases, transactions, wal]
---

# ACID and Write-Ahead Logging

ACID describes transaction properties, not a guarantee that every application workflow is correct:

- **Atomicity:** a transaction’s effects commit together or are treated as aborted.
- **Consistency:** committed transactions preserve declared constraints and application invariants.
- **Isolation:** concurrent transactions behave according to the selected isolation semantics.
- **Durability:** acknowledged commits survive the failures covered by the system’s durability contract.

Consistency is not magic validation. The database can enforce unique keys, foreign keys, and checks, but application-level invariants must be encoded in constraints or transaction logic. Durability depends on configuration and the storage stack, including whether the commit record is flushed and whether hardware honors flush requests.

## Write-ahead logging and recovery

A write-ahead log (WAL) records changes in a sequential log before dirty data pages are allowed to reach durable storage. This ordering makes recovery possible when a crash occurs between writing a log record and updating the corresponding page. A commit record establishes which transaction completed under the engine’s rules.

After a crash, recovery may redo logged changes and ignore or undo incomplete work. Exact algorithms vary: some engines use undo and redo, while others use different page and version management strategies. Checkpoints bound the work needed to replay the log; they do not mean every dirty page is immediately durable.

Group commit can amortize flush cost by persisting several transactions together. This improves throughput but can add latency. Asynchronous or relaxed durability settings may acknowledge a commit before the strongest persistence guarantee, so “commit succeeded” must be interpreted using the configured failure model.

## Failure modes and interview comparisons

WAL does not prevent logical errors, replication lag, media loss, or incorrect backup procedures. A local durable log cannot recover a destroyed machine unless logs or backups exist elsewhere. A successful transaction can still be lost under a failure class explicitly excluded by configuration.

In an interview, trace a transaction through log append, commit record, flush, data-page write, and crash recovery. Compare write-through durability with group commit, and distinguish consistency constraints from isolation anomalies. When debugging apparent data loss, check transaction acknowledgement semantics, fsync settings, storage durability, replication, and restore-point coverage.

The former combined DBMS article’s useful distinction remains important: WAL handles crash recovery, while MVCC and isolation determine what concurrent readers and writers observe. Those are related but separate mechanisms.

