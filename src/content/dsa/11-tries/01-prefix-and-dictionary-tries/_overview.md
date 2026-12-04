---
title: Prefix and Dictionary Tries
order: 900
subsection: Tries
---

# Prefix and Dictionary Tries

A trie shares common prefixes so lookup cost depends on key length rather than the number of stored words. Track terminal words separately from child edges; wildcard search and board search add DFS with pruning over the trie.

## Problems in this subsection

- [Implement Trie (Prefix Tree)](./implement-trie-prefix-tree)
- [Design Add and Search Words Data Structure](./design-add-and-search-words-data-structure)
- [Word Search II](./word-search-ii)
- [Search Suggestions System](./search-suggestions-system)

## Interview checklist

A trie shares common prefixes so lookup cost depends on key length rather than the number of stored words. Track terminal words separately from child edges; wildcard search and board search add DFS with pruning over the trie.

For every solution, state the invariant, explain why the traversal order is appropriate, cover null and single-node trees, and analyze auxiliary space in terms of tree height or number of nodes.
