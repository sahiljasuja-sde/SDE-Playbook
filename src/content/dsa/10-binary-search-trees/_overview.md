---
title: Binary Search Trees
order: 10
subsection: Binary Search Trees
---

# Binary Search Trees

Every node has ordered bounds, so search can discard one subtree at each step and inorder traversal visits keys in sorted order. The subsections cover queries, safe updates, construction, and augmented transformations.

## When to use this pattern

Use the BST invariant whenever keys are ordered relative to every ancestor, not only to a node's immediate children. Carry strict lower and upper bounds for validation, and preserve the ordering after insertions, deletions, and transformations.

## Folder map

- [Search and Order Statistics](./01-search-and-order-statistics/_overview)
- [Updates and Recovery](./02-updates-and-recovery/_overview)
- [Construction and Serialization](./03-construction-and-serialization/_overview)
- [Augmented and Transformed BSTs](./04-augmented-and-transformed-bsts/_overview)

## Key checklist

- Confirm whether duplicate keys are allowed and where they belong.
- Use ancestor bounds instead of only parent-child comparisons.
- Track the successor/predecessor links before changing a node.
- Include empty, skewed, and minimum/maximum-value cases.
- Express recursion space in terms of tree height h.
