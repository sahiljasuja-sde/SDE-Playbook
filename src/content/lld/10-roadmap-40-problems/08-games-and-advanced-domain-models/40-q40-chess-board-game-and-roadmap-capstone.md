---
title: "Q40: Board Game Engine & LLD Capstone Architecture"
order: 2140
difficulty: Hard
tags: [lld, cpp, capstone, design-patterns, concurrency, state-machine, architecture]
subsection: "LLD - Games and Advanced Domain Models"
---

# Q40: Board Game Engine & LLD Capstone Architecture

The **Q40 Capstone** unifies the core Low-Level Design principles across the entire 40-question roadmap—combining a clean **Turn-Based Game / Move Engine** (board state, legal move validation, undo/replay history, and win/draw detection) with a **40-Problem Pattern & Concurrency Matrix** for rapid interview revision.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a cohesive, extensible turn-based board/game rule engine with move validation, state snapshots/undo, event observers, and a structured architectural synthesis tying together core LLD patterns and concurrency idioms.

### 2. Basic Requirements
1. Model a generic/extensible `GameBoard` (`rows`, `cols`, cell state) and `GameMove` (`from`, `to`, player ID, metadata).
2. Enforce turn order, move legality validation, and terminal state detection (`ONGOING`, `WIN`, `DRAW`).
3. Support `undo()` and `replayMoves()` over an immutable/recorded move history so games can be stepped backward or audited.
4. Notify registered `GameEventListener`s when moves are applied, undone, or when a game ends.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `CellCoord` | Row/column coordinate with bounds checking |
| `GameMove` | Encapsulates a single player move (`playerId`, `fromRow`, `fromCol`, `toRow`, `toCol`, `label`) |
| `MoveRuleValidator` | Strategy/rule interface checking whether a move is legal given current board & turn state |
| `GameEventListener` | Observer receiving move, undo, and game-over notifications |
| `TurnBasedGameEngine` | Owns board state, turn order, move history stack, undo/replay, listeners, and win/draw evaluation |

### 4. Concepts from Your Roadmap
- **Clean Domain Boundaries & State Invariants:** Separating board representation, move rules, history/undo, and observers keeps each class cohesive and easy to test.
- **Design Pattern & Concurrency Synthesis:** Maps every LLD archetype (Creational, Structural, Behavioral, Data-Structure/Cache, Concurrency/Async, and System-Service LLD) to concrete C++ design choices.

### 5. Your First Task (Before Coding)
1. Why separate `MoveRuleValidator` (legality rules) from `TurnBasedGameEngine` (state transitions, history, and notifications)?
2. How does storing a `MoveRecord` stack enable both `undo()` and deterministic `replay()`?
3. Across Q01–Q40, when should you reach for **Strategy** vs. **State** vs. **Decorator** vs. **Composite**?
4. When building concurrent C++ services (`Q13`, `Q19`, `Q24–Q31`, `Q36`, `Q38`), what are the top three concurrency bugs to prevent?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Turn-Based Engine & Observer Architecture

```text
TurnBasedGameEngine
 ├── grid: vector<vector<int>>
 ├── validator: unique_ptr<MoveRuleValidator>
 ├── history: vector<MoveHistoryEntry>  ──► undo() & replay()
 └── listeners: vector<GameEventListener*> ──► onMoveApplied / onGameEnded
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

using namespace std;

enum class GameOutcome {
    ONGOING,
    PLAYER_A_WIN,
    PLAYER_B_WIN,
    DRAW
};

struct CellCoord {
    int r;
    int c;
};

struct GameMove {
    string playerId;
    CellCoord from;
    CellCoord to;
    int tokenValue;
};

class MoveRuleValidator {
public:
    virtual bool isValid(const vector<vector<int>>& grid,
                         const string& activePlayer,
                         const GameMove& move) const = 0;
    virtual ~MoveRuleValidator() = default;
};

// Example validator: allows placing/moving a non-zero token into an empty cell within bounds
class GridPlacementValidator : public MoveRuleValidator {
public:
    bool isValid(const vector<vector<int>>& grid,
                 const string& activePlayer,
                 const GameMove& mv) const override {
        if (activePlayer.empty() || mv.playerId != activePlayer || mv.tokenValue == 0) {
            return false;
        }
        int rows = static_cast<int>(grid.size());
        int cols = rows > 0 ? static_cast<int>(grid[0].size()) : 0;
        if (mv.to.r < 0 || mv.to.r >= rows || mv.to.c < 0 || mv.to.c >= cols) {
            return false;
        }
        return grid[mv.to.r][mv.to.c] == 0;
    }
};

class GameEventListener {
public:
    virtual void onMoveApplied(const GameMove& mv, size_t moveIndex) = 0;
    virtual void onMoveUndone(const GameMove& mv) = 0;
    virtual void onGameFinished(GameOutcome outcome) = 0;
    virtual ~GameEventListener() = default;
};

class AuditGameListener : public GameEventListener {
public:
    void onMoveApplied(const GameMove& mv, size_t moveIndex) override {
        cout << "  [Event] #" << moveIndex << " by " << mv.playerId
             << " -> (" << mv.to.r << "," << mv.to.c << ") val=" << mv.tokenValue << "\n";
    }
    void onMoveUndone(const GameMove& mv) override {
        cout << "  [Event] Undid move by " << mv.playerId
             << " at (" << mv.to.r << "," << mv.to.c << ")\n";
    }
    void onGameFinished(GameOutcome outcome) override {
        cout << "  [Event] Game finished with outcome code: " << static_cast<int>(outcome) << "\n";
    }
};

class TurnBasedGameEngine {
private:
    struct AppliedEntry {
        GameMove mv;
        int prevCellValue;
        string prevTurn;
        GameOutcome prevOutcome;
    };

    vector<vector<int>> grid;
    string playerA;
    string playerB;
    string activeTurn;
    GameOutcome outcome = GameOutcome::ONGOING;
    unique_ptr<MoveRuleValidator> validator;
    vector<AppliedEntry> history;
    vector<GameEventListener*> listeners;

    GameOutcome evaluateOutcome() const {
        bool anyEmpty = false;
        for (const auto& row : grid) {
            for (int v : row) {
                if (v == 0) {
                    anyEmpty = true;
                    break;
                }
            }
        }
        if (!anyEmpty) return GameOutcome::DRAW;
        return GameOutcome::ONGOING;
    }

public:
    TurnBasedGameEngine(int rows, int cols, string pA, string pB,
                        unique_ptr<MoveRuleValidator> val)
        : grid(max(1, rows), vector<int>(max(1, cols), 0)),
          playerA(move(pA)), playerB(move(pB)), activeTurn(playerA),
          validator(move(val)) {}

    void addListener(GameEventListener* l) {
        if (l) listeners.push_back(l);
    }

    bool applyMove(const GameMove& mv) {
        if (outcome != GameOutcome::ONGOING || !validator) return false;
        if (!validator->isValid(grid, activeTurn, mv)) return false;

        int prevVal = grid[mv.to.r][mv.to.c];
        string prevTurn = activeTurn;
        GameOutcome prevOut = outcome;

        grid[mv.to.r][mv.to.c] = mv.tokenValue;
        history.push_back(AppliedEntry{mv, prevVal, prevTurn, prevOut});
        activeTurn = (activeTurn == playerA) ? playerB : playerA;
        outcome = evaluateOutcome();

        for (auto* l : listeners) l->onMoveApplied(mv, history.size());
        if (outcome != GameOutcome::ONGOING) {
            for (auto* l : listeners) l->onGameFinished(outcome);
        }
        return true;
    }

    bool undo() {
        if (history.empty()) return false;
        AppliedEntry last = move(history.back());
        history.pop_back();

        grid[last.mv.to.r][last.mv.to.c] = last.prevCellValue;
        activeTurn = last.prevTurn;
        outcome = last.prevOutcome;

        for (auto* l : listeners) l->onMoveUndone(last.mv);
        return true;
    }

    size_t replayMoves(const vector<GameMove>& movesToReplay) {
        // Reset grid and history for clean deterministic replay
        for (auto& row : grid) fill(row.begin(), row.end(), 0);
        history.clear();
        activeTurn = playerA;
        outcome = GameOutcome::ONGOING;

        size_t applied = 0;
        for (const auto& mv : movesToReplay) {
            if (applyMove(mv)) {
                ++applied;
            } else {
                break;
            }
        }
        return applied;
    }

    GameOutcome getOutcome() const { return outcome; }
};

// ---------- Demo ----------

int main() {
    TurnBasedGameEngine engine(2, 2, "P1", "P2", make_unique<GridPlacementValidator>());
    AuditGameListener audit;
    engine.addListener(&audit);

    vector<GameMove> script = {
        GameMove{"P1", {0, 0}, {0, 0}, 1},
        GameMove{"P2", {0, 0}, {0, 1}, 2},
        GameMove{"P1", {0, 0}, {1, 0}, 1},
        GameMove{"P2", {0, 0}, {1, 1}, 2}
    };

    size_t count = engine.replayMoves(script);
    cout << "Replayed moves: " << count << " | Final outcome: "
         << (engine.getOutcome() == GameOutcome::DRAW ? "DRAW" : "OTHER") << "\n";

    engine.undo();
    cout << "After undo -> outcome: "
         << (engine.getOutcome() == GameOutcome::ONGOING ? "ONGOING" : "OTHER") << "\n";
    return 0;
}
```

**Output:**
```text
  [Event] #1 by P1 -> (0,0) val=1
  [Event] #2 by P2 -> (0,1) val=2
  [Event] #3 by P1 -> (1,0) val=1
  [Event] #4 by P2 -> (1,1) val=2
  [Event] Game finished with outcome code: 3
Replayed moves: 4 | Final outcome: DRAW
  [Event] Undid move by P2 at (1,1)
After undo -> outcome: ONGOING
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Roadmap Mastery Matrix (Q01–Q40)

| Question Range | Core LLD Archetypes | Key C++ / System Design Takeaways |
| :--- | :--- | :--- |
| **Q01–Q05** | Creational & Behavioral Foundations | Factory/Builder/Strategy/State/Observer; clean ownership (`unique_ptr` / `shared_ptr`) |
| **Q06–Q10** | Classic System LLD (Parking, Elevators, Library, Vending, ATM) | State machines, strategy policies, concurrency guards, cash/inventory invariants |
| **Q11–Q15** | Composite, Visitor, Proxy & Cache Data Structures | Tree composition, non-stackable rules, symlink cycle guards, $O(1)$ LRU/LFU, min-stack |
| **Q16–Q20** | Streaming, Time-Series, Transactions & Booking | Dual heaps, `upper_bound` binary search, nested TX delta stack + tombstones, seat TTL locks, interval overlap |
| **Q21–Q25** | Reservations, Splitwise, Delivery, Ride-Hailing & Cart | Table allocation/waitlist, min-cash-flow heaps, order state machine, spatial grid + surge, soft holds + idempotency |
| **Q26–Q30** | Rate Limiting, Bounded Queues, Schedulers, Pools & Pub/Sub | Token bucket/sliding window, `mutex` + `condition_variable` ring buffer, min-heap backoff retries, RAII pool leases, snapshot fan-out |
| **Q31–Q35** | Logging, Notifications, Parking, Elevator & Chess | Formatter/appender pipeline + bounded async backpressure, quiet hours/retries, SCAN/LOOK dispatch, self-check + move undo |
| **Q36–Q40** | URL Shortener, File Sync, Chat, Autocomplete & Capstone | Base62 + TTL, content-addressable chunking + delta sync, per-user receipts, Trie top-$K$, replay/undo & pattern synthesis |

### 2. Complexity Table
Let $R \times C$ be board dimensions and $M$ be replayed moves:
- `applyMove()` / `undo()`: **$O(R \cdot C)$** to evaluate board state (or $O(1)$ incremental check).
- `replayMoves(M)`: **$O(M \cdot R \cdot C)$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Start with Invariants & State Transitions:** In any LLD interview, state invariants (`remainingBudget >= 0`, `minSize <= maxSize <= activeConns`, `start < end`, `no double-booking`) and valid state transitions first.
- **Keep Money in Integer Cents & Locks Narrow:** Use `long long` cents/paise for financial math, acquire locks only around shared state reads/mutations, and avoid holding locks across slow I/O or external callbacks.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you separate game rules from engine orchestration so multiple game variants share the engine?
**Answer:** Inject `unique_ptr<MoveRuleValidator>` (and override/customize win/draw evaluation) so `TurnBasedGameEngine` handles turn switching, `history` undo/replay, and `GameEventListener` fan-out across rulesets.

### Follow-Up 2: How do you support undo and full game replay deterministically?
**Answer:** Record `AppliedEntry` (move, previous cell value, previous turn, previous outcome) on every `applyMove()` so `undo()` pops and restores state, while `replayMoves()` resets initial state and reapplies moves sequentially.

### Follow-Up 3: How do you prevent listener callbacks from causing re-entrant deadlocks?
**Answer:** Copy the listener list or ensure listeners don't mutate engine state recursively while an event is mid-dispatch.

### Follow-Up 4: How do you handle invalid or out-of-turn moves?
**Answer:** `validator->isValid()` checks turn ownership, bounds, and target validity and returns `false`, leaving `grid`, `history`, and `activeTurn` untouched.

### Follow-Up 5: Why store `prevOutcome` inside `AppliedEntry`?
**Answer:** Undoing a move that ended the game (`DRAW` or `WIN`) restores `outcome = GameOutcome::ONGOING` accurately.

### Follow-Up 6: How do you attach multiple observers (e.g., UI renderer, logger, match recorder)?
**Answer:** Call `addListener()` for each `GameEventListener*` implementation; `TurnBasedGameEngine` notifies all registered listeners.

### Follow-Up 7: How do you scale a single-process C++ LLD service to a distributed system?
**Answer:** Replace in-process maps/mutexes with partitioned/sharded storage, distributed locks/leases or idempotency keys, and async message queues/event logs across nodes.

### Follow-Up 8: How should you structure your final interview walkthrough in 25–35 minutes?
**Answer:** Spend ~5 mins on requirements & entities/invariants, ~10 mins on core classes & design patterns, ~10 mins walking through key flows & edge cases/concurrency, and ~5–10 mins handling scale-up, failure modes, and trade-offs.
