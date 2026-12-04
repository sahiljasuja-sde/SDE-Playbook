---
title: "Grid and Matrix DP"
order: 1017
subsection: "Dynamic Programming - Grid and Matrix DP"
---

# Grid and Matrix DP

Represent each position by a row-column state and combine valid predecessor states while respecting blocked cells and movement rules.

## Recognize the pattern

State explicitly whether moves come from above, left, diagonals, or a wider neighborhood. Choose a traversal order so every predecessor is already computed, and check row/column boundary behavior.

## Included problems

- **17.** [Unique Paths](unique-paths)
- **18.** [Unique Paths II](unique-paths-ii)
- **19.** [Minimum Path Sum](minimum-path-sum)
- **20.** [Triangle](triangle)
- **21.** [Minimum Falling Path Sum](minimum-falling-path-sum)
- **22.** [Maximal Square](maximal-square)
- **23.** [Dungeon Game](dungeon-game)
- **24.** [Cherry Pickup](cherry-pickup)
- **25.** [Cherry Pickup II](cherry-pickup-ii)
- **26.** [Count Square Submatrices with All Ones](count-square-submatrices-with-all-ones)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
