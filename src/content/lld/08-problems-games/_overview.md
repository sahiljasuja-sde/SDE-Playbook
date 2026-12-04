---
title: Problems: Games
order: 8
---

# Problems: Games

Game-design problems are state-transition problems with a small, explicit domain. Separate immutable or slowly changing rules (board dimensions, jump locations, piece movement) from mutable game state (turn, positions, outcome). Put legal-move validation at one boundary and update state only after validation succeeds. Keeping randomness and input/output outside the transition logic makes behavior deterministic and easier to test.

## Concept map

- **Tic-Tac-Toe:** board representation, player turn, legal placement, win/draw detection, and terminal outcome.
- **Snake and Ladder:** board transitions, player positions, injected dice rolls, turn progression, and finish policy.
- **Chess:** piece move generation, board occupancy, legal-move filtering for king safety, turn/history, and special rules.

## Choosing and trading off

For small boards, a direct array and straightforward scans are usually clearer than elaborate indexes. Optimize only after identifying the dominant operation; incremental counters can accelerate win checks but must stay consistent with the board. Represent a move as a value and make the transition function deterministic. For games with large rule sets, split candidate-move generation from validation of global constraints. A full chess engine is much broader than piece movement alone, so state the scope you can implement during an interview.

## Common pitfalls

Mutating the board before rejecting an illegal move leaves corrupted state. Hidden random-number generation makes tests flaky. Define exact-finish, chained-jump, draw, and terminal-state rules instead of assuming them. Chess requires special attention to castling rights, en-passant timing, promotion, repetition, and stalemate.

## Interview approach

**Checklist:** clarify board/rule variants; define state and legal transitions; walk through a normal move and a rejected move; identify terminal conditions; state the complexity of validation; inject randomness; test boundary positions and state preservation; and call out any rules intentionally left outside the implementation. Code samples are focused Modern C++17/20 excerpts, not complete applications.

## Topics

- [Design Tic-Tac-Toe](design-tic-tac-toe.md)
- [Design Snake and Ladder](design-snake-and-ladder.md)
- [Design Chess](design-chess.md)
