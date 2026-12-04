---
title: "Q35: Chess / Board Game Engine"
order: 2135
difficulty: Hard
tags: [lld, cpp, board-game, piece-hierarchy, move-validation, undo-stack, chess]
subsection: "LLD - Games and Advanced Domain Models"
---

# Q35: Chess / Board Game Engine

A **Chess / Board Game Engine** models an $8 \times 8$ board, polymorphic piece move-generation/validation (`King`, `Queen`, `Rook`, `Bishop`, `Knight`, `Pawn`), turn enforcement, **Move History with Undo** (recording captured pieces and castling/en-passant/first-move state), and check / checkmate / stalemate detection.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a clean, extensible chess engine modeling the 8x8 board, piece movement rules, turn/check/checkmate validation, and move history/undo.

### 2. Basic Requirements
1. Represent `Position` (`row` `0..7`, `col` `0..7`), `Color` (`WHITE`, `BLACK`), `PieceType`, and `Board` (`8x8` grid).
2. Enforce turn alternation (`WHITE` moves first, then `BLACK`) and reject out-of-bounds, friendly-capture, or path-obstructed moves for sliding pieces (`Rook`, `Bishop`, `Queen`).
3. Reject any move that leaves the moving player's own `King` in check.
4. Support `undoLastMove()` restoring board pieces, `hasMoved` flags, and active turn cleanly.
5. Detect `CHECK`, `CHECKMATE`, and `STALEMATE` states at the end of a turn.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Position` | Board coordinate `(row, col)` with `isValid()` (`0..7`) |
| `Piece` (Abstract) | Holds `Color`, `PieceType`, `hasMoved`, and `canReachPseudoLegal(from, to, board)` |
| `King`, `Queen`, `Rook`, `Bishop`, `Knight`, `Pawn` | Concrete pieces implementing movement/capture rules |
| `MoveRecord` | Stores `from`, `to`, moved piece pointer, captured piece pointer, prior `hadMoved` flag, and prior turn |
| `ChessGameEngine` | Owns `8x8` board, turn state, legal move validation (including self-check filter), move execution/undo, and game status |

### 4. Concepts from Your Roadmap
- **Polymorphic Piece Rules & Path Validation:** Each `Piece` subclass defines movement geometry while `Board` checks sliding path clearance (`isPathClear`).
- **Self-Check Filtering & Undo Stack:** A move is legal only if it is pseudo-legal and doesn't leave the mover's king under attack; `MoveRecord` lets `undoLastMove()` revert state cleanly.

### 5. Your First Task (Before Coding)
1. Why do we check `isPathClear(from, to)` for `Rook`, `Bishop`, and `Queen`, but not for `Knight`?
2. How do we test whether a candidate move leaves the mover's own `King` in check?
3. What is the difference between **Checkmate** and **Stalemate**?
4. Which fields must `MoveRecord` save so `undoLastMove()` restores the exact pre-move board?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Board, Move Validation & Undo Stack Design

```text
ChessGameEngine
 ├── grid[8][8]: unique_ptr<Piece>
 ├── history: vector<MoveRecord> (enables undoLastMove)
 ├── isLegalMove(from, to):
 │     1. in bounds & owned by currentTurn
 │     2. target not occupied by friendly piece
 │     3. piece pseudo-legal + path clear (for sliding pieces)
 │     4. make move temporarily -> verify own King is NOT attacked -> unmake move
 └── evaluateGameState() -> IN_PROGRESS | CHECK | CHECKMATE | STALEMATE
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

using namespace std;

enum class Color {
    WHITE,
    BLACK
};

enum class PieceType {
    KING,
    QUEEN,
    ROOK,
    BISHOP,
    KNIGHT,
    PAWN
};

enum class GameStatus {
    IN_PROGRESS,
    CHECK,
    CHECKMATE,
    STALEMATE
};

struct Position {
    int row; // 0..7
    int col; // 0..7

    bool isValid() const {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    bool operator==(const Position& o) const {
        return row == o.row && col == o.col;
    }
};

class Board;

class Piece {
protected:
    Color color;
    PieceType type;
    bool moved = false;

public:
    Piece(Color c, PieceType t) : color(c), type(t) {}
    virtual ~Piece() = default;

    Color getColor() const { return color; }
    PieceType getType() const { return type; }
    bool hasMoved() const { return moved; }
    void setMoved(bool m) { moved = m; }

    virtual bool canReachPseudoLegal(Position from, Position to, const Board& board) const = 0;
    virtual unique_ptr<Piece> clone() const = 0;
};

class Board {
private:
    unique_ptr<Piece> cells[8][8];

public:
    Board() = default;

    const Piece* at(Position p) const {
        if (!p.isValid()) return nullptr;
        return cells[p.row][p.col].get();
    }

    Piece* mutableAt(Position p) {
        if (!p.isValid()) return nullptr;
        return cells[p.row][p.col].get();
    }

    void setPiece(Position p, unique_ptr<Piece> piece) {
        if (!p.isValid()) return;
        cells[p.row][p.col] = move(piece);
    }

    unique_ptr<Piece> takePiece(Position p) {
        if (!p.isValid()) return nullptr;
        return move(cells[p.row][p.col]);
    }

    bool isPathClear(Position from, Position to) const {
        int dr = (to.row > from.row) ? 1 : (to.row < from.row ? -1 : 0);
        int dc = (to.col > from.col) ? 1 : (to.col < from.col ? -1 : 0);

        int r = from.row + dr;
        int c = from.col + dc;
        while (r != to.row || c != to.col) {
            if (cells[r][c] != nullptr) return false;
            r += dr;
            c += dc;
        }
        return true;
    }
};

class King : public Piece {
public:
    explicit King(Color c) : Piece(c, PieceType::KING) {}
    bool canReachPseudoLegal(Position from, Position to, const Board&) const override {
        return max(abs(from.row - to.row), abs(from.col - to.col)) == 1;
    }
    unique_ptr<Piece> clone() const override { return make_unique<King>(*this); }
};

class Rook : public Piece {
public:
    explicit Rook(Color c) : Piece(c, PieceType::ROOK) {}
    bool canReachPseudoLegal(Position from, Position to, const Board& board) const override {
        if (from.row != to.row && from.col != to.col) return false;
        return board.isPathClear(from, to);
    }
    unique_ptr<Piece> clone() const override { return make_unique<Rook>(*this); }
};

class Bishop : public Piece {
public:
    explicit Bishop(Color c) : Piece(c, PieceType::BISHOP) {}
    bool canReachPseudoLegal(Position from, Position to, const Board& board) const override {
        if (abs(from.row - to.row) != abs(from.col - to.col)) return false;
        return board.isPathClear(from, to);
    }
    unique_ptr<Piece> clone() const override { return make_unique<Bishop>(*this); }
};

class Queen : public Piece {
public:
    explicit Queen(Color c) : Piece(c, PieceType::QUEEN) {}
    bool canReachPseudoLegal(Position from, Position to, const Board& board) const override {
        bool straight = (from.row == to.row || from.col == to.col);
        bool diag = (abs(from.row - to.row) == abs(from.col - to.col));
        if (!straight && !diag) return false;
        return board.isPathClear(from, to);
    }
    unique_ptr<Piece> clone() const override { return make_unique<Queen>(*this); }
};

class Knight : public Piece {
public:
    explicit Knight(Color c) : Piece(c, PieceType::KNIGHT) {}
    bool canReachPseudoLegal(Position from, Position to, const Board&) const override {
        int dr = abs(from.row - to.row);
        int dc = abs(from.col - to.col);
        return (dr == 2 && dc == 1) || (dr == 1 && dc == 2);
    }
    unique_ptr<Piece> clone() const override { return make_unique<Knight>(*this); }
};

class Pawn : public Piece {
public:
    explicit Pawn(Color c) : Piece(c, PieceType::PAWN) {}
    bool canReachPseudoLegal(Position from, Position to, const Board& board) const override {
        int dir = (color == Color::WHITE) ? -1 : 1; // WHITE moves up (row decreases), BLACK moves down
        int startRow = (color == Color::WHITE) ? 6 : 1;

        // Forward 1
        if (to.col == from.col && to.row == from.row + dir && board.at(to) == nullptr) {
            return true;
        }
        // Forward 2 from start row
        if (to.col == from.col && from.row == startRow && to.row == from.row + 2 * dir &&
            board.at(Position{from.row + dir, from.col}) == nullptr && board.at(to) == nullptr) {
            return true;
        }
        // Diagonal capture
        if (abs(to.col - from.col) == 1 && to.row == from.row + dir && board.at(to) != nullptr &&
            board.at(to)->getColor() != color) {
            return true;
        }
        return false;
    }
    unique_ptr<Piece> clone() const override { return make_unique<Pawn>(*this); }
};

struct MoveRecord {
    Position from;
    Position to;
    unique_ptr<Piece> captured;
    bool prevHadMoved;
    Color prevTurn;
};

class ChessGameEngine {
private:
    Board board;
    Color turn = Color::WHITE;
    GameStatus status = GameStatus::IN_PROGRESS;
    vector<MoveRecord> history;

    static Color opponentOf(Color c) {
        return (c == Color::WHITE) ? Color::BLACK : Color::WHITE;
    }

    Position findKing(Color c) const {
        for (int r = 0; r < 8; ++r) {
            for (int col = 0; col < 8; ++col) {
                const Piece* p = board.at(Position{r, col});
                if (p && p->getColor() == c && p->getType() == PieceType::KING) {
                    return Position{r, col};
                }
            }
        }
        return Position{-1, -1};
    }

public:
    ChessGameEngine() {
        setupStandardBoard();
    }

    void setupStandardBoard() {
        for (int c = 0; c < 8; ++c) {
            board.setPiece(Position{1, c}, make_unique<Pawn>(Color::BLACK));
            board.setPiece(Position{6, c}, make_unique<Pawn>(Color::WHITE));
        }
        board.setPiece(Position{0, 0}, make_unique<Rook>(Color::BLACK));
        board.setPiece(Position{0, 7}, make_unique<Rook>(Color::BLACK));
        board.setPiece(Position{7, 0}, make_unique<Rook>(Color::WHITE));
        board.setPiece(Position{7, 7}, make_unique<Rook>(Color::WHITE));

        board.setPiece(Position{0, 1}, make_unique<Knight>(Color::BLACK));
        board.setPiece(Position{0, 6}, make_unique<Knight>(Color::BLACK));
        board.setPiece(Position{7, 1}, make_unique<Knight>(Color::WHITE));
        board.setPiece(Position{7, 6}, make_unique<Knight>(Color::WHITE));

        board.setPiece(Position{0, 2}, make_unique<Bishop>(Color::BLACK));
        board.setPiece(Position{0, 5}, make_unique<Bishop>(Color::BLACK));
        board.setPiece(Position{7, 2}, make_unique<Bishop>(Color::WHITE));
        board.setPiece(Position{7, 5}, make_unique<Bishop>(Color::WHITE));

        board.setPiece(Position{0, 3}, make_unique<Queen>(Color::BLACK));
        board.setPiece(Position{0, 4}, make_unique<King>(Color::BLACK));
        board.setPiece(Position{7, 3}, make_unique<Queen>(Color::WHITE));
        board.setPiece(Position{7, 4}, make_unique<King>(Color::WHITE));
    }

    bool isInCheck(Color kingColor) const {
        Position kPos = findKing(kingColor);
        if (!kPos.isValid()) return false;
        Color opp = opponentOf(kingColor);

        for (int r = 0; r < 8; ++r) {
            for (int c = 0; c < 8; ++c) {
                Position from{r, c};
                const Piece* p = board.at(from);
                if (p && p->getColor() == opp && p->canReachPseudoLegal(from, kPos, board)) {
                    return true;
                }
            }
        }
        return false;
    }

    bool isLegalMove(Position from, Position to) {
        if (!from.isValid() || !to.isValid() || from == to) return false;
        if (status == GameStatus::CHECKMATE || status == GameStatus::STALEMATE) return false;

        const Piece* mover = board.at(from);
        if (!mover || mover->getColor() != turn) return false;

        const Piece* target = board.at(to);
        if (target && target->getColor() == turn) return false;

        if (!mover->canReachPseudoLegal(from, to, board)) return false;

        // Temporarily apply move to check self-check
        bool prevMoved = mover->hasMoved();
        unique_ptr<Piece> movingPiece = board.takePiece(from);
        unique_ptr<Piece> capturedPiece = board.takePiece(to);
        movingPiece->setMoved(true);
        board.setPiece(to, move(movingPiece));

        bool selfCheck = isInCheck(turn);

        // Revert temporary move
        unique_ptr<Piece> restoredMover = board.takePiece(to);
        restoredMover->setMoved(prevMoved);
        board.setPiece(from, move(restoredMover));
        if (capturedPiece) {
            board.setPiece(to, move(capturedPiece));
        }

        return !selfCheck;
    }

    bool makeMove(Position from, Position to) {
        if (!isLegalMove(from, to)) return false;

        Piece* mover = board.mutableAt(from);
        bool prevMoved = mover->hasMoved();
        Color prevTurn = turn;

        unique_ptr<Piece> movingPiece = board.takePiece(from);
        unique_ptr<Piece> capturedPiece = board.takePiece(to);
        movingPiece->setMoved(true);
        board.setPiece(to, move(movingPiece));

        history.push_back(MoveRecord{from, to, move(capturedPiece), prevMoved, prevTurn});
        turn = opponentOf(turn);

        bool oppInCheck = isInCheck(turn);
        bool hasAnyLegal = false;
        for (int r = 0; r < 8 && !hasAnyLegal; ++r) {
            for (int c = 0; c < 8 && !hasAnyLegal; ++c) {
                const Piece* p = board.at(Position{r, c});
                if (!p || p->getColor() != turn) continue;
                for (int tr = 0; tr < 8 && !hasAnyLegal; ++tr) {
                    for (int tc = 0; tc < 8; ++tc) {
                        if (isLegalMove(Position{r, c}, Position{tr, tc})) {
                            hasAnyLegal = true;
                            break;
                        }
                    }
                }
            }
        }

        if (!hasAnyLegal) {
            status = oppInCheck ? GameStatus::CHECKMATE : GameStatus::STALEMATE;
        } else {
            status = oppInCheck ? GameStatus::CHECK : GameStatus::IN_PROGRESS;
        }
        return true;
    }

    bool undoLastMove() {
        if (history.empty()) return false;
        MoveRecord rec = move(history.back());
        history.pop_back();

        unique_ptr<Piece> movedPiece = board.takePiece(rec.to);
        movedPiece->setMoved(rec.prevHadMoved);
        board.setPiece(rec.from, move(movedPiece));
        if (rec.captured) {
            board.setPiece(rec.to, move(rec.captured));
        }

        turn = rec.prevTurn;
        status = isInCheck(turn) ? GameStatus::CHECK : GameStatus::IN_PROGRESS;
        return true;
    }

    GameStatus getStatus() const { return status; }
    Color getTurn() const { return turn; }
};

// ---------- Demo ----------

int main() {
    ChessGameEngine game;
    // Scholar's mate opening moves
    bool ok1 = game.makeMove(Position{6, 4}, Position{4, 4}); // White e2-e4
    bool ok2 = game.makeMove(Position{1, 4}, Position{3, 4}); // Black e7-e5
    bool ok3 = game.makeMove(Position{7, 5}, Position{4, 2}); // White Bf1-c4
    bool ok4 = game.makeMove(Position{0, 1}, Position{2, 2}); // Black Nb8-c6
    bool ok5 = game.makeMove(Position{7, 3}, Position{3, 7}); // White Qd1-h5
    bool ok6 = game.makeMove(Position{0, 6}, Position{2, 5}); // Black Ng8-f6
    bool ok7 = game.makeMove(Position{3, 7}, Position{1, 5}); // White Qh5xf7# (Checkmate)

    cout << "Moves 1..7 succeeded? " << (ok1 && ok2 && ok3 && ok4 && ok5 && ok6 && ok7) << "\n";
    cout << "Status after move 7: "
         << (game.getStatus() == GameStatus::CHECKMATE ? "CHECKMATE" : "OTHER") << "\n";

    game.undoLastMove();
    cout << "Status after undoLastMove(): "
         << (game.getStatus() == GameStatus::IN_PROGRESS ? "IN_PROGRESS" : "OTHER") << "\n";
    return 0;
}
```

**Output:**
```text
Moves 1..7 succeeded? 1
Status after move 7: CHECKMATE
Status after undoLastMove(): IN_PROGRESS
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Make/Unmake Move for Self-Check & Undo Stack
`isLegalMove()` temporarily moves the piece, checks `isInCheck(turn)` across all opponent pieces, and immediately restores the board so no move can leave one's own king exposed. `makeMove()` records a `MoveRecord` (including captured piece ownership and `prevHadMoved`) so `undoLastMove()` rewinds state cleanly.

### 2. Complexity Table
- `isLegalMove()`: **$O(64)$** worst-case scan of opponent attackers (`O(1)` bounded $8 \times 8$ board).
- `makeMove()` / `undoLastMove()`: **$O(1)$** piece move plus endgame legal-move check over the $8 \times 8$ board.

---

## Part 4: Revision Strategy & Interview Tips
- **Separate Pseudo-Legal from Legal Moves:** Pseudo-legal checks piece geometry/path; legal checks that the move doesn't leave your own King in check.
- **Show Exact Undo State Restoration:** Mention saving captured pieces and prior `hasMoved` flags so `undoLastMove()` is lossless.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle special moves like castling, en passant, and pawn promotion?
**Answer:** Extend `MoveRecord` and `makeMove()` with special-move flags: verify king/rook unmoved status and unattacked squares for castling, check adjacent opponent pawn double-step on the prior move for en passant, and promote a pawn reaching rank `0` or `7` to `Queen` (or chosen piece).

### Follow-Up 2: How do you detect checkmate vs. stalemate?
**Answer:** After switching turns, check if any legal move exists for the side to move (`hasAnyLegal`); if none exist and `isInCheck(turn)` is true it is `CHECKMATE`, while if none exist and `isInCheck(turn)` is false it is `STALEMATE`.

### Follow-Up 3: How do you implement move undo cleanly without leaking memory?
**Answer:** Store `unique_ptr<Piece> captured` inside `MoveRecord` and move it back into `board.setPiece(rec.to, move(rec.captured))` on `undoLastMove()`.

### Follow-Up 4: Why check `board.isPathClear(from, to)` for `Rook`, `Bishop`, and `Queen`?
**Answer:** Sliding pieces cannot jump over intervening pieces along their rank, file, or diagonal.

### Follow-Up 5: How do you prevent a player from moving when it isn't their turn?
**Answer:** Check `mover->getColor() == turn` inside `isLegalMove()`.

### Follow-Up 6: How do you support game serialization / FEN export?
**Answer:** Iterate rows `0..7` and columns `0..7`, mapping each `Piece` (`Color` + `PieceType`) to standard FEN piece characters (`K/Q/R/B/N/P` and lowercase for Black).

### Follow-Up 7: What happens if a pawn moves two squares forward on its first move?
**Answer:** `Pawn::canReachPseudoLegal()` allows `2 * dir` from `startRow` (`6` for White, `1` for Black) when both intermediate and target squares are empty.

### Follow-Up 8: How can you expose all legal moves for UI move hints?
**Answer:** Iterate all `(from, to)` pairs on the `8x8` board and collect those where `isLegalMove(from, to)` returns `true`.
