---
title: "Interval and Matrix Chain DP"
order: 1075
subsection: "Dynamic Programming - Interval and Matrix Chain DP"
---

# Interval and Matrix Chain DP

Solve a range by selecting a final split or operation and combining the independently solved left and right intervals.

## Recognize the pattern

Iterate by increasing interval length. Enumerating all split points commonly leads to O(n^3) time, so first confirm the input constraints and whether a structural optimization applies.

## Included problems

- **75.** [Burst Balloons](burst-balloons)
- **76.** [Minimum Cost to Cut a Stick](minimum-cost-to-cut-a-stick)
- **77.** [Minimum Score Triangulation of Polygon](minimum-score-triangulation-of-polygon)
- **78.** [Strange Printer](strange-printer)
- **79.** [Remove Boxes](remove-boxes)
- **80.** [Minimum Cost to Merge Stones](minimum-cost-to-merge-stones)
- **81.** [Guess Number Higher or Lower II](guess-number-higher-or-lower-ii)
- **82.** [Predict the Winner](predict-the-winner)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
