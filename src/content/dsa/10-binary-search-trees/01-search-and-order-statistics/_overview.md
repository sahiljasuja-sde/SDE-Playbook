---
title: Search and Order Statistics
order: 900
subsection: Binary Search Trees
---

# Search and Order Statistics

BST ordering lets search descend into only one subtree, while inorder traversal visits values in sorted order. Validation must propagate ancestor bounds (not just compare parent and child); order-statistic queries can stop once the requested rank is reached.

## Problems in this subsection

- [Validate Binary Search Tree](./validate-bst)
- [Kth Smallest Element in a BST](./kth-smallest-element-in-a-bst)
- [Search in a Binary Search Tree](./search-in-a-binary-search-tree)
- [Lowest Common Ancestor of a Binary Search Tree](./lowest-common-ancestor-of-a-binary-search-tree)
- [Binary Search Tree Iterator](./binary-search-tree-iterator)

## Interview checklist

BST ordering lets search descend into only one subtree, while inorder traversal visits values in sorted order. Validation must propagate ancestor bounds (not just compare parent and child); order-statistic queries can stop once the requested rank is reached.

For every solution, state the invariant, explain why the traversal order is appropriate, cover null and single-node trees, and analyze auxiliary space in terms of tree height or number of nodes.
