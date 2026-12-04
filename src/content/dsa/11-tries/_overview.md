---
title: Tries
order: 11
subsection: Tries
---

# Tries

A trie shares prefixes among keys. Character tries support dictionary and prefix queries; bitwise tries represent fixed-width integers and greedily choose branches to optimize XOR.

## When to use this pattern

Use a trie when many strings share prefixes or when a decision can be made one character or bit at a time. Mark terminal nodes separately from child edges, and account for memory proportional to the total number of inserted characters or bits.

## Folder map

- [Prefix and Dictionary Tries](./01-prefix-and-dictionary-tries/_overview)
- [Bitwise Tries](./02-bitwise-tries/_overview)

## Key checklist

- Distinguish a missing edge from a non-terminal prefix.
- Remove or mark found words to prune repeated search work.
- Check empty strings, duplicate words, and shared prefixes.
- For bitwise tries, state the width, signedness, and greedy XOR invariant.
