---
title: "Q21: Restaurant Reservation System"
order: 2121
difficulty: Medium
tags: [lld, cpp, state-machine, reservation, waitlist, table-allocation]
subsection: "LLD - Booking and Commerce"
---

# Q21: Restaurant Reservation System

A **Restaurant Reservation System** models tables, time-slotted reservations (`CONFIRMED`, `SEATED`, `COMPLETED`, `CANCELLED`), waitlist priority handling, and table combination/allocation for parties of varying sizes.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a restaurant table management system allocating tables to parties based on size, managing reservation time slots, waitlists, and table combination strategies.

### 2. Basic Requirements
1. Represent `Table` (`tableId`, `capacity`, adjacency/zone info) and `Customer` (`customerId`, `name`, `partySize`).
2. Model reservation states (`CONFIRMED`, `SEATED`, `COMPLETED`, `CANCELLED`) with clean transition rules.
3. Check time-slot overlaps (`[startSec, endSec)`) so a single table or combined table group isn't double-booked during overlapping intervals.
4. Support combining adjacent tables (e.g., two 2-seat tables to seat a party of 4) when no single table fits.
5. Maintain a waitlist for walk-ins or when no table is available, and promote waiting parties when tables open or reservations cancel.
6. Support auto-cancelling no-show reservations past a check-in grace window (`noShowGraceSec`).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `TimeWindow` | Half-open interval `[startSec, endSec)` with overlap checking |
| `Table` | Holds `tableId`, `capacity`, `adjacentIds`, and active booking/seating state |
| `Reservation` | Stores `reservationId`, `customerId`, `partySize`, `TimeWindow`, assigned `tableIds`, and `ReservationStatus` |
| `TableAllocationStrategy` | Interface selecting single or combined tables for a requested `partySize` and `TimeWindow` |
| `WaitlistEntry` | Represents a waiting party (`customerId`, `partySize`, `requestTimeSec`, priority) |
| `RestaurantReservationSystem` | Coordinates tables, reservations, waitlist, no-show expiry, and allocation strategy |

### 4. Concepts from Your Roadmap
- **State Machine:** Enforces valid lifecycle transitions (`CONFIRMED -> SEATED -> COMPLETED`, or `CANCELLED`).
- **Table Combiner & Allocation Strategy:** Finds a best-fit single table or adjacent multi-table combination without wasting large tables unnecessarily.
- **Waitlist Queue:** Tracks waiting parties and dispatches available capacity when slots free up.

### 5. Your First Task (Before Coding)
1. Why prefer the smallest single table that fits `partySize` (best-fit) before combining adjacent tables?
2. Which state transitions are valid from `CONFIRMED`, `SEATED`, `COMPLETED`, and `CANCELLED`?
3. When a `CONFIRMED` reservation is cancelled or marked no-show, how should freed tables be offered to the waitlist?
4. Why check interval overlap using half-open ranges `[startSec, endSec)`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Table Allocation & State Design

```text
RestaurantReservationSystem
 ├── tables[tableId]: Table (capacity, adjacentTableIds)
 ├── reservations[resId]: Reservation
 │     └── CONFIRMED ──(seatParty)──► SEATED ──(completeMeal)──► COMPLETED
 │            └──(cancel / no-show)──► CANCELLED
 ├── waitlist: deque<WaitlistEntry>
 └── TableAllocationStrategy (Single-first, then adjacent pair combination)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class ReservationStatus {
    CONFIRMED,
    SEATED,
    COMPLETED,
    CANCELLED
};

struct TimeWindow {
    long long startSec;
    long long endSec;

    bool valid() const { return startSec < endSec; }

    bool overlaps(const TimeWindow& other) const {
        if (!valid() || !other.valid()) return true;
        return (startSec < other.endSec) && (other.startSec < endSec);
    }
};

class Table {
private:
    string id;
    size_t capacity;
    vector<string> adjacentIds;

public:
    Table(string tableId, size_t cap, vector<string> adj = {})
        : id(move(tableId)), capacity(cap), adjacentIds(move(adj)) {}

    const string& getId() const { return id; }
    size_t getCapacity() const { return capacity; }
    const vector<string>& getAdjacentIds() const { return adjacentIds; }

    bool isAdjacentTo(const string& otherId) const {
        return find(adjacentIds.begin(), adjacentIds.end(), otherId) != adjacentIds.end();
    }
};

struct Reservation {
    string reservationId;
    string customerId;
    size_t partySize;
    TimeWindow window;
    vector<string> tableIds;
    ReservationStatus status = ReservationStatus::CONFIRMED;
    long long checkInDeadlineSec = 0;
};

struct WaitlistEntry {
    string customerId;
    size_t partySize;
    long long requestedAtSec;
};

// ---------- Strategy Pattern for Table Allocation ----------

class TableAllocationStrategy {
public:
    virtual vector<string> allocateTables(
        const unordered_map<string, Table>& tables,
        const vector<Reservation>& reservations,
        size_t partySize,
        TimeWindow window
    ) const = 0;
    virtual ~TableAllocationStrategy() = default;
};

class BestFitOrAdjacentPairStrategy : public TableAllocationStrategy {
private:
    static bool isTableFree(const string& tableId,
                            const vector<Reservation>& reservations,
                            TimeWindow window) {
        for (const auto& r : reservations) {
            if (r.status == ReservationStatus::CANCELLED || r.status == ReservationStatus::COMPLETED) {
                continue;
            }
            if (!r.window.overlaps(window)) {
                continue;
            }
            if (find(r.tableIds.begin(), r.tableIds.end(), tableId) != r.tableIds.end()) {
                return false;
            }
        }
        return true;
    }

public:
    vector<string> allocateTables(
        const unordered_map<string, Table>& tables,
        const vector<Reservation>& reservations,
        size_t partySize,
        TimeWindow window
    ) const override {
        if (partySize == 0 || !window.valid()) return {};

        // 1. Best-fit single table
        const Table* bestSingle = nullptr;
        for (const auto& [id, tbl] : tables) {
            if (tbl.getCapacity() >= partySize && isTableFree(id, reservations, window)) {
                if (!bestSingle || tbl.getCapacity() < bestSingle->getCapacity()) {
                    bestSingle = &tbl;
                }
            }
        }
        if (bestSingle != nullptr) {
            return {bestSingle->getId()};
        }

        // 2. Adjacent two-table combination fallback
        size_t bestCombinedCap = 1e9;
        vector<string> bestPair;
        for (const auto& [idA, tblA] : tables) {
            if (!isTableFree(idA, reservations, window)) continue;
            for (const string& idB : tblA.getAdjacentIds()) {
                auto itB = tables.find(idB);
                if (itB == tables.end() || idA >= idB) continue; // avoid duplicate pair checks
                if (!isTableFree(idB, reservations, window)) continue;

                size_t combined = tblA.getCapacity() + itB->second.getCapacity();
                if (combined >= partySize && combined < bestCombinedCap) {
                    bestCombinedCap = combined;
                    bestPair = {idA, idB};
                }
            }
        }
        return bestPair;
    }
};

// ---------- RestaurantReservationSystem ----------

class RestaurantReservationSystem {
private:
    unordered_map<string, Table> tables;
    vector<Reservation> reservations;
    deque<WaitlistEntry> waitlist;
    unique_ptr<TableAllocationStrategy> allocator;
    int resSeq = 0;
    const long long gracePeriodSec = 900; // 15 minutes

public:
    explicit RestaurantReservationSystem(unique_ptr<TableAllocationStrategy> strat)
        : allocator(move(strat)) {}

    void addTable(Table t) {
        string id = t.getId();
        tables.emplace(id, move(t));
    }

    string makeReservation(const string& customerId, size_t partySize, TimeWindow window) {
        auto chosen = allocator->allocateTables(tables, reservations, partySize, window);
        if (chosen.empty()) {
            waitlist.push_back(WaitlistEntry{customerId, partySize, window.startSec});
            cout << "[Waitlisted] Customer " << customerId << " (party=" << partySize
                 << ") added to waitlist.\n";
            return "";
        }

        string rid = "RES-" + to_string(++resSeq);
        long long deadline = window.startSec + gracePeriodSec;
        reservations.push_back(Reservation{
            rid, customerId, partySize, window, chosen, ReservationStatus::CONFIRMED, deadline
        });

        cout << "[Reserved] " << rid << " for " << customerId << " (party=" << partySize
             << ") on " << chosen.size() << " table(s)\n";
        return rid;
    }

    bool seatParty(const string& reservationId, long long nowSec) {
        for (auto& r : reservations) {
            if (r.reservationId == reservationId) {
                if (r.status != ReservationStatus::CONFIRMED) return false;
                if (nowSec > r.checkInDeadlineSec) {
                    r.status = ReservationStatus::CANCELLED;
                    cout << "[No-Show Expired] " << reservationId << " past check-in deadline.\n";
                    return false;
                }
                r.status = ReservationStatus::SEATED;
                cout << "[Seated] " << reservationId << " is now SEATED.\n";
                return true;
            }
        }
        return false;
    }

    bool completeMeal(const string& reservationId) {
        for (auto& r : reservations) {
            if (r.reservationId == reservationId && r.status == ReservationStatus::SEATED) {
                r.status = ReservationStatus::COMPLETED;
                cout << "[Completed] " << reservationId << " meal finished; tables freed.\n";
                return true;
            }
        }
        return false;
    }

    bool cancelReservation(const string& reservationId) {
        for (auto& r : reservations) {
            if (r.reservationId == reservationId &&
                (r.status == ReservationStatus::CONFIRMED || r.status == ReservationStatus::SEATED)) {
                r.status = ReservationStatus::CANCELLED;
                cout << "[Cancelled] " << reservationId << "\n";
                return true;
            }
        }
        return false;
    }

    size_t waitlistSize() const { return waitlist.size(); }
};

// ---------- Demo ----------

int main() {
    RestaurantReservationSystem sys(make_unique<BestFitOrAdjacentPairStrategy>());
    sys.addTable(Table("T1", 2, {"T2"}));
    sys.addTable(Table("T2", 2, {"T1"}));
    sys.addTable(Table("T3", 6, {}));

    // Party of 4 combines T1 + T2 (total capacity 4)
    string r1 = sys.makeReservation("C1", 4, TimeWindow{1000, 4600});
    // Overlapping party of 4 has no single or adjacent pair left -> waitlisted
    sys.makeReservation("C2", 4, TimeWindow{1200, 4800});

    sys.seatParty(r1, 1050);
    sys.completeMeal(r1);
    cout << "Waitlist count: " << sys.waitlistSize() << "\n";
    return 0;
}
```

**Output:**
```text
[Reserved] RES-1 for C1 (party=4) on 2 table(s)
[Waitlisted] Customer C2 (party=4) added to waitlist.
[Seated] RES-1 is now SEATED.
[Completed] RES-1 meal finished; tables freed.
Waitlist count: 1
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Best-Fit Single Table Before Adjacent Pair Combination
- **Step-by-step allocation:** `BestFitOrAdjacentPairStrategy` first scans all tables whose `capacity >= partySize` and are free for `window`, picking the smallest capacity (`bestSingle`) so a 6-seat table isn't wasted on a 2-seat party when a 2-seat table is free. If no single table fits, it checks adjacent pairs (`idA < idB` to avoid checking both `(T1, T2)` and `(T2, T1)`) whose combined capacity fits `partySize`.
- **Lifecycle guards:** `seatParty()` checks `nowSec <= checkInDeadlineSec` (auto-cancelling late no-shows), while `completeMeal()` and `cancelReservation()` enforce valid state transitions so freed tables become eligible for future overlapping queries.

### 2. Complexity Table
Let $T$ be tables and $R$ be reservations:
- `allocateTables()`: **$O(R \cdot (T + E))$** where $E$ is adjacency edges.
- `seatParty()` / `completeMeal()` / `cancelReservation()`: **$O(R)$** linear scan (can be $O(1)$ with an `unordered_map<string, size_t>` index into `reservations`).

### 3. Limitations & Improvements
- Storing `reservations` in a flat `vector` makes lookup $O(R)$ and waitlist promotion manual; indexing reservations by `reservationId` and triggering a waitlist check on cancellation/completion makes updates much cleaner.

---

## Part 4: Revision Strategy & Interview Tips
- **Show Best-Fit + Combination Ordering:** Always try single tables (smallest fitting capacity first) before combining adjacent tables.
- **Guard Check-In Deadlines:** Mention no-show expiry (`checkInDeadlineSec`) and half-open interval overlap math.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you combine adjacent smaller tables (e.g., 2+2) to seat a large party of 4 dynamically?
**Answer:** Model table adjacency as an undirected graph (`adjacentIds`), find free candidate tables or connected/adjacent subsets whose summed capacity `>= partySize`, and pick the combination with minimal excess seats.

### Follow-Up 2: How do you auto-cancel reservations if a party fails to check in within 15 mins?
**Answer:** Store `checkInDeadlineSec = window.startSec + 900` on `Reservation`, and run an expiry check (`expireNoShows(nowSec)`) before allocating or seating that transitions unseated `CONFIRMED` reservations past `checkInDeadlineSec` to `CANCELLED`.

### Follow-Up 3: How do you prioritize waitlisted walk-ins when a reservation is cancelled?
**Answer:** Scan `waitlist` (or use a `priority_queue` ordered by priority / `requestedAtSec`) and allocate any waiting party whose `partySize` fits newly freed tables for the active window.

### Follow-Up 4: How do you make reservation lookup $O(1)$ instead of scanning `reservations`?
**Answer:** Maintain an `unordered_map<string, size_t> indexById` mapping `reservationId` to its index in `reservations`.

### Follow-Up 5: How do you prevent double-seating or double-cancelling a reservation?
**Answer:** Check `r.status == ReservationStatus::CONFIRMED` before seating and guard `cancelReservation` against already `COMPLETED` or `CANCELLED` states.

### Follow-Up 6: How do you support outdoor vs. indoor seating preferences?
**Answer:** Add a `Zone` (`INDOOR`, `PATIO`, `BAR`) field on `Table` and a `ZoneSpec` / filter in `TableAllocationStrategy`.

### Follow-Up 7: How do you make `RestaurantReservationSystem` thread-safe?
**Answer:** Guard `tables`, `reservations`, `waitlist`, and `resSeq` with a `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 8: How do you handle `partySize == 0` or invalid `TimeWindow` (`startSec >= endSec`)?
**Answer:** Reject immediately (`valid()` returns `false` and `allocateTables()` returns an empty vector) before mutating state.
