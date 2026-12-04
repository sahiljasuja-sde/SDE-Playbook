---
title: In-Place Hashing and Index Placement
order: 0
subsection: In-Place Hashing and Index Placement
---

# In-Place Hashing and Index Placement

When values are constrained to a range related to array length, use the array itself as a visited structure: map each value to its home index or encode presence in a sign bit. Range-check before indexing and prevent duplicate values from causing non-terminating swaps.

## Problems in this subsection

- [Find All Numbers Disappeared in an Array](./find-all-numbers-disappeared-in-an-array)
- [First Missing Positive](./first-missing-positive)
- [Find All Duplicates in an Array](./find-all-duplicates-in-an-array)
- [Set Mismatch](./set-mismatch)
- [Find the Duplicate Number](./find-the-duplicate-number)

## Choosing the right approach

When values are constrained to a range related to array length, use the array itself as a visited structure: map each value to its home index or encode presence in a sign bit. Range-check before indexing and prevent duplicate values from causing non-terminating swaps.

For each problem, record the invariant, the state stored in the container, and why that state is sufficient. Include duplicate and boundary cases, and distinguish average hash-table costs from worst-case guarantees.
