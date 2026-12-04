---
title: Database Indexing and Query Plans
order: 46
subsection: "Databases / Indexes and Query Plans"
tags: [cs-core, databases, indexing, query-plans]
---

# Database Indexing and Query Plans

An index is an auxiliary structure that helps locate rows without scanning an entire table. A B+ tree keeps ordered keys in internal pages and row references in leaves; linked or logically ordered leaves support range scans. Hash indexes can support equality lookups but generally do not provide ordered range traversal. Actual structures and capabilities vary by engine.

## Composite and covering indexes

For a composite index on `(tenant_id, created_at)`, the leading key is typically useful for lookups by `tenant_id`, and the pair can support a range over `created_at` within a tenant. A query filtering only on `created_at` may not benefit much because it does not constrain the leading key. Sort direction, collation, null handling, and optimizer rules can affect use.

A covering index contains all columns needed by a query, potentially avoiding table-row lookups. The benefit is not free: every insert, delete, or indexed-column update must maintain the index; extra indexes consume storage, memory, and cache. Indexing every column can slow writes and make planning more complex.

## Reading a query plan

An execution plan describes operators and their estimated costs. Look for sequential scans versus index scans, join order and join algorithm, sorts, filters applied late, and estimated versus actual row counts. A sequential scan is not inherently bad: it can be cheapest when a large fraction of a table is needed or the table is small.

Stale statistics can mislead cardinality estimates and produce a poor join order. A query that returns few rows can still be slow if it repeatedly performs an expensive lookup (for example, a nested loop with a large outer input). Compare actual rows and timing at each plan node, and use representative parameters.

## Interview trade-offs and failure modes

An index may not help when a predicate is not sargable, when a function prevents matching the indexed expression, when selectivity is low, or when implicit type conversion changes the predicate. A leading-wildcard search often cannot use a conventional B+ tree efficiently. Validate with the actual plan rather than assuming the optimizer will choose a named index.

On PostgreSQL, `EXPLAIN (ANALYZE, BUFFERS)` executes the statement and reports observed work; use caution with data-changing statements and production load. Plan syntax and diagnostics are engine-specific. In interviews, compare scan cost, selectivity, write amplification, cache behavior, and whether the workload needs point lookups or ordered ranges.

