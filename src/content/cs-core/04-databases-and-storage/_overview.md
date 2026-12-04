---
title: Databases and Storage
order: 40
subsection: CS Core
tags: [cs-core, databases, storage]
---

# Databases and Storage

Separate transaction guarantees from recovery mechanisms, visibility rules, and query execution. WAL supports crash recovery and durability; MVCC and isolation determine which versions concurrent transactions observe; indexes and plans shape physical work and write cost.

## Guides and subtopics

- [DBMS and Storage Internals](./dbms-storage-internals) — consolidated source guide with ACID, WAL, isolation, B+ trees, joins, normalization, and interview questions.
- [Transactions and Recovery](./01-transactions-and-recovery/_overview)
- [Indexes and Query Execution](./02-indexing-and-query-execution/_overview)

## Self-check

- What must be persisted before acknowledging a durable commit?
- How can snapshot isolation still permit write skew?
- When might a sequential scan be cheaper than an index scan?
