---
title: Construction, Serialization, and Encodings
order: 900
subsection: "Trees: BFS and DFS"
---

# Construction, Serialization, and Encodings

Tree construction from traversals depends on identifying an unambiguous root and partitioning the remaining traversal ranges. Serialization must encode enough null-child structure to reconstruct the exact shape; test empty trees, duplicate values, and token boundaries.

## Problems in this subsection

- [Construct Binary Tree from Preorder and Inorder Traversal](./construct-binary-tree-from-preorder-and-inorder-traversal)
- [Construct Binary Tree from Inorder and Postorder Traversal](./construct-binary-tree-from-inorder-and-postorder-traversal)
- [Serialize and Deserialize Binary Tree](./serialize-and-deserialize-binary-tree)
- [Construct Binary Tree from Preorder and Postorder Traversal](./construct-binary-tree-from-preorder-and-postorder-traversal)
- [Maximum Binary Tree](./maximum-binary-tree)
- [Find Duplicate Subtrees](./find-duplicate-subtrees)
- [All Possible Full Binary Trees](./all-possible-full-binary-trees)
- [Path In Zigzag Labelled Binary Tree](./path-in-zigzag-labelled-binary-tree)

## Interview checklist

Tree construction from traversals depends on identifying an unambiguous root and partitioning the remaining traversal ranges. Serialization must encode enough null-child structure to reconstruct the exact shape; test empty trees, duplicate values, and token boundaries.

For every solution, state the invariant, explain why the traversal order is appropriate, cover null and single-node trees, and analyze auxiliary space in terms of tree height or number of nodes.
