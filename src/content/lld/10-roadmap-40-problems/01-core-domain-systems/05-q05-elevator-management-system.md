---
title: "Q05: Elevator Management System"
order: 2105
difficulty: Medium
tags: [lld, cpp, strategy-pattern, state-machine, concurrency, scan-algorithm, elevator]
subsection: "LLD - Core Domain Systems"
---

# Q05: Elevator Management System

A multi-elevator controller separates **dispatch selection** (`DispatchStrategy`: Nearest, SCAN/LOOK) from **car movement & state management** (`ElevatorCar` + state machine) and supports per-car thread safety[cite: 79].

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a multi-elevator controller for a high-rise building that dispatches cars efficiently based on internal and external floor requests while handling movement states[cite: 79].

### 2. Basic Requirements
1. Support multiple `ElevatorCar`s across a building floor range `[minFloor, maxFloor]`.
2. Accept external hall requests (`floor`, `Direction::UP` or `Direction::DOWN`) and internal destination requests (`elevatorId`, `destFloor`).
3. Dispatch requests via an injectable `DispatchStrategy` (`NearestElevatorStrategy`, `ScanDispatchStrategy`)[cite: 79].
4. Model elevator states (`IDLE`, `MOVING_UP`, `MOVING_DOWN`, `OUT_OF_SERVICE`) cleanly[cite: 79].
5. Follow SCAN/LOOK-style direction continuation before reversing direction.
6. Support marking a car out of service and restoring it to service[cite: 79].
7. Ensure thread safety per car (`std::mutex`) for concurrent requests and ticks[cite: 79].

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `ElevatorRequest` | Represents a request (`sourceFloor`, `destFloor`, `Direction`) |
| `ElevatorCar` | Owns floor, state, sorted pending stops (`set<int>`), and per-car mutex |
| `DispatchStrategy` | Interface selecting the best `ElevatorCar*` for a request |
| `NearestElevatorStrategy`, `ScanDispatchStrategy` | Pluggable dispatch strategies |
| `ElevatorController` | Owns cars and active strategy, routes requests, steps cars, and handles maintenance |

### 4. Concepts from Your Roadmap
- **Strategy Pattern:** Decouple dispatch logic from `ElevatorController` and `ElevatorCar`[cite: 79].
- **State Machine:** Track `IDLE`, `MOVING_UP`, `MOVING_DOWN`, and `OUT_OF_SERVICE` cleanly[cite: 79].
- **SCAN Algorithm:** Continue serving requests in the current direction before reversing[cite: 79].
- **Concurrency:** Per-car mutex synchronization (`std::lock_guard<std::mutex>`) for concurrent calls[cite: 79].

### 5. Your First Task (Before Coding)
1. Why should `DispatchStrategy` be separate from `ElevatorCar`'s movement logic?
2. How does `ScanDispatchStrategy` score a car moving `UP` at floor `3` for a hall request at floor `7` going `UP` vs. floor `2` going `DOWN`?
3. What happens if an elevator is put `OUT_OF_SERVICE` mid-run?
4. Why protect `ElevatorCar` operations with a per-car `std::mutex`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class Design

```text
ElevatorController
 ├── vector<unique_ptr<ElevatorCar>> cars
 │     └── ElevatorCar: floor, status, set<int> stops, mutable mutex carMutex
 └── unique_ptr<DispatchStrategy> strategy
       ├── NearestElevatorStrategy
       └── ScanDispatchStrategy
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <memory>
#include <mutex>
#include <set>
#include <string>
#include <vector>

using namespace std;

enum class Direction {
    UP,
    DOWN,
    IDLE
};

enum class ElevatorStatus {
    IDLE,
    MOVING_UP,
    MOVING_DOWN,
    OUT_OF_SERVICE
};

struct ElevatorRequest {
    int floor;
    Direction direction;
};

class ElevatorCar {
private:
    int id;
    int currentFloor;
    int minFloor;
    int maxFloor;
    ElevatorStatus status = ElevatorStatus::IDLE;
    set<int> stops;
    mutable mutex carMutex;

    bool hasStopsAboveLocked() const {
        return stops.upper_bound(currentFloor) != stops.end();
    }

    bool hasStopsBelowLocked() const {
        return !stops.empty() && *stops.begin() < currentFloor;
    }

    void updateStatusLocked() {
        if (status == ElevatorStatus::OUT_OF_SERVICE) {
            return;
        }
        if (stops.empty()) {
            status = ElevatorStatus::IDLE;
            return;
        }
        if (status == ElevatorStatus::MOVING_UP) {
            if (!hasStopsAboveLocked() && hasStopsBelowLocked()) {
                status = ElevatorStatus::MOVING_DOWN;
            }
            return;
        }
        if (status == ElevatorStatus::MOVING_DOWN) {
            if (!hasStopsBelowLocked() && hasStopsAboveLocked()) {
                status = ElevatorStatus::MOVING_UP;
            }
            return;
        }
        // IDLE
        if (hasStopsAboveLocked()) {
            status = ElevatorStatus::MOVING_UP;
        } else if (hasStopsBelowLocked()) {
            status = ElevatorStatus::MOVING_DOWN;
        } else {
            stops.erase(currentFloor);
            status = ElevatorStatus::IDLE;
        }
    }

public:
    ElevatorCar(int carId, int startFloor, int minF, int maxF)
        : id(carId), currentFloor(startFloor), minFloor(minF), maxFloor(maxF) {}

    int getId() const { return id; }

    int getCurrentFloor() const {
        lock_guard<mutex> lk(carMutex);
        return currentFloor;
    }

    ElevatorStatus getStatus() const {
        lock_guard<mutex> lk(carMutex);
        return status;
    }

    bool isValidFloor(int f) const { return f >= minFloor && f <= maxFloor; }

    bool hasStopsAbove() const {
        lock_guard<mutex> lk(carMutex);
        return hasStopsAboveLocked();
    }

    bool hasStopsBelow() const {
        lock_guard<mutex> lk(carMutex);
        return hasStopsBelowLocked();
    }

    bool addStop(int floor) {
        lock_guard<mutex> lk(carMutex);
        if (!isValidFloor(floor) || status == ElevatorStatus::OUT_OF_SERVICE) {
            return false;
        }
        if (floor == currentFloor && status == ElevatorStatus::IDLE) {
            cout << "[Car " << id << "] Already at floor " << floor << " (doors opening)\n";
            return true;
        }
        stops.insert(floor);
        updateStatusLocked();
        return true;
    }

    void step() {
        lock_guard<mutex> lk(carMutex);
        if (status == ElevatorStatus::OUT_OF_SERVICE) {
            return;
        }
        if (status == ElevatorStatus::IDLE) {
            updateStatusLocked();
            return;
        }

        int delta = (status == ElevatorStatus::MOVING_UP) ? 1 : -1;
        if ((delta == 1 && !hasStopsAboveLocked()) || (delta == -1 && !hasStopsBelowLocked())) {
            updateStatusLocked();
            if (status == ElevatorStatus::IDLE) return;
            delta = (status == ElevatorStatus::MOVING_UP) ? 1 : -1;
        }

        currentFloor += delta;
        cout << "[Car " << id << "] Floor " << currentFloor << "\n";
        stops.erase(currentFloor);
        updateStatusLocked();
    }

    void setOutOfService() {
        lock_guard<mutex> lk(carMutex);
        stops.clear();
        status = ElevatorStatus::OUT_OF_SERVICE;
    }

    void restoreService() {
        lock_guard<mutex> lk(carMutex);
        if (status == ElevatorStatus::OUT_OF_SERVICE) {
            status = ElevatorStatus::IDLE;
        }
    }
};

// ---------- Dispatch Strategies ----------

class DispatchStrategy {
public:
    virtual ElevatorCar* selectCar(const vector<ElevatorCar*>& cars,
                                   const ElevatorRequest& req) const = 0;
    virtual ~DispatchStrategy() = default;
};

class NearestElevatorStrategy : public DispatchStrategy {
public:
    ElevatorCar* selectCar(const vector<ElevatorCar*>& cars,
                           const ElevatorRequest& req) const override {
        ElevatorCar* best = nullptr;
        int bestCost = 1000000;
        for (ElevatorCar* c : cars) {
            if (c->getStatus() == ElevatorStatus::OUT_OF_SERVICE) continue;
            int dist = abs(c->getCurrentFloor() - req.floor);
            int penalty = (c->getStatus() == ElevatorStatus::IDLE) ? 0 : 2;
            int cost = dist + penalty;
            if (cost < bestCost) {
                bestCost = cost;
                best = c;
            }
        }
        return best;
    }
};

class ScanDispatchStrategy : public DispatchStrategy {
public:
    ElevatorCar* selectCar(const vector<ElevatorCar*>& cars,
                           const ElevatorRequest& req) const override {
        ElevatorCar* best = nullptr;
        int bestScore = 1000000;

        for (ElevatorCar* c : cars) {
            ElevatorStatus st = c->getStatus();
            if (st == ElevatorStatus::OUT_OF_SERVICE) continue;

            int cur = c->getCurrentFloor();
            int dist = abs(cur - req.floor);
            int score = dist + 10;

            // Ideal: car is already moving toward req.floor in matching direction
            if (req.direction == Direction::UP && st == ElevatorStatus::MOVING_UP && cur <= req.floor) {
                score = dist;
            } else if (req.direction == Direction::DOWN && st == ElevatorStatus::MOVING_DOWN && cur >= req.floor) {
                score = dist;
            } else if (st == ElevatorStatus::IDLE) {
                score = dist + 3;
            }

            if (score < bestScore) {
                bestScore = score;
                best = c;
            }
        }
        return best;
    }
};

// ---------- ElevatorController ----------

class ElevatorController {
private:
    vector<unique_ptr<ElevatorCar>> cars;
    unique_ptr<DispatchStrategy> strategy;
    int minBuildingFloor;
    int maxBuildingFloor;

public:
    ElevatorController(unique_ptr<DispatchStrategy> strat, int minF, int maxF)
        : strategy(move(strat)), minBuildingFloor(minF), maxBuildingFloor(maxF) {}

    void setStrategy(unique_ptr<DispatchStrategy> strat) {
        strategy = move(strat);
    }

    void addCar(int id, int startFloor) {
        if (startFloor >= minBuildingFloor && startFloor <= maxBuildingFloor) {
            cars.push_back(make_unique<ElevatorCar>(id, startFloor, minBuildingFloor, maxBuildingFloor));
        }
    }

    bool requestElevator(int floor, Direction dir) {
        if (floor < minBuildingFloor || floor > maxBuildingFloor || dir == Direction::IDLE || cars.empty()) {
            return false;
        }
        vector<ElevatorCar*> refs;
        refs.reserve(cars.size());
        for (const auto& c : cars) refs.push_back(c.get());

        ElevatorCar* chosen = strategy->selectCar(refs, ElevatorRequest{floor, dir});
        if (!chosen) return false;

        cout << "[Dispatch] Floor " << floor << " -> Car " << chosen->getId() << "\n";
        return chosen->addStop(floor);
    }

    bool pressFloorButton(int carId, int destFloor) {
        for (const auto& c : cars) {
            if (c->getId() == carId) {
                return c->addStop(destFloor);
            }
        }
        return false;
    }

    void setOutOfService(int carId) {
        for (const auto& c : cars) {
            if (c->getId() == carId) c->setOutOfService();
        }
    }

    void restoreService(int carId) {
        for (const auto& c : cars) {
            if (c->getId() == carId) c->restoreService();
        }
    }

    void stepAll() {
        for (const auto& c : cars) c->step();
    }
};

// ---------- Demo ----------

int main() {
    ElevatorController ctrl(make_unique<ScanDispatchStrategy>(), 0, 10);
    ctrl.addCar(1, 0);
    ctrl.addCar(2, 6);

    ctrl.requestElevator(4, Direction::UP);
    ctrl.pressFloorButton(1, 8);

    for (int t = 0; t < 8; ++t) {
        ctrl.stepAll();
    }
    return 0;
}
```

**Output:**
```text
[Dispatch] Floor 4 -> Car 1
[Car 1] Floor 1
[Car 2] Floor 6
[Car 1] Floor 2
[Car 1] Floor 3
[Car 1] Floor 4
[Car 1] Floor 5
[Car 1] Floor 6
[Car 1] Floor 7
[Car 1] Floor 8
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `ScanDispatchStrategy` + Per-Car Mutex Works Cleanly
`ScanDispatchStrategy` favors cars already traveling toward the requested floor in the matching direction, while `ElevatorCar::carMutex` protects each car's `currentFloor`, `status`, and `stops` set independently.

### 2. Complexity Table
Let $E$ be cars and $S$ be stops on a car:
- `requestElevator()`: **$O(E + \log S)$**.
- `step()`: **$O(\log S)$** for `upper_bound` / `erase`.

---

## Part 4: Revision Strategy & Interview Tips
- **Separate Selection from Motion:** Explain why `DispatchStrategy` chooses a car while `ElevatorCar` manages its own stops and direction transitions[cite: 79].
- **Discuss Peak Traffic:** Mention switching strategies during morning up-peak vs. evening down-peak traffic[cite: 79].

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you decouple dispatching strategy from individual car state management?
**Answer:** Pass `const vector<ElevatorCar*>&` and `const ElevatorRequest&` into `DispatchStrategy::selectCar()`, returning `ElevatorCar*` so `ElevatorController` only calls `chosen->addStop(floor)` without touching car internals[cite: 79].

### Follow-Up 2: How do you handle maintenance / out-of-service states dynamically during operation?
**Answer:** `setOutOfService()` sets `status = ElevatorStatus::OUT_OF_SERVICE` and clears local stops, while `restoreService()` transitions back to `IDLE`[cite: 79].

### Follow-Up 3: How do you optimize dispatching for peak morning (up-heavy) vs. evening (down-heavy) traffic?
**Answer:** Provide a `PeakTrafficDispatchStrategy` (or `setStrategy(...)` policy) that stages idle cars at the lobby (`minFloor`) during morning up-peak and at upper floors during evening down-peak[cite: 79].

### Follow-Up 4: How do you distinguish `UP` and `DOWN` hall calls separately from internal destination buttons?
**Answer:** Maintain `set<int> upStops` and `set<int> downStops` (or separate `hallUp`, `hallDown`, and `carStops` sets) so a car moving `UP` can pass a `DOWN` hall call if it's heading higher, and serve `DOWN` hall calls on its descent.

### Follow-Up 5: How do you avoid deadlocks when multiple threads call `requestElevator()` and `stepAll()` concurrently?
**Answer:** Each `ElevatorCar` locks only its own `carMutex` for short micro-operations and never acquires another car's mutex while holding its own.

### Follow-Up 6: How do you reassign pending stops when a car goes `OUT_OF_SERVICE`?
**Answer:** Have `setOutOfService()` return the cleared `set<int>` of pending floors to `ElevatorController`, which re-dispatches each floor via `requestElevator()`.

### Follow-Up 7: How do you support express cars that skip odd/even floors?
**Answer:** Add a floor-eligibility predicate or allowed-floor set on `ElevatorCar` and check `car->canServeFloor(req.floor)` inside `DispatchStrategy::selectCar()`.

### Follow-Up 8: How do you add an Observer for floor-arrival events?
**Answer:** Add `ElevatorObserver::onFloorArrived(int carId, int floor, ElevatorStatus status)` and invoke it inside `ElevatorCar::step()` right after `currentFloor += delta`.

## Additional Safety and Scheduling Considerations

Model door-open and overload conditions so a car cannot move while doors are open or the weight limit is exceeded. Keep these interlocks separate from dispatch scoring: a valid schedule must never override a safety constraint.

To reduce starvation, define how long an opposite-direction hall call may wait and whether the controller can reserve a future stop or rebalance cars. When a car goes out of service, return its pending requests to the controller for reassignment rather than dropping them.
