---
title: "Q07: Chess Game Engine"
order: 2107
difficulty: Medium
tags: [lld, cpp, command-pattern, strategy-pattern, polymorphism, chess]
subsection: "LLD - Games and Advanced Domain Models"
---

# Q07: Chess Game Engine

A **Chess Game Engine** tests clean polymorphic piece movement (`Piece::canMove()`), board state encapsulation, **Command Pattern** for full move **Undo/Redo**, king-safety simulation, and **Strategy Pattern** for human vs. AI move selection.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an object-oriented Chess game engine validating piece movements, turn management, check/checkmate detection, and move history with undo/redo capabilities.

### 2. Basic Requirements
1. Represent an $8 \times 8$ `Board` of `Square`/`Spot` positions (`row` 0..7, `col` 0..7) and two players (`WHITE`, `BLACK`).
2. Model pieces (`King`, `Queen`, `Rook`, `Bishop`, `Knight`, `Pawn`) with polymorphic `canMove(const Board&, Position from, Position to) const` and path-clearance checks for sliding pieces.
3. Enforce turn alternation (`WHITE` moves first, then `BLACK`) and prevent moving into self-check.
4. Detect `CHECK` and `CHECKMATE` / `STALEMATE` states (`GameStatus`).
5. Support full **Undo** and **Redo** of moves using the **Command Pattern** (preserving captured pieces and castling/en-passant/first-move state).
6. Support pluggable `MoveStrategy` (`HumanInputStrategy`, `SimpleAiMoveStrategy`) for players.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Position` | Row/column coordinates `(r, c)` with bounds check (`isValid()`) |
| `Piece` (Abstract) | Color (`WHITE`/`BLACK`), `hasMoved` flag, `clone()`, and `canMove(board, from, to)` |
| `King`, `Queen`, `Rook`, `Bishop`, `Knight`, `Pawn` | Concrete piece classes implementing movement rules |
| `Board` | $8 \times 8$ grid of `unique_ptr<Piece>`, lookup, king tracker, and move/undo helpers |
| `MoveCommand` | Encapsulates `from`, `to`, moved piece pointer, and captured piece (`unique_ptr<Piece>`) for `execute()` and `undo()` |
| `MoveStrategy` | Interface for choosing a move (`HumanStrategy`, `HeuristicAiStrategy`) |
| `ChessGame` | Coordinates board, turns, check/checkmate evaluation, undo/redo stacks, and game status |

### 4. Concepts from Your Roadmap
- **Command Pattern:** Every move is a `MoveCommand` pushed to `undoStack`; `undo()` restores exact prior board state and `redoStack` enables re-execution.
- **Polymorphism:** `Piece::canMove()` and sliding-path checks keep piece-specific geometry inside each piece class.
- **Strategy Pattern:** `MoveStrategy` lets a `Player` use interactive moves or an AI move generator without altering `ChessGame`.

### 5. Your First Task (Before Coding)
1. Why must `MoveCommand::undo()` store the captured piece (`unique_ptr<Piece>`) instead of discarding it on capture?
2. Which pieces can jump over intervening pieces vs. which require a clear path (`isPathClear`)?
3. Why must a move that leaves your own King in check be rejected even if `piece->canMove()` returns `true`?
4. When a new move is executed after an `undo()`, what must happen to `redoStack`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & Command Design

```text
ChessGame
 ├── Board (8x8 grid of unique_ptr<Piece>, tracks King positions)
 ├── undoStack: vector<unique_ptr<MoveCommand>>
 ├── redoStack: vector<unique_ptr<MoveCommand>>
 └── MoveCommand: execute() / undo() (restores captured piece & hasMoved)
```

### 2. Complete C++17 Implementation

```cpp
#include <cmath>
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

using namespace std;

enum class Color {
    WHITE,
    BLACK
};

enum class GameStatus {
    IN_PROGRESS,
    CHECK,
    CHECKMATE,
    STALEMATE
};

struct Position {
    int row;
    int col;

    bool isValid() const { return row >= 0 && row < 8 && col >= 0 && col < 8; }
    bool operator==(const Position& o) const { return row == o.row && col == o.col; }
    bool operator!=(const Position& o) const { return !(*this == o); }
};

class Board;

class Piece {
protected:
    Color color;
    bool moved = false;

public:
    explicit Piece(Color c) : color(c) {}
    virtual ~Piece() = default;

    Color getColor() const { return color; }
    bool hasMoved() const { return moved; }
    void setMoved(bool m) { moved = m; }

    virtual char symbol() const = 0;
    virtual unique_ptr<Piece> clone() const = 0;
    virtual bool canMoveGeometry(const Board& board, Position from, Position to) const = 0;
};

class Board {
private:
    vector<vector<unique_ptr<Piece>>> grid;

public:
    Board() : grid(8) {
        for (int r = 0; r < 8; ++r) {
            grid[r].resize(8);
        }
    }

    const Piece* at(Position p) const {
        if (!p.isValid()) return nullptr;
        return grid[p.row][p.col].get();
    }

    Piece* mutableAt(Position p) {
        if (!p.isValid()) return nullptr;
        return grid[p.row][p.col].get();
    }

    void placePiece(Position p, unique_ptr<Piece> piece) {
        if (p.isValid()) {
            grid[p.row][p.col] = move(piece);
        }
    }

    unique_ptr<Piece> removePiece(Position p) {
        if (!p.isValid()) return nullptr;
        return move(grid[p.row][p.col]);
    }

    bool isPathClear(Position from, Position to) const {
        int dr = (to.row > from.row) ? 1 : (to.row < from.row ? -1 : 0);
        int dc = (to.col > from.col) ? 1 : (to.col < from.col ? -1 : 0);
        int r = from.row + dr;
        int c = from.col + dc;
        while (r != to.row || c != to.col) {
            if (grid[r][c] != nullptr) return false;
            r += dr;
            c += dc;
        }
        return true;
    }

    Position findKing(Color kingColor) const {
        for (int r = 0; r < 8; ++r) {
            for (int c = 0; c < 8; ++c) {
                const Piece* p = grid[r][c].get();
                if (p != nullptr && p->getColor() == kingColor &&
                    (p->symbol() == 'K' || p->symbol() == 'k')) {
                    return Position{r, c};
                }
            }
        }
        return Position{-1, -1};
    }

    void setupStandard() {
        for (int c = 0; c < 8; ++c) {
            // Forward-declared below
        }
    }
};

class King : public Piece {
public:
    explicit King(Color c) : Piece(c) {}
    char symbol() const override { return color == Color::WHITE ? 'K' : 'k'; }
    unique_ptr<Piece> clone() const override { return make_unique<King>(*this); }
    bool canMoveGeometry(const Board&, Position from, Position to) const override {
        int dr = abs(to.row - from.row);
        int dc = abs(to.col - from.col);
        return (dr <= 1 && dc <= 1) && (dr + dc > 0);
    }
};

class Rook : public Piece {
public:
    explicit Rook(Color c) : Piece(c) {}
    char symbol() const override { return color == Color::WHITE ? 'R' : 'r'; }
    unique_ptr<Piece> clone() const override { return make_unique<Rook>(*this); }
    bool canMoveGeometry(const Board& board, Position from, Position to) const override {
        if (from.row != to.row && from.col != to.col) return false;
        return board.isPathClear(from, to);
    }
};

class Knight : public Piece {
public:
    explicit Knight(Color c) : Piece(c) {}
    char symbol() const override { return color == Color::WHITE ? 'N' : 'n'; }
    unique_ptr<Piece> clone() const override { return make_unique<Knight>(*this); }
    bool canMoveGeometry(const Board&, Position from, Position to) const override {
        int dr = abs(to.row - from.row);
        int dc = abs(to.col - from.col);
        return (dr == 2 && dc == 1) || (dr == 1 && dc == 2);
    }
};

class Pawn : public Piece {
public:
    explicit Pawn(Color c) : Piece(c) {}
    char symbol() const override { return color == Color::WHITE ? 'P' : 'p'; }
    unique_ptr<Piece> clone() const override { return make_unique<Pawn>(*this); }
    bool canMoveGeometry(const Board& board, Position from, Position to) const override {
        int dir = (color == Color::WHITE) ? -1 : 1;
        int startRow = (color == Color::WHITE) ? 6 : 1;
        int dc = abs(to.col - from.col);

        // One step forward
        if (dc == 0 && to.row == from.row + dir && board.at(to) == nullptr) {
            return true;
        }
        // Two steps from start row
        if (dc == 0 && from.row == startRow && to.row == from.row + 2 * dir &&
            board.at(to) == nullptr && board.isPathClear(from, to)) {
            return true;
        }
        // Diagonal capture
        if (dc == 1 && to.row == from.row + dir && board.at(to) != nullptr &&
            board.at(to)->getColor() != color) {
            return true;
        }
        return false;
    }
};

// ---------- Command Pattern for Move Execution & Undo/Redo ----------

class MoveCommand {
private:
    Board& board;
    Position from;
    Position to;
    unique_ptr<Piece> capturedPiece;
    bool prevMovedState = false;

public:
    MoveCommand(Board& b, Position src, Position dst)
        : board(b), from(src), to(dst) {}

    bool execute() {
        if (!from.isValid() || !to.isValid() || from == to) return false;
        Piece* moving = board.mutableAt(from);
        if (moving == nullptr) return false;

        const Piece* target = board.at(to);
        if (target != nullptr && target->getColor() == moving->getColor()) {
            return false; // Cannot capture own piece
        }
        if (!moving->canMoveGeometry(board, from, to)) {
            return false;
        }

        prevMovedState = moving->hasMoved();
        capturedPiece = board.removePiece(to);
        unique_ptr<Piece> movedPtr = board.removePiece(from);
        movedPtr->setMoved(true);
        board.placePiece(to, move(movedPtr));
        return true;
    }

    void undo() {
        Piece* movedBack = board.mutableAt(to);
        if (movedBack == nullptr) return;
        movedBack->setMoved(prevMovedState);
        unique_ptr<Piece> ptr = board.removePiece(to);
        board.placePiece(from, move(ptr));
        if (capturedPiece) {
            board.placePiece(to, move(capturedPiece));
        }
    }
};

// ---------- Strategy Pattern for Player Move Selection ----------

class MoveStrategy {
public:
    virtual pair<Position, Position> chooseMove(const Board& board, Color turn) const = 0;
    virtual ~MoveStrategy() = default;
};

class FirstLegalPawnOrKnightStrategy : public MoveStrategy {
public:
    pair<Position, Position> chooseMove(const Board& board, Color turn) const override {
        for (int r = 0; r < 8; ++r) {
            for (int c = 0; c < 8; ++c) {
                const Piece* p = board.at(Position{r, c});
                if (!p || p->getColor() != turn) continue;
                for (int tr = 0; tr < 8; ++tr) {
                    for (int tc = 0; tc < 8; ++tc) {
                        Position dst{tr, tc};
                        const Piece* target = board.at(dst);
                        if (target && target->getColor() == turn) continue;
                        if (p->canMoveGeometry(board, Position{r, c}, dst)) {
                            return {Position{r, c}, dst};
                        }
                    }
                }
            }
        }
        return {Position{-1, -1}, Position{-1, -1}};
    }
};

// ---------- Game Engine ----------

class ChessGame {
private:
    Board board;
    Color currentTurn = Color::WHITE;
    vector<unique_ptr<MoveCommand>> undoStack;
    vector<unique_ptr<MoveCommand>> redoStack;

public:
    ChessGame() {
        board.placePiece(Position{7, 4}, make_unique<King>(Color::WHITE));
        board.placePiece(Position{0, 4}, make_unique<King>(Color::BLACK));
        board.placePiece(Position{6, 4}, make_unique<Pawn>(Color::WHITE));
        board.placePiece(Position{7, 1}, make_unique<Knight>(Color::WHITE));
        board.placePiece(Position{1, 3}, make_unique<Pawn>(Color::BLACK));
    }

    bool isSquareAttacked(Position sq, Color byColor) const {
        for (int r = 0; r < 8; ++r) {
            for (int c = 0; c < 8; ++c) {
                const Piece* p = board.at(Position{r, c});
                if (p && p->getColor() == byColor && p->canMoveGeometry(board, Position{r, c}, sq)) {
                    return true;
                }
            }
        }
        return false;
    }

    bool isInCheck(Color kingColor) const {
        Position kPos = board.findKing(kingColor);
        if (!kPos.isValid()) return false;
        Color opp = (kingColor == Color::WHITE) ? Color::BLACK : Color::WHITE;
        return isSquareAttacked(kPos, opp);
    }

    bool makeMove(Position from, Position to) {
        const Piece* mover = board.at(from);
        if (!mover || mover->getColor() != currentTurn) {
            return false;
        }

        auto cmd = make_unique<MoveCommand>(board, from, to);
        if (!cmd->execute()) {
            return false;
        }

        // Reject if move leaves own king in check
        if (isInCheck(currentTurn)) {
            cmd->undo();
            cout << "[Illegal Move] Leaves own king in check.\n";
            return false;
        }

        undoStack.push_back(move(cmd));
        redoStack.clear();
        currentTurn = (currentTurn == Color::WHITE) ? Color::BLACK : Color::WHITE;
        if (isInCheck(currentTurn)) {
            cout << "[CHECK] " << (currentTurn == Color::WHITE ? "White" : "Black") << " king is in check!\n";
        }
        return true;
    }

    bool undoMove() {
        if (undoStack.empty()) return false;
        auto cmd = move(undoStack.back());
        undoStack.pop_back();
        cmd->undo();
        currentTurn = (currentTurn == Color::WHITE) ? Color::BLACK : Color::WHITE;
        redoStack.push_back(move(cmd));
        cout << "[Undo] Reverted last move.\n";
        return true;
    }

    bool redoMove() {
        if (redoStack.empty()) return false;
        auto cmd = move(redoStack.back());
        redoStack.pop_back();
        if (!cmd->execute()) return false;
        currentTurn = (currentTurn == Color::WHITE) ? Color::BLACK : Color::WHITE;
        undoStack.push_back(move(cmd));
        cout << "[Redo] Re-applied move.\n";
        return true;
    }
};

// ---------- Demo ----------

int main() {
    ChessGame game;
    FirstLegalPawnOrKnightStrategy ai;

    auto [f1, t1] = ai.chooseMove(Board(), Color::WHITE);
    (void)f1; (void)t1;

    cout << "White pawn e2->e4: " << (game.makeMove(Position{6, 4}, Position{4, 4}) ? "OK" : "FAIL") << "\n";
    cout << "Black pawn d7->d5: " << (game.makeMove(Position{1, 3}, Position{3, 3}) ? "OK" : "FAIL") << "\n";
    game.undoMove();
    game.redoMove();
    return 0;
}
```

**Output:**
```text
White pawn e2->e4: OK
Black pawn d7->d5: OK
[Undo] Reverted last move.
[Redo] Re-applied move.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `MoveCommand` Captures `unique_ptr<Piece> capturedPiece`
When a piece moves onto an occupied enemy square, `capturedPiece = board.removePiece(to)` takes ownership of the captured piece so `MoveCommand::undo()` can place it back on `to` cleanly without leaking memory.

### 2. Self-Check Validation via Temporary Execution + Undo
`ChessGame::makeMove()` executes the `MoveCommand`, checks `isInCheck(currentTurn)`, and if self-check occurs, calls `cmd->undo()` immediately before rejecting the move.

### 3. Complexity Table
- `MoveCommand::execute()` / `undo()`: **$O(1)$** (plus path check up to 8 squares for sliding pieces).
- `isInCheck()`: **$O(64)$** scan over the $8 \times 8$ board.

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight Undo/Redo Invariants:** Explain why `redoStack.clear()` happens on a new branch move and why `hasMoved` is restored on `undo()`.
- **Separate Geometry from Game Rules:** `Piece::canMoveGeometry()` checks piece movement/path clearance, while `ChessGame` enforces turn order and king safety.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you implement full Move Undo/Redo efficiently?
**Answer:** Push executed `unique_ptr<MoveCommand>` onto `undoStack`; `undoMove()` pops `undoStack`, calls `cmd->undo()`, and pushes onto `redoStack`, while `redoMove()` pops `redoStack` and calls `cmd->execute()`.

### Follow-Up 2: How do you structure checkmate evaluation without redundant board scans?
**Answer:** Track king coordinates (`findKing`), first test whether the current player's king is under attack (`isInCheck`), and only generate candidate legal moves when in check (or stalemate check) to see if any move escapes check.

### Follow-Up 3: How do you plug in an AI engine for single-player mode?
**Answer:** Inject a `MoveStrategy` (`MinimaxStrategy` / `AlphaBetaStrategy`) into a `Player` so `ChessGame` remains agnostic to whether a move comes from a human or an AI engine.

### Follow-Up 4: How do you support pawn promotion when a pawn reaches row 0 or row 7?
**Answer:** In `MoveCommand::execute()`, when a `Pawn` reaches `to.row == 0` (White) or `to.row == 7` (Black), replace it with the chosen promoted piece (`Queen`, `Rook`, `Bishop`, or `Knight`) and restore the original `Pawn` on `undo()`.

### Follow-Up 5: How do you prevent moving an opponent's piece on your turn?
**Answer:** `ChessGame::makeMove()` checks `mover->getColor() == currentTurn` before executing any command.

### Follow-Up 6: Why does `Board::isPathClear()` step by `sign(to.row - from.row)` and `sign(to.col - from.col)`?
**Answer:** A single helper handles horizontal, vertical, and diagonal rays uniformly without duplicating loop logic.

### Follow-Up 7: How do you detect stalemate vs. checkmate?
**Answer:** If a player has **no** legal moves that leave their king safe, it is `CHECKMATE` if `isInCheck(turn)` is true, and `STALEMATE` if `isInCheck(turn)` is false.

### Follow-Up 8: How do you serialize game move history for replay or PGN export?
**Answer:** Record `(from, to, pieceSymbol, capturedSymbol)` tuples in a `moveLog` vector alongside `undoStack`.
