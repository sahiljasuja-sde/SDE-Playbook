---
title: "Trees and DAG DP"
order: 1091
subsection: "Dynamic Programming - Trees and DAG DP"
---

# Trees and DAG DP

Compute a compact summary for each node after its children or predecessors, then combine those summaries to form the answer.

## Recognize the pattern

Use postorder for tree dependencies and topological order for DAG dependencies. Be explicit about whether a node may be selected, excluded, or combined with a child.

## Included problems

- **91.** [House Robber III](house-robber-iii)
- **92.** [Binary Tree Maximum Path Sum](binary-tree-maximum-path-sum)
- **93.** [Diameter of Binary Tree](diameter-of-binary-tree)
- **94.** [Unique Binary Search Trees](unique-binary-search-trees)
- **95.** [Unique Binary Search Trees II](unique-binary-search-trees-ii)
- **96.** [Binary Tree Cameras](binary-tree-cameras)
- **97.** [Sum of Distances in Tree](sum-of-distances-in-tree)
- **98.** [Longest Increasing Path in a Matrix](longest-increasing-path-in-a-matrix)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
