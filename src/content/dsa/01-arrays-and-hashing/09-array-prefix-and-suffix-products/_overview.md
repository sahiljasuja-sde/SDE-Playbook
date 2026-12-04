---
title: Array Prefix and Suffix Products
order: 0
subsection: Array Prefix and Suffix Products
---

# Array Prefix and Suffix Products

Prefix and suffix aggregates let each position combine information from both sides without division. The key invariant is what has already been accumulated when the current index is written; account for zeroes and overflow constraints.

## Problems in this subsection

- [Product of Array Except Self](./product-of-array-except-self)

## Choosing the right approach

Prefix and suffix aggregates let each position combine information from both sides without division. The key invariant is what has already been accumulated when the current index is written; account for zeroes and overflow constraints.

For each problem, record the invariant, the state stored in the container, and why that state is sufficient. Include duplicate and boundary cases, and distinguish average hash-table costs from worst-case guarantees.
