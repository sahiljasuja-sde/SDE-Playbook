---
title: Updates and Recovery
order: 900
subsection: Binary Search Trees
---

# Updates and Recovery

Insertion and deletion preserve the BST invariant by changing only the search path and reconnecting a successor or predecessor when necessary. Recovery identifies misplaced inorder values without rebuilding the tree; trimming prunes ranges using the ordering property.

## Problems in this subsection

- [Insert into a Binary Search Tree](./insert-into-a-binary-search-tree)
- [Delete Node in a BST](./delete-node-in-a-bst)
- [Recover Binary Search Tree](./recover-binary-search-tree)
- [Trim a Binary Search Tree](./trim-a-binary-search-tree)

## Interview checklist

Insertion and deletion preserve the BST invariant by changing only the search path and reconnecting a successor or predecessor when necessary. Recovery identifies misplaced inorder values without rebuilding the tree; trimming prunes ranges using the ordering property.

For every solution, state the invariant, explain why the traversal order is appropriate, cover null and single-node trees, and analyze auxiliary space in terms of tree height or number of nodes.
