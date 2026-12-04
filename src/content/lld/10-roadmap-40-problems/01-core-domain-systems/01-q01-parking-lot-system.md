---
title: "Q01: Parking Lot System"
order: 2101
difficulty: Medium
tags: [lld, cpp, strategy-pattern, concurrency, encapsulation, parking-lot]
subsection: "LLD - Core Domain Systems"
---

# Q01: Parking Lot System

We'll follow your roadmap's exact problem framing and build a clean, beginner-friendly C++17 solution that separates **object encapsulation and invariants**, **spot-allocation and pricing strategies**, and **thread-safe entry/exit operations**.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an automated multi-level parking lot supporting different vehicle types (`Motorcycle`, `Car`, `Bus`), dynamic spot allocation, pricing strategies, and entry/exit gate operations.

### 2. Basic Requirements
1. Support multiple levels/floors, each holding parking spots of distinct types (`COMPACT`, `LARGE`, `HANDICAPPED`).
2. Support multiple vehicle types (`MOTORCYCLE`, `CAR`, `BUS`) with clear spot-compatibility rules.
3. Allocate an available compatible spot on entry and issue a `ParkingTicket`.
4. Reject entry cleanly when no compatible spot is available or when a vehicle is already parked.
5. Support pluggable pricing strategies (e.g., hourly vs. flat fee) when computing fees at exit.
6. Release the occupied spot back to available status upon unparking/payment.
7. Support advance spot reservation windows for VIP/registered members.
8. Ensure thread safety across concurrent entry and exit gates.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Vehicle` | Holds license plate and `VehicleType` (`MOTORCYCLE`, `CAR`, `BUS`) |
| `ParkingSpot` | Tracks spot ID, level number, `SpotType`, VIP reservation metadata, and currently parked vehicle |
| `ParkingLevel` | Owns `ParkingSpot`s on one level and exposes availability/lookup helpers |
| `ParkingTicket` | Stores ticket ID, plate, vehicle type, spot ID, level number, and entry timestamp |
| `SpotAllocationStrategy` | Interface choosing a compatible available spot across levels |
| `PricingStrategy` | Interface calculating fee from ticket and exit timestamp |
| `ParkingLot` | Central coordinator managing levels, active tickets, reservations, mutexes, and entry/exit flows |

> **Start Simple:** Build `Vehicle`, `ParkingSpot`, `ParkingLevel`, `ParkingTicket`, and `ParkingLot` first; add `SpotAllocationStrategy`, `PricingStrategy`, and reservations once the core flow works.

### 4. Concepts from Your Roadmap
- **Encapsulation & Invariants:** `ParkingSpot` guards its own occupancy and reservation checks so two vehicles cannot occupy one spot.
- **Strategy Pattern:** Swap `PricingStrategy` (hourly vs. flat fee) and `SpotAllocationStrategy` without modifying `ParkingLot`.
- **Polymorphism & Scoped Enums:** Clean type-safe `VehicleType` and `SpotType` handling.
- **Concurrency:** Synchronize shared ticket/spot mutations across concurrent entry/exit gates.

### 5. Your First Task (Before Coding)
1. Which spot types can each `VehicleType` (`MOTORCYCLE`, `CAR`, `BUS`) use?
2. What data members belong on `ParkingSpot` vs. `ParkingTicket`?
3. How do you prevent two threads at two gates from allocating the exact same spot simultaneously?
4. How should VIP spot reservations check time windows so a reserved spot isn't wrongly stolen by a walk-in right before a VIP arrives?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class Design

```text
ParkingLot
 ├── owns vector<unique_ptr<ParkingLevel>>
 │     └── owns vector<unique_ptr<ParkingSpot>>
 ├── tracks unordered_map<string, ParkingTicket> activeTickets
 ├── delegates spot selection ──► <<interface>> SpotAllocationStrategy
 │                                   └── FirstAvailableSpotStrategy
 ├── delegates fee calculation ──► <<interface>> PricingStrategy
 │                                   ├── HourlyPricingStrategy
 │                                   └── FlatFeePricingStrategy
 └── guards mutations with mutex / per-level locks
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ---------- Enums ----------

enum class VehicleType {
    MOTORCYCLE,
    CAR,
    BUS
};

enum class SpotType {
    COMPACT,
    LARGE,
    HANDICAPPED
};

string toString(VehicleType vt) {
    switch (vt) {
        case VehicleType::MOTORCYCLE: return "MOTORCYCLE";
        case VehicleType::CAR:        return "CAR";
        case VehicleType::BUS:        return "BUS";
    }
    return "UNKNOWN";
}

string toString(SpotType st) {
    switch (st) {
        case SpotType::COMPACT:     return "COMPACT";
        case SpotType::LARGE:       return "LARGE";
        case SpotType::HANDICAPPED: return "HANDICAPPED";
    }
    return "UNKNOWN";
}

// ---------- Core Entities ----------

class Vehicle {
private:
    string licensePlate;
    VehicleType type;
    bool vipMember;

public:
    Vehicle(string plate, VehicleType vt, bool isVip = false)
        : licensePlate(move(plate)), type(vt), vipMember(isVip) {
        if (licensePlate.empty()) {
            throw invalid_argument("License plate must not be empty.");
        }
    }

    const string& getLicensePlate() const { return licensePlate; }
    VehicleType getType() const { return type; }
    bool isVip() const { return vipMember; }
};

class ParkingSpot {
private:
    string spotId;
    int levelNumber;
    SpotType spotType;
    const Vehicle* currentVehicle = nullptr;
    string reservedForPlate;
    long long reserveStartSec = 0;
    long long reserveEndSec = 0;

public:
    ParkingSpot(string id, int level, SpotType st)
        : spotId(move(id)), levelNumber(level), spotType(st) {}

    const string& getSpotId() const { return spotId; }
    int getLevelNumber() const { return levelNumber; }
    SpotType getSpotType() const { return spotType; }
    bool isOccupied() const { return currentVehicle != nullptr; }

    void setReservation(const string& plate, long long startSec, long long endSec) {
        reservedForPlate = plate;
        reserveStartSec = startSec;
        reserveEndSec = endSec;
    }

    void clearReservation() {
        reservedForPlate.clear();
        reserveStartSec = 0;
        reserveEndSec = 0;
    }

    bool isBlockedByReservation(const Vehicle& v, long long nowSec) const {
        if (reservedForPlate.empty()) {
            return false;
        }
        if (v.getLicensePlate() == reservedForPlate) {
            return false; // Reserved for this exact vehicle
        }
        // Block walk-ins if inside reservation window or within 15 mins (900s) before start
        return (nowSec >= reserveStartSec - 900) && (nowSec <= reserveEndSec);
    }

    bool canFitVehicle(const Vehicle& v, long long nowSec) const {
        if (isOccupied() || isBlockedByReservation(v, nowSec)) {
            return false;
        }
        switch (v.getType()) {
            case VehicleType::MOTORCYCLE:
                return spotType == SpotType::COMPACT || spotType == SpotType::LARGE || spotType == SpotType::HANDICAPPED;
            case VehicleType::CAR:
                return spotType == SpotType::COMPACT || spotType == SpotType::LARGE || spotType == SpotType::HANDICAPPED;
            case VehicleType::BUS:
                return spotType == SpotType::LARGE;
        }
        return false;
    }

    bool park(const Vehicle& v, long long nowSec) {
        if (!canFitVehicle(v, nowSec)) {
            return false;
        }
        currentVehicle = &v;
        if (v.getLicensePlate() == reservedForPlate) {
            clearReservation();
        }
        return true;
    }

    void unpark() {
        currentVehicle = nullptr;
    }
};

class ParkingLevel {
private:
    int levelNumber;
    vector<unique_ptr<ParkingSpot>> spots;
    mutable mutex levelMutex;

public:
    explicit ParkingLevel(int level) : levelNumber(level) {}

    int getLevelNumber() const { return levelNumber; }
    mutex& getMutex() const { return levelMutex; }

    void addSpot(string spotId, SpotType st) {
        spots.push_back(make_unique<ParkingSpot>(move(spotId), levelNumber, st));
    }

    vector<ParkingSpot*> getSpotPointers() const {
        vector<ParkingSpot*> ptrs;
        ptrs.reserve(spots.size());
        for (const auto& sp : spots) {
            ptrs.push_back(sp.get());
        }
        return ptrs;
    }
};

struct ParkingTicket {
    string ticketId;
    string licensePlate;
    VehicleType vehicleType;
    string spotId;
    int levelNumber;
    long long entryTimeSec;
};

// ---------- Strategies ----------

class SpotAllocationStrategy {
public:
    virtual ParkingSpot* allocateSpot(
        const vector<unique_ptr<ParkingLevel>>& levels,
        const Vehicle& vehicle,
        long long nowSec
    ) = 0;
    virtual ~SpotAllocationStrategy() = default;
};

class FirstAvailableSpotStrategy : public SpotAllocationStrategy {
public:
    ParkingSpot* allocateSpot(
        const vector<unique_ptr<ParkingLevel>>& levels,
        const Vehicle& vehicle,
        long long nowSec
    ) override {
        for (const auto& lvl : levels) {
            lock_guard<mutex> lk(lvl->getMutex());
            for (ParkingSpot* sp : lvl->getSpotPointers()) {
                if (sp->canFitVehicle(vehicle, nowSec)) {
                    if (sp->park(vehicle, nowSec)) {
                        return sp;
                    }
                }
            }
        }
        return nullptr;
    }
};

class PricingStrategy {
public:
    virtual double computeFee(const ParkingTicket& ticket, long long exitTimeSec) const = 0;
    virtual ~PricingStrategy() = default;
};

class HourlyPricingStrategy : public PricingStrategy {
public:
    double computeFee(const ParkingTicket& ticket, long long exitTimeSec) const override {
        long long elapsed = max(1LL, exitTimeSec - ticket.entryTimeSec);
        long long hours = (elapsed + 3599) / 3600;
        double rate = (ticket.vehicleType == VehicleType::MOTORCYCLE) ? 20.0
                    : (ticket.vehicleType == VehicleType::CAR)        ? 50.0
                                                                      : 100.0;
        return hours * rate;
    }
};

class FlatFeePricingStrategy : public PricingStrategy {
private:
    double flatAmount;

public:
    explicit FlatFeePricingStrategy(double amount) : flatAmount(amount) {}
    double computeFee(const ParkingTicket&, long long) const override {
        return flatAmount;
    }
};

// ---------- ParkingLot Coordinator ----------

class ParkingLot {
private:
    string lotName;
    vector<unique_ptr<ParkingLevel>> levels;
    unique_ptr<SpotAllocationStrategy> allocator;
    unique_ptr<PricingStrategy> pricer;
    unordered_map<string, ParkingTicket> activeTickets;
    unordered_map<string, ParkingSpot*> spotMap;
    mutable mutex lotMutex;
    int ticketSeq = 0;

public:
    ParkingLot(string name,
               unique_ptr<SpotAllocationStrategy> allocStrategy,
               unique_ptr<PricingStrategy> priceStrategy)
        : lotName(move(name)),
          allocator(move(allocStrategy)),
          pricer(move(priceStrategy)) {}

    void addLevel(unique_ptr<ParkingLevel> lvl) {
        lock_guard<mutex> lk(lotMutex);
        for (ParkingSpot* sp : lvl->getSpotPointers()) {
            spotMap[sp->getSpotId()] = sp;
        }
        levels.push_back(move(lvl));
    }

    void setPricingStrategy(unique_ptr<PricingStrategy> newPricer) {
        lock_guard<mutex> lk(lotMutex);
        pricer = move(newPricer);
    }

    bool reserveSpot(const string& spotId, const string& plate,
                     long long startSec, long long endSec) {
        lock_guard<mutex> lk(lotMutex);
        auto it = spotMap.find(spotId);
        if (it == spotMap.end() || it->second->isOccupied() || startSec >= endSec) {
            return false;
        }
        it->second->setReservation(plate, startSec, endSec);
        cout << "[Reserved] Spot " << spotId << " for " << plate
             << " [" << startSec << ".." << endSec << "]\n";
        return true;
    }

    string enterVehicle(const Vehicle& vehicle, long long entryTimeSec) {
        lock_guard<mutex> lk(lotMutex);
        for (const auto& [tid, tkt] : activeTickets) {
            if (tkt.licensePlate == vehicle.getLicensePlate()) {
                cout << "[Denied] " << vehicle.getLicensePlate() << " already inside (" << tid << ")\n";
                return "";
            }
        }

        ParkingSpot* assigned = allocator->allocateSpot(levels, vehicle, entryTimeSec);
        if (assigned == nullptr) {
            cout << "[Full] No spot available for " << toString(vehicle.getType())
                 << " (" << vehicle.getLicensePlate() << ")\n";
            return "";
        }

        string tid = "TKT-" + to_string(++ticketSeq);
        activeTickets[tid] = ParkingTicket{
            tid,
            vehicle.getLicensePlate(),
            vehicle.getType(),
            assigned->getSpotId(),
            assigned->getLevelNumber(),
            entryTimeSec
        };

        cout << "[Entered] " << vehicle.getLicensePlate() << " -> Level "
             << assigned->getLevelNumber() << ", Spot " << assigned->getSpotId()
             << " | Ticket: " << tid << "\n";
        return tid;
    }

    double exitVehicle(const string& ticketId, long long exitTimeSec) {
        lock_guard<mutex> lk(lotMutex);
        auto it = activeTickets.find(ticketId);
        if (it == activeTickets.end()) {
            cout << "[Error] Unknown ticket: " << ticketId << "\n";
            return -1.0;
        }

        ParkingTicket tkt = it->second;
        double fee = pricer->computeFee(tkt, exitTimeSec);

        auto spIt = spotMap.find(tkt.spotId);
        if (spIt != spotMap.end() && spIt->second != nullptr) {
            spIt->second->unpark();
        }
        activeTickets.erase(it);

        cout << "[Exited] Ticket " << ticketId << " (" << tkt.licensePlate
             << ") | Fee: Rs. " << fee << "\n";
        return fee;
    }
};

// ---------- Demo ----------

int main() {
    ParkingLot lot(
        "Bengaluru Metro Plaza",
        make_unique<FirstAvailableSpotStrategy>(),
        make_unique<HourlyPricingStrategy>()
    );

    auto l1 = make_unique<ParkingLevel>(1);
    l1->addSpot("L1-S1", SpotType::COMPACT);
    l1->addSpot("L1-S2", SpotType::LARGE);
    lot.addLevel(move(l1));

    // Reserve L1-S1 for VIP car VIP-999 from t=2000 to t=5000
    lot.reserveSpot("L1-S1", "VIP-999", 2000, 5000);

    Vehicle regularCar("KA-05-MN-1234", VehicleType::CAR);
    Vehicle vipCar("VIP-999", VehicleType::CAR, true);

    // At t=1500 (within 900s buffer before 2000), L1-S1 is held for VIP-999, so regularCar gets L1-S2
    string t1 = lot.enterVehicle(regularCar, 1500);
    string t2 = lot.enterVehicle(vipCar, 2050);

    lot.exitVehicle(t1, 1500 + 3600);

    lot.setPricingStrategy(make_unique<FlatFeePricingStrategy>(80.0));
    lot.exitVehicle(t2, 2050 + 7200);

    return 0;
}
```

**Output:**
```text
[Reserved] Spot L1-S1 for VIP-999 [2000..5000]
[Entered] KA-05-MN-1234 -> Level 1, Spot L1-S2 | Ticket: TKT-1
[Entered] VIP-999 -> Level 1, Spot L1-S1 | Ticket: TKT-2
[Exited] Ticket TKT-1 (KA-05-MN-1234) | Fee: Rs. 50
[Exited] Ticket TKT-2 (VIP-999) | Fee: Rs. 80
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Encapsulation & Invariant Enforcement
`ParkingSpot` owns `currentVehicle` and reservation metadata (`reservedForPlate`, `reserveStartSec`, `reserveEndSec`). `canFitVehicle()` checks occupancy, reservation windows, and vehicle-to-spot compatibility in one authoritative place so callers cannot bypass invariants.

### 2. Strategy Pattern for Pricing & Spot Allocation
`PricingStrategy` lets `ParkingLot` switch from `HourlyPricingStrategy` to `FlatFeePricingStrategy` dynamically without altering entry/exit orchestration, while `SpotAllocationStrategy` isolates spot-selection rules.

### 3. Complexity Table
Let $L$ be levels and $S$ be total spots:
- `enterVehicle()`: **$O(S)$** scan across levels/spots (can be tightened to $O(\log S)$ with per-type min-heaps).
- `exitVehicle()`: **$O(1)$** average lookup via `activeTickets` and `spotMap`.
- `reserveSpot()`: **$O(1)$** average lookup via `spotMap`.

### 4. Limitations & Improvements
- Currently `enterVehicle()` acquires `lotMutex` around the full entry flow; for high gate concurrency, pair per-level mutexes with lock-free/atomic spot counts and avoid nested lock cycles (always acquire `lotMutex` before `levelMutex`).

---

## Part 4: Revision Strategy & Interview Tips
- **Start with Boundaries:** Clarify vehicle-to-spot compatibility, VIP reservation grace windows, and hourly ceiling rules before coding.
- **Keep Ownership Crystal Clear:** `ParkingLot` owns levels, levels own spots, and spots hold a non-owning `const Vehicle*` while occupied.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you prevent two concurrent entry gates from allocating the same spot?
**Answer:** Protect allocation with a `std::mutex` (`lotMutex`) and check `canFitVehicle()` + mark occupancy atomically before releasing the lock.
```cpp
// Inside ParkingLot::enterVehicle:
lock_guard<mutex> lk(lotMutex);
ParkingSpot* assigned = allocator->allocateSpot(levels, vehicle, entryTimeSec);
```

### Follow-Up 2: How do you support dynamic hourly vs. flat fee pricing without altering core logic?
**Answer:** Inject `unique_ptr<PricingStrategy>` and expose `setPricingStrategy()` so `exitVehicle()` simply calls `pricer->computeFee(tkt, exitTimeSec)`.
```cpp
lot.setPricingStrategy(make_unique<FlatFeePricingStrategy>(120.0));
```

### Follow-Up 3: How do you handle reservation of spots for VIP members in advance?
**Answer:** Store `reservedForPlate`, `reserveStartSec`, and `reserveEndSec` on `ParkingSpot` and block non-matching vehicles inside `isBlockedByReservation()`.
```cpp
bool isBlockedByReservation(const Vehicle& v, long long nowSec) const {
    if (reservedForPlate.empty() || v.getLicensePlate() == reservedForPlate) return false;
    return (nowSec >= reserveStartSec - 900) && (nowSec <= reserveEndSec);
}
```

### Follow-Up 4: How do you support multi-spot allocation for a `BUS` if no single `LARGE` spot is available?
**Answer:** Extend `SpotAllocationStrategy` to return `vector<ParkingSpot*>` for multi-slot vehicles when needed, keeping single-spot vehicles as a 1-element vector.

### Follow-Up 5: How do you prevent a ticket from being used twice at exit?
**Answer:** Erase `ticketId` from `activeTickets` during `exitVehicle()`, so any subsequent exit call with the same `ticketId` returns `-1.0`.

### Follow-Up 6: How do you speed up `allocateSpot()` from $O(S)$ to $O(\log S)$?
**Answer:** Keep a min-heap (`priority_queue`) of free `ParkingSpot*` per `SpotType` ordered by `(levelNumber, spotId)`.

### Follow-Up 7: How do you add an Observer for real-time occupancy display boards at each level?
**Answer:** Define `OccupancyObserver::onSpotChanged(int level, SpotType type, int freeCount)` and notify observers when a vehicle parks or exits.

### Follow-Up 8: How do you handle a vehicle staying past its VIP reservation window?
**Answer:** On `enterVehicle()`, clear expired reservations where `nowSec > reserveEndSec` so stale reservations don't block spots indefinitely.
