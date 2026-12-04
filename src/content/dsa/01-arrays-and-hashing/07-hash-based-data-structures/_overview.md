---
title: Hash-Based Data Structures
order: 0
subsection: Hash-Based Data Structures
---

# Hash-Based Data Structures

These designs combine hashing with another invariant: a list for recency, buckets for frequency, ordered maps for time or intervals, or a trie/map for hierarchical paths. State the expected operation costs and keep every coupled index synchronized on updates and removals.

## Problems in this subsection

- [Insert Delete GetRandom O(1)](./insert-delete-getrandom-o1)
- [My Calendar I](./my-calendar-i)
- [LRU Cache](./lru-cache)
- [LFU Cache](./lfu-cache)
- [Insert Delete GetRandom O(1) - Duplicates Allowed](./insert-delete-getrandom-o1-duplicates-allowed)
- [Design Underground System](./design-underground-system)
- [Time Based Key-Value Store](./time-based-key-value-store)
- [Snapshot Array](./snapshot-array)
- [All O`one Data Structure](./all-oone-data-structure)
- [Design In-Memory File System](./design-in-memory-file-system)

## Choosing the right approach

These designs combine hashing with another invariant: a list for recency, buckets for frequency, ordered maps for time or intervals, or a trie/map for hierarchical paths. State the expected operation costs and keep every coupled index synchronized on updates and removals.

For each problem, record the invariant, the state stored in the container, and why that state is sufficient. Include duplicate and boundary cases, and distinguish average hash-table costs from worst-case guarantees.
