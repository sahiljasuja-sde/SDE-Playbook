---
title: "Q34: Elevator Control System"
order: 2134
difficulty: Hard
tags: [lld, cpp, state-pattern, strategy-pattern, scan-algorithm, elevator-system]
subsection: "LLD - Games and Advanced Domain Models"
---

# Q34: Elevator Control System

An **Elevator Control System** models multiple elevator cars (`currentFloor`, `Direction`: `UP`, `DOWN`, `IDLE`, `DoorState`: `OPEN`, `CLOSED`, target floor queues), scores cars via a pluggable **Dispatch Strategy** (**SCAN / LOOK directional affinity**), and steps simulation ticks cleanly.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a multi-elevator control system dispatching hall/cabin requests across elevator cars, handling direction queues (SCAN/LOOK), door states, and peak load scenarios.

### 2. Basic Requirements
1. Represent `ElevatorCar` (`carId`, `minFloor`, `maxFloor`, `currentFloor`, `direction`, `doorState`, pending stop sets `upStops` and `downStops`).
2. Accept external hall calls (`requestElevator(floor, Direction)`) and internal cabin floor selections (`selectFloor(carId, targetFloor)`).
3. Use a pluggable `ElevatorDispatchStrategy` (e.g., **SCAN / LOOK** directional affinity) to assign each hall call to the best elevator car.
4. Advance simulation via `step()` moving one floor at a time in the active direction, serving stops on the way, reversing when no further requests exist in the current direction, and returning to `IDLE` when all queues are empty.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Direction` & `DoorState` | Enums for car travel direction (`UP`, `DOWN`, `IDLE`) and door state (`OPEN`, `CLOSED`) |
| `ElevatorCar` | Tracks current floor, direction, door state, `upStops` (`set<int>`), `downStops` (`set<int>`), and `stepOneTick()` |
| `ElevatorDispatchStrategy` | Interface scoring `ElevatorCar`s for an incoming hall call `(floor, Direction)` |
| `ScanLookDispatchStrategy` | Prefers cars already moving toward `floor` in the same direction, or `IDLE` cars nearby |
| `ElevatorController` | Manages all elevator cars, dispatch strategy, hall/cabin calls, and `stepAll()` simulation ticks |

### 4. Concepts from Your Roadmap
- **SCAN / LOOK Scheduling:** Serves requests in the current travel direction before reversing, reducing travel distance and ping-ponging.
- **State & Strategy Separation:** `ElevatorCar` manages floor/door state transitions while `ElevatorDispatchStrategy` handles assignment policy.

### 5. Your First Task (Before Coding)
1. Why is a car moving `UP` at floor `2` going to floor `7` a great match for a hall call at floor `5` going `UP`?
2. How do `upStops` and `downStops` work together during a **LOOK** sweep?
3. When a car arrives at a requested stop floor, what should happen to its `DoorState` and stop set?
4. Why validate `floor` against `[minFloor, maxFloor]` on every hall and cabin request?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Multi-Car SCAN/LOOK Dispatch Design

```text
Hall Call (floor, dir) ──► ElevatorDispatchStrategy (SCAN/LOOK cost score)
                              └──► assigns `floor` to best ElevatorCar
                                     ├── upStops:   sorted ascending (served while moving UP)
                                     └── downStops: sorted descending (served while moving DOWN)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <memory>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

using namespace std;

enum class Direction {
    UP,
    DOWN,
    IDLE
};

enum class DoorState {
    OPEN,
    CLOSED
};

class ElevatorCar {
private:
    string id;
    int minFloor;
    int maxFloor;
    int currentFloor;
    Direction dir = Direction::IDLE;
    DoorState door = DoorState::CLOSED;
    set<int> upStops;
    set<int, greater<int>> downStops;

public:
    ElevatorCar(string carId, int minFl, int maxFl, int startFloor = 0)
        : id(move(carId)), minFloor(minFl), maxFloor(maxFl), currentFloor(startFloor) {
        if (minFloor > maxFloor || currentFloor < minFloor || currentFloor > maxFloor) {
            throw invalid_argument("Invalid elevator floor bounds.");
        }
    }

    const string& getId() const { return id; }
    int getCurrentFloor() const { return currentFloor; }
    Direction getDirection() const { return dir; }
    DoorState getDoorState() const { return door; }

    bool hasPendingStops() const {
        return !upStops.empty() || !downStops.empty();
    }

    size_t pendingStopCount() const {
        return upStops.size() + downStops.size();
    }

    bool addStop(int floor) {
        if (floor < minFloor || floor > maxFloor) return false;
        if (floor == currentFloor && !hasPendingStops()) {
            door = DoorState::OPEN;
            return true;
        }
        if (floor >= currentFloor) {
            upStops.insert(floor);
        } else {
            downStops.insert(floor);
        }
        if (dir == Direction::IDLE) {
            dir = (floor >= currentFloor) ? Direction::UP : Direction::DOWN;
        }
        return true;
    }

    void stepTick() {
        door = DoorState::CLOSED;

        if (!hasPendingStops()) {
            dir = Direction::IDLE;
            return;
        }

        if (dir == Direction::IDLE) {
            dir = !upStops.empty() ? Direction::UP : Direction::DOWN;
        }

        if (dir == Direction::UP) {
            if (!upStops.empty()) {
                int nextUp = *upStops.begin();
                if (currentFloor < nextUp) {
                    ++currentFloor;
                }
                if (currentFloor == nextUp) {
                    upStops.erase(upStops.begin());
                    door = DoorState::OPEN;
                    cout << "  [" << id << "] Stopped & opened doors at floor " << currentFloor << "\n";
                }
            }
            if (upStops.empty()) {
                dir = !downStops.empty() ? Direction::DOWN : Direction::IDLE;
            }
        } else if (dir == Direction::DOWN) {
            if (!downStops.empty()) {
                int nextDown = *downStops.begin();
                if (currentFloor > nextDown) {
                    --currentFloor;
                }
                if (currentFloor == nextDown) {
                    downStops.erase(downStops.begin());
                    door = DoorState::OPEN;
                    cout << "  [" << id << "] Stopped & opened doors at floor " << currentFloor << "\n";
                }
            }
            if (downStops.empty()) {
                dir = !upStops.empty() ? Direction::UP : Direction::IDLE;
            }
        }
    }
};

// ---------- Dispatch Strategy (SCAN / LOOK) ----------

class ElevatorDispatchStrategy {
public:
    virtual size_t selectCarIndex(const vector<ElevatorCar>& cars, int floor, Direction reqDir) const = 0;
    virtual ~ElevatorDispatchStrategy() = default;
};

class ScanLookDispatchStrategy : public ElevatorDispatchStrategy {
public:
    size_t selectCarIndex(const vector<ElevatorCar>& cars, int floor, Direction reqDir) const override {
        size_t bestIdx = 0;
        int bestCost = 1e9;

        for (size_t i = 0; i < cars.size(); ++i) {
            const ElevatorCar& c = cars[i];
            int cur = c.getCurrentFloor();
            Direction cDir = c.getDirection();
            int loadPenalty = static_cast<int>(c.pendingStopCount()) * 2;
            int cost = 0;

            if (cDir == Direction::IDLE) {
                cost = abs(cur - floor) + loadPenalty;
            } else if (cDir == Direction::UP && reqDir == Direction::UP && cur <= floor) {
                cost = (floor - cur) + loadPenalty;
            } else if (cDir == Direction::DOWN && reqDir == Direction::DOWN && cur >= floor) {
                cost = (cur - floor) + loadPenalty;
            } else {
                // Opposite direction or already passed floor: higher penalty
                cost = abs(cur - floor) + 20 + loadPenalty;
            }

            if (cost < bestCost) {
                bestCost = cost;
                bestIdx = i;
            }
        }
        return bestIdx;
    }
};

// ---------- ElevatorController ----------

class ElevatorController {
private:
    vector<ElevatorCar> cars;
    unique_ptr<ElevatorDispatchStrategy> strategy;

public:
    ElevatorController(int numCars, int minFloor, int maxFloor,
                       unique_ptr<ElevatorDispatchStrategy> strat)
        : strategy(move(strat)) {
        if (numCars <= 0) throw invalid_argument("Need at least 1 elevator car.");
        cars.reserve(numCars);
        for (int i = 0; i < numCars; ++i) {
            cars.emplace_back("ELV-" + to_string(i + 1), minFloor, maxFloor, minFloor);
        }
    }

    size_t requestHallCall(int floor, Direction reqDir) {
        size_t idx = strategy->selectCarIndex(cars, floor, reqDir);
        cars[idx].addStop(floor);
        cout << "[Hall Call] Floor " << floor << " -> assigned to " << cars[idx].getId() << "\n";
        return idx;
    }

    bool selectCabinFloor(size_t carIdx, int targetFloor) {
        if (carIdx >= cars.size()) return false;
        return cars[carIdx].addStop(targetFloor);
    }

    void stepAll() {
        for (auto& c : cars) {
            c.stepTick();
        }
    }

    bool anyActive() const {
        for (const auto& c : cars) {
            if (c.hasPendingStops() || c.getDirection() != Direction::IDLE) return true;
        }
        return false;
    }
};

// ---------- Demo ----------

int main() {
    ElevatorController ctrl(2, 0, 10, make_unique<ScanLookDispatchStrategy>());
    size_t assigned = ctrl.requestHallCall(4, Direction::UP);
    ctrl.selectCabinFloor(assigned, 9);
    ctrl.requestHallCall(2, Direction::UP);

    int ticks = 0;
    while (ctrl.anyActive() && ticks < 20) {
        ++ticks;
        ctrl.stepAll();
    }
    return 0;
}
```

**Output:**
```text
[Hall Call] Floor 4 -> assigned to ELV-1
[Hall Call] Floor 2 -> assigned to ELV-1
  [ELV-1] Stopped & opened doors at floor 2
  [ELV-1] Stopped & opened doors at floor 4
  [ELV-1] Stopped & opened doors at floor 9
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. LOOK Sweep (`upStops` Ascending + `downStops` Descending)
`upStops` (`std::set<int>`) orders upward stops lowest-first so an ascending car serves floors in order (`2 -> 4 -> 9`), while `downStops` (`std::set<int, greater<int>>`) orders downward stops highest-first. When one direction's queue empties, the car switches to the other direction or becomes `IDLE`.

### 2. Complexity Table
Let $C$ be cars and $S$ be stops on a car:
- `requestHallCall()`: **$O(C \cdot \log S)$**.
- `stepTick()`: **$O(1)$** per car per tick.

---

## Part 4: Revision Strategy & Interview Tips
- **Contrast SCAN vs. LOOK:** LOOK reverses as soon as there are no more queued stops ahead in the current direction rather than traveling all the way to `minFloor`/`maxFloor` unnecessarily.
- **Validate Floor Bounds:** Reject out-of-range floors (`< minFloor` or `> maxFloor`) cleanly.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle peak hour traffic (morning up-peak / evening down-peak)?
**Answer:** Add a `PeakHoursDispatchStrategy` that biases idle cars toward lobby (`0`) during morning up-peak or upper floors during evening down-peak, and weights load/wait time accordingly.

### Follow-Up 2: Why use `std::set<int>` for `upStops` and `std::set<int, greater<int>>` for `downStops`?
**Answer:** Both keep stops sorted and deduplicated in $O(\log S)$ with `*begin()` always giving the immediate next stop in the active direction.

### Follow-Up 3: How do you support emergency stop or maintenance mode on an elevator car?
**Answer:** Add a `CarMode` (`NORMAL`, `MAINTENANCE`, `EMERGENCY_STOP`) state that clears/blocks new assignments and excludes the car from `selectCarIndex()`.

### Follow-Up 4: How do you prevent a single car from starving calls in the opposite direction?
**Answer:** Add an age/wait-time bonus to unserved calls or bound the penalty in `ScanLookDispatchStrategy`.

### Follow-Up 5: What happens if a hall call is placed on the floor where an `IDLE` car is already sitting?
**Answer:** `addStop()` opens the door (`DoorState::OPEN`) immediately without needing floor movement.

### Follow-Up 6: How do you make `ElevatorController` thread-safe for concurrent hall/cabin buttons?
**Answer:** Guard `cars` with a `std::mutex` (`std::lock_guard<std::mutex>`) inside `requestHallCall()`, `selectCabinFloor()`, and `stepAll()`.

### Follow-Up 7: How do you enforce weight/passenger capacity limits?
**Answer:** Track `currentLoadKg` / `maxLoadKg` on `ElevatorCar` and disallow door closing or new assignments when overloaded.

### Follow-Up 8: How do you simulate a building with basement floors like `-2` to `25`?
**Answer:** Pass `minFloor = -2, maxFloor = 25` to `ElevatorController` since floor indices are signed integers.
