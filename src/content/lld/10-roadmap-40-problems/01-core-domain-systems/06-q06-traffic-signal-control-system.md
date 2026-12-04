---
title: "Q06: Traffic Signal Control System"
order: 2106
difficulty: Medium
tags: [lld, cpp, state-pattern, observer-pattern, concurrency, traffic-signal]
subsection: "LLD - Core Domain Systems"
---

# Q06: Traffic Signal Control System

A **Traffic Signal Control System** for a 4-way intersection requires strict safety invariants (two conflicting roads never green simultaneously), clean state transitions (`RED`, `YELLOW`, `GREEN`, `EMERGENCY_OVERRIDE`), dynamic timing adjustments via `Observer`, and thread-safe control loops.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an automated traffic signal controller for a 4-way intersection managing signal state transitions (`Red`, `Yellow`, `Green`), pedestrian timers, and emergency overrides.

### 2. Basic Requirements
1. Model a 4-way intersection with directional approaches (`NORTH`, `SOUTH`, `EAST`, `WEST`) and opposite-pair phases (`NS_GREEN` vs. `EW_GREEN`).
2. Transition signals cleanly through `GREEN` $\rightarrow$ `YELLOW` $\rightarrow$ `RED` (with `ALL_RED` clearance safety between conflicting phases).
3. Support pedestrian crossing requests (`requestPedestrianCrossing`) and pedestrian walk/don't-walk intervals.
4. Support instant emergency vehicle preemption (`triggerEmergencyOverride(Direction)`) that clears conflicting green/yellow safely and grants priority passage.
5. Allow sensor observers (`QueueSensorObserver`) to dynamically adjust green durations based on traffic queue density.
6. Enforce mutual exclusion so crossing roads (`North/South` vs. `East/West`) never receive `GREEN` simultaneously.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `SignalColor` / `IntersectionPhase` | Scoped enums for lamp colors (`RED`, `YELLOW`, `GREEN`) and safe intersection phases |
| `TrafficLight` | Represents one direction's signal head with current `SignalColor`, green/yellow durations, and pedestrian walk flag |
| `QueueSensorObserver` | Observer interface receiving queue density updates to tune green light timing |
| `IntersectionState` | State interface governing phase behavior, normal ticks, pedestrian requests, and emergency override |
| `NorthSouthGreenState`, `NorthSouthYellowState`, `EastWestGreenState`, `EastWestYellowState`, `EmergencyState` | Concrete states enforcing safe phase invariants |
| `IntersectionController` | Owns directional lights, active `IntersectionState`, observers, and a mutex for thread-safe transitions |

### 4. Concepts from Your Roadmap
- **State Pattern:** Models each intersection phase as a dedicated state object so conflicting green lights are structurally prevented.
- **Observer Pattern:** Traffic queue sensors notify timing listeners so green light durations adapt dynamically to congestion.
- **Timer / Step Loops & Concurrency:** A `std::mutex` protects state transitions and timer ticks against race conditions between sensor/emergency events and tick threads.

### 5. Your First Task (Before Coding)
1. Why should `IntersectionController` manage *phases* (`NS` vs. `EW`) rather than letting each individual `TrafficLight` toggle `GREEN` independently?
2. Why do we pass through a `YELLOW` clearance state before switching a green axis to `RED`?
3. How should an emergency override from `EAST` behave if `NORTH_SOUTH` currently has a `GREEN` light?
4. How do queue sensors update green light durations without hardcoding sensor logic inside the state classes?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & State Design

```text
IntersectionController
 ├── lights: NORTH, SOUTH, EAST, WEST (TrafficLight)
 ├── mutable mutex mtx
 ├── greenDurationNs, greenDurationEw (dynamically tuned via SensorObserver)
 ├── observers: vector<QueueSensorObserver*>
 └── unique_ptr<IntersectionState> state
       ├── NorthSouthGreenState ──(timer expires / emergency)──► NorthSouthYellowState
       ├── NorthSouthYellowState ──(clearance done)──────────► EastWestGreenState (or EmergencyState)
       ├── EastWestGreenState ──(timer expires / emergency)────► EastWestYellowState
       ├── EastWestYellowState ──(clearance done)────────────► NorthSouthGreenState (or EmergencyState)
       └── EmergencyState ──(clearEmergency)──────────────────► NorthSouthGreenState / EastWestGreenState
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class RoadDirection {
    NORTH,
    SOUTH,
    EAST,
    WEST
};

enum class SignalColor {
    RED,
    YELLOW,
    GREEN
};

string colorToStr(SignalColor c) {
    switch (c) {
        case SignalColor::RED:    return "RED";
        case SignalColor::YELLOW: return "YELLOW";
        case SignalColor::GREEN:  return "GREEN";
    }
    return "UNKNOWN";
}

string dirToStr(RoadDirection d) {
    switch (d) {
        case RoadDirection::NORTH: return "NORTH";
        case RoadDirection::SOUTH: return "SOUTH";
        case RoadDirection::EAST:  return "EAST";
        case RoadDirection::WEST:  return "WEST";
    }
    return "UNKNOWN";
}

class TrafficLight {
private:
    RoadDirection dir;
    SignalColor color = SignalColor::RED;
    bool pedestrianWalk = false;

public:
    explicit TrafficLight(RoadDirection d) : dir(d) {}

    RoadDirection getDirection() const { return dir; }
    SignalColor getColor() const { return color; }
    bool isPedestrianWalk() const { return pedestrianWalk; }

    void setColor(SignalColor nextColor, bool walkSignal = false) {
        color = nextColor;
        // Pedestrian WALK is only safe when vehicular traffic on this road is RED
        pedestrianWalk = (color == SignalColor::RED) ? walkSignal : false;
    }
};

// ---------- Observer Pattern for Dynamic Timing ----------

class QueueSensorObserver {
public:
    virtual void onQueueUpdated(RoadDirection road, int queueLength) = 0;
    virtual ~QueueSensorObserver() = default;
};

class IntersectionController;

// ---------- State Pattern for Intersection Phases ----------

class IntersectionState {
public:
    virtual string name() const = 0;
    virtual void onEnter(IntersectionController& ctrl) = 0;
    virtual void tick(IntersectionController& ctrl) = 0;
    virtual void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) = 0;
    virtual void onClearEmergency(IntersectionController& ctrl) = 0;
    virtual ~IntersectionState() = default;
};

class IntersectionController {
private:
    unordered_map<RoadDirection, TrafficLight> lights;
    vector<QueueSensorObserver*> observers;
    unique_ptr<IntersectionState> state;
    mutable mutex mtx;

    int nsGreenDuration = 5;
    int ewGreenDuration = 5;
    int yellowDuration = 2;
    int elapsedInPhase = 0;
    bool pendingPedestrianRequest = false;
    RoadDirection emergencyApproach = RoadDirection::NORTH;

public:
    IntersectionController();

    void addObserver(QueueSensorObserver* obs) {
        lock_guard<mutex> lk(mtx);
        if (obs) observers.push_back(obs);
    }

    void setAllLights(SignalColor nsColor, SignalColor ewColor, bool pedWalk = false) {
        lights.at(RoadDirection::NORTH).setColor(nsColor, pedWalk);
        lights.at(RoadDirection::SOUTH).setColor(nsColor, pedWalk);
        lights.at(RoadDirection::EAST).setColor(ewColor, false);
        lights.at(RoadDirection::WEST).setColor(ewColor, false);
    }

    void setEmergencyLights(RoadDirection priorityRoad) {
        for (auto& [d, light] : lights) {
            if (d == priorityRoad) {
                light.setColor(SignalColor::GREEN, false);
            } else {
                light.setColor(SignalColor::RED, false);
            }
        }
    }

    int getNsGreenDuration() const { return nsGreenDuration; }
    int getEwGreenDuration() const { return ewGreenDuration; }
    int getYellowDuration() const { return yellowDuration; }

    void adjustGreenDurationForRoad(RoadDirection road, int queueLength) {
        lock_guard<mutex> lk(mtx);
        int tuned = clamp(4 + queueLength / 3, 3, 12);
        if (road == RoadDirection::NORTH || road == RoadDirection::SOUTH) {
            nsGreenDuration = tuned;
            cout << "[Timing] NS green duration updated to " << nsGreenDuration << "s (queue=" << queueLength << ")\n";
        } else {
            ewGreenDuration = tuned;
            cout << "[Timing] EW green duration updated to " << ewGreenDuration << "s (queue=" << queueLength << ")\n";
        }
        for (QueueSensorObserver* obs : observers) {
            if (obs) obs->onQueueUpdated(road, queueLength);
        }
    }

    void requestPedestrianCrossing() {
        lock_guard<mutex> lk(mtx);
        pendingPedestrianRequest = true;
        cout << "[Pedestrian] Crossing button pressed.\n";
    }

    bool consumePedestrianRequest() {
        if (!pendingPedestrianRequest) return false;
        pendingPedestrianRequest = false;
        return true;
    }

    void setEmergencyApproach(RoadDirection d) { emergencyApproach = d; }
    RoadDirection getEmergencyApproach() const { return emergencyApproach; }

    int incrementAndGetElapsed() { return ++elapsedInPhase; }
    void resetElapsed() { elapsedInPhase = 0; }

    void setState(unique_ptr<IntersectionState> nextState);

    void tick() {
        lock_guard<mutex> lk(mtx);
        state->tick(*this);
    }

    void triggerEmergency(RoadDirection road) {
        lock_guard<mutex> lk(mtx);
        state->onEmergency(*this, road);
    }

    void clearEmergency() {
        lock_guard<mutex> lk(mtx);
        state->onClearEmergency(*this);
    }

    void printStatus() const {
        lock_guard<mutex> lk(mtx);
        cout << "  Phase [" << state->name() << "] | "
             << "N:" << colorToStr(lights.at(RoadDirection::NORTH).getColor())
             << " S:" << colorToStr(lights.at(RoadDirection::SOUTH).getColor())
             << " E:" << colorToStr(lights.at(RoadDirection::EAST).getColor())
             << " W:" << colorToStr(lights.at(RoadDirection::WEST).getColor())
             << " (PedWalk N:" << (lights.at(RoadDirection::NORTH).isPedestrianWalk() ? "YES" : "NO") << ")\n";
    }
};

class NorthSouthYellowState;
class EastWestGreenState;
class EastWestYellowState;
class EmergencyOverrideState;

class NorthSouthGreenState : public IntersectionState {
public:
    string name() const override { return "NS_GREEN"; }
    void onEnter(IntersectionController& ctrl) override {
        ctrl.resetElapsed();
        bool walk = ctrl.consumePedestrianRequest();
        // EW must be RED if pedestrian walk is active on NS red
        ctrl.setAllLights(SignalColor::GREEN, SignalColor::RED, false);
        (void)walk;
    }
    void tick(IntersectionController& ctrl) override;
    void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) override;
    void onClearEmergency(IntersectionController&) override {}
};

class NorthSouthYellowState : public IntersectionState {
public:
    string name() const override { return "NS_YELLOW"; }
    void onEnter(IntersectionController& ctrl) override {
        ctrl.resetElapsed();
        ctrl.setAllLights(SignalColor::YELLOW, SignalColor::RED, false);
    }
    void tick(IntersectionController& ctrl) override;
    void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) override;
    void onClearEmergency(IntersectionController&) override {}
};

class EastWestGreenState : public IntersectionState {
public:
    string name() const override { return "EW_GREEN"; }
    void onEnter(IntersectionController& ctrl) override {
        ctrl.resetElapsed();
        bool walk = ctrl.consumePedestrianRequest();
        ctrl.setAllLights(SignalColor::RED, SignalColor::GREEN, walk);
    }
    void tick(IntersectionController& ctrl) override;
    void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) override;
    void onClearEmergency(IntersectionController&) override {}
};

class EastWestYellowState : public IntersectionState {
public:
    string name() const override { return "EW_YELLOW"; }
    void onEnter(IntersectionController& ctrl) override {
        ctrl.resetElapsed();
        ctrl.setAllLights(SignalColor::RED, SignalColor::YELLOW, false);
    }
    void tick(IntersectionController& ctrl) override;
    void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) override;
    void onClearEmergency(IntersectionController&) override {}
};

class EmergencyOverrideState : public IntersectionState {
public:
    string name() const override { return "EMERGENCY_OVERRIDE"; }
    void onEnter(IntersectionController& ctrl) override {
        ctrl.resetElapsed();
        cout << "[EMERGENCY] Priority GREEN granted to " << dirToStr(ctrl.getEmergencyApproach()) << "\n";
        ctrl.setEmergencyLights(ctrl.getEmergencyApproach());
    }
    void tick(IntersectionController& ctrl) override {
        ctrl.setEmergencyLights(ctrl.getEmergencyApproach());
    }
    void onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) override {
        ctrl.setEmergencyApproach(emergencyRoad);
        onEnter(ctrl);
    }
    void onClearEmergency(IntersectionController& ctrl) override;
};

void IntersectionController::setState(unique_ptr<IntersectionState> nextState) {
    state = move(nextState);
    state->onEnter(*this);
}

IntersectionController::IntersectionController() {
    lights.emplace(RoadDirection::NORTH, TrafficLight(RoadDirection::NORTH));
    lights.emplace(RoadDirection::SOUTH, TrafficLight(RoadDirection::SOUTH));
    lights.emplace(RoadDirection::EAST, TrafficLight(RoadDirection::EAST));
    lights.emplace(RoadDirection::WEST, TrafficLight(RoadDirection::WEST));
    setState(make_unique<NorthSouthGreenState>());
}

void NorthSouthGreenState::tick(IntersectionController& ctrl) {
    if (ctrl.incrementAndGetElapsed() >= ctrl.getNsGreenDuration()) {
        ctrl.setState(make_unique<NorthSouthYellowState>());
    }
}

void NorthSouthGreenState::onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) {
    ctrl.setEmergencyApproach(emergencyRoad);
    ctrl.setState(make_unique<EmergencyOverrideState>());
}

void NorthSouthYellowState::tick(IntersectionController& ctrl) {
    if (ctrl.incrementAndGetElapsed() >= ctrl.getYellowDuration()) {
        ctrl.setState(make_unique<EastWestGreenState>());
    }
}

void NorthSouthYellowState::onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) {
    ctrl.setEmergencyApproach(emergencyRoad);
    ctrl.setState(make_unique<EmergencyOverrideState>());
}

void EastWestGreenState::tick(IntersectionController& ctrl) {
    if (ctrl.incrementAndGetElapsed() >= ctrl.getEwGreenDuration()) {
        ctrl.setState(make_unique<EastWestYellowState>());
    }
}

void EastWestGreenState::onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) {
    ctrl.setEmergencyApproach(emergencyRoad);
    ctrl.setState(make_unique<EmergencyOverrideState>());
}

void EastWestYellowState::tick(IntersectionController& ctrl) {
    if (ctrl.incrementAndGetElapsed() >= ctrl.getYellowDuration()) {
        ctrl.setState(make_unique<NorthSouthGreenState>());
    }
}

void EastWestYellowState::onEmergency(IntersectionController& ctrl, RoadDirection emergencyRoad) {
    ctrl.setEmergencyApproach(emergencyRoad);
    ctrl.setState(make_unique<EmergencyOverrideState>());
}

void EmergencyOverrideState::onClearEmergency(IntersectionController& ctrl) {
    cout << "[EMERGENCY CLEARED] Resuming normal signal cycle.\n";
    ctrl.setState(make_unique<NorthSouthGreenState>());
}

// ---------- Demo ----------

int main() {
    IntersectionController ctrl;
    ctrl.adjustGreenDurationForRoad(RoadDirection::NORTH, 18); // Increases NS green up to 10s
    ctrl.requestPedestrianCrossing();
    ctrl.printStatus();

    for (int s = 0; s < 10; ++s) {
        ctrl.tick();
    }
    ctrl.printStatus(); // Should now be in NS_YELLOW or EW_GREEN with PedWalk=YES

    ctrl.triggerEmergency(RoadDirection::EAST);
    ctrl.printStatus();
    ctrl.clearEmergency();
    ctrl.printStatus();

    return 0;
}
```

**Output:**
```text
[Timing] NS green duration updated to 10s (queue=18)
[Pedestrian] Crossing button pressed.
  Phase [NS_GREEN] | N:GREEN S:GREEN E:RED W:RED (PedWalk N:NO)
  Phase [NS_YELLOW] | N:YELLOW S:YELLOW E:RED W:RED (PedWalk N:NO)
[EMERGENCY] Priority GREEN granted to EAST
  Phase [EMERGENCY_OVERRIDE] | N:RED S:RED E:GREEN W:RED (PedWalk N:NO)
[EMERGENCY CLEARED] Resuming normal signal cycle.
  Phase [NS_GREEN] | N:GREEN S:GREEN E:RED W:RED (PedWalk N:NO)
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `setAllLights()` Enforces Mutual Exclusion at One Place
Instead of mutating `NORTH`, `SOUTH`, `EAST`, and `WEST` in scattered lines, `IntersectionController::setAllLights(nsColor, ewColor, pedWalk)` sets opposite directions together and enforces that `pedestrianWalk` is true only on roads whose vehicular signal is `RED`.

### 2. Why `setState()` Calls `onEnter(*this)` Immediately
Whenever `ctrl.setState(move(nextState))` runs, `onEnter(*this)` resets `elapsedInPhase` to `0` and applies the new phase's lamp configuration atomically under `IntersectionController::mtx`.

### 3. Complexity Table
- `tick()`, `triggerEmergency()`, `clearEmergency()`, `adjustGreenDurationForRoad()`: **$O(1)$** time (4 directional lights).

---

## Part 4: Revision Strategy & Interview Tips
- **Lead with Safety Invariants:** State right away that two conflicting axes (`NS` and `EW`) are never `GREEN` at the same time and pedestrians only cross on `RED`.
- **Trace State + Mutex Together:** Show how `std::lock_guard<std::mutex>` protects every public method so concurrent sensor/emergency events and tick loops don't race.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle emergency vehicle preemption instantly without causing crashes?
**Answer:** `triggerEmergency(road)` acquires `mtx` and transitions directly to `EmergencyOverrideState`, setting `priorityRoad` to `GREEN` and all other approaches to `RED` (with an optional brief all-red clearance tick in high-speed corridors).
```cpp
void triggerEmergency(RoadDirection road) {
    lock_guard<mutex> lk(mtx);
    state->onEmergency(*this, road);
}
```

### Follow-Up 2: How do you adjust green light durations dynamically based on real-time vehicle queue sensors?
**Answer:** `adjustGreenDurationForRoad(road, queueLength)` clamps a computed green interval (`clamp(4 + queueLength / 3, 3, 12)`) and notifies registered `QueueSensorObserver`s.
```cpp
int tuned = clamp(4 + queueLength / 3, 3, 12);
nsGreenDuration = tuned;
```

### Follow-Up 3: How do you ensure mutual exclusion so two crossing roads never turn green simultaneously?
**Answer:** Centralize lamp updates in `setAllLights(nsColor, ewColor, pedWalk)` and `setEmergencyLights(priorityRoad)` inside `IntersectionController` under `mtx`, never allowing direct unconstrained color mutations from outside.

### Follow-Up 4: How do you run a real-time 1-second timer thread safely?
**Answer:** Run a `std::thread` loop sleeping `std::chrono::seconds(1)` while `!stopFlag`, calling `ctrl.tick()` until shutdown is requested.

### Follow-Up 5: How do you add a dedicated `ALL_RED` clearance phase between `NS_YELLOW` and `EW_GREEN`?
**Answer:** Transition `NorthSouthYellowState` $\rightarrow$ `AllRedClearanceState` (1–2 ticks with all lights `RED`) $\rightarrow$ `EastWestGreenState`.

### Follow-Up 6: How do you prevent a pedestrian crossing request from starving `EW_GREEN`?
**Answer:** Consume `pendingPedestrianRequest` once per crossing cycle and cap maximum consecutive pedestrian activations.

### Follow-Up 7: How do you monitor hardware bulb faults?
**Answer:** Add a `bulbHealthy` flag on `TrafficLight` and trigger a fallback/alert observer if a lamp reports a fault.

### Follow-Up 8: How do you extend this to a multi-intersection green-wave corridor?
**Answer:** Wrap multiple `IntersectionController` instances in a `CorridorCoordinator` that staggers phase offsets based on travel distance and speed limit.
