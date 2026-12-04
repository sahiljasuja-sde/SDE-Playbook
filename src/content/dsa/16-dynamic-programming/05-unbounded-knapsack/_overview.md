---
title: "Unbounded Knapsack"
order: 16
subsection: "Dynamic Programming - Unbounded Knapsack"
---

# Unbounded Knapsack

Items or denominations can be reused, so transitions may repeatedly extend solutions using the same choice.

## Recognize the pattern

For a one-dimensional table, an ascending capacity loop permits reuse of the current item; loop order also determines whether combinations or permutations are counted.

## Included problems

- **37.** [Coin Change](coin-change)
- **38.** [Coin Change II](coin-change-ii)
- **39.** [Perfect Squares](perfect-squares)
- **40.** [Combination Sum IV](combination-sum-iv)
- **41.** [Integer Break](integer-break)
- **42.** [2 Keys Keyboard](2-keys-keyboard)
- **43.** [Form Largest Integer With Digits That Add up to Target](form-largest-integer-with-digits-that-add-up-to-target)
- **44.** [Minimum Cost to Connect Two Groups of Points](minimum-cost-to-connect-two-groups-of-points)
- **45.** [Word Break](word-break)

For each problem, identify the state and transition first, then validate the recurrence against small and boundary inputs before optimizing.
