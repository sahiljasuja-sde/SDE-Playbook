---
title: Greedy, Intervals, and Bit Manipulation Pattern Guide
order: 1
subsection: Pattern Guide
---

# Greedy, Intervals, and Bit Manipulation: DSA Pattern Guide

## Recognition

Intervals need sorting and merge/skip decisions; bit tricks follow directly from binary representation.

## Workflow

1. Define the exact state and whether it is a suffix, prefix, window, node, or candidate solution.
2. Write the transition or pointer move that reduces the state.
3. Preserve the invariant after every iteration or recursive call.
4. Prove skipped choices or pruned branches cannot improve the answer.
5. Check empty input, duplicates, boundaries, and integer overflow.

## Implementation patterns

- Prefer `std::size_t` carefully when loops can use -1 sentinels; convert to `int` only where bounds are guaranteed.
- Use `long long` for sums or areas that may exceed 32-bit range.
- Separate input/output signatures from internal helpers for readability.
- Do not add containers whose only purpose is a language-specific implementation habit.

## Typical complexity targets

Use the smallest asymptotic bound that follows from the invariant; document extra auxiliary memory separately from the answer vector or output structure.
