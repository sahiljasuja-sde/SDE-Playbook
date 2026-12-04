---
title: Arrays and Hashing
order: 1
subsection: Arrays and Hashing
---

# Arrays and Hashing

Use hashing to turn repeated searches into constant-average-time lookups, prefix states to count subarrays, and stable signatures to group equivalent values. The guides below organize the supplied problem set by the invariant each technique maintains.

## When to use this pattern

Use an array or hash-based approach when values need fast membership, frequencies must be counted, or a prefix state makes a range query reusable. Before choosing a container, identify what its key represents and whether the problem requires deterministic ordering, duplicate counts, or only membership.

## Folder map

- [Hash Maps and Sets](./01-hash-maps-and-sets/_overview)
- [Frequency Counting and Anagrams](./02-frequency-counting-and-anagrams/_overview)
- [Prefix Sums and Remainders](./03-prefix-sums-and-remainders/_overview)
- [Sliding Window and Hash Counting](./04-sliding-window-and-hash-counting/_overview)
- [In-Place Hashing and Index Placement](./05-in-place-hashing-and-index-placement/_overview)
- [Rolling Hash and String Matching](./06-rolling-hash-and-string-matching/_overview)
- [Hash-Based Data Structures](./07-hash-based-data-structures/_overview)
- [Mixed Hashing Applications](./08-mixed-hashing-applications/_overview)
- [Array Prefix and Suffix Products](./09-array-prefix-and-suffix-products/_overview)

## Key checklist

- State assumptions and bounds before optimizing.
- Choose a key that preserves exactly the information future lookups need.
- For prefix sums, query the needed earlier state before recording the current prefix.
- For in-place placement, prove the destination is in range and guard against duplicate-value loops.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
