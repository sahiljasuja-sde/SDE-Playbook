---
title: "Q33: Parking Lot System"
order: 2133
difficulty: Medium
tags: [lld, cpp, strategy-pattern, state-pattern, parking-lot, concurrency]
subsection: "LLD - Games and Advanced Domain Models"
---

# Q33: Parking Lot System

A **Parking Lot System** models multi-floor parking spots (`MOTORCYCLE`, `COMPACT`, `LARGE`), vehicle-to-spot compatibility, pluggable **Spot Allocation Strategy** (e.g., nearest/first-fit vs. best-fit), **Fee Calculation Strategy** (hourly/tiered), ticket issuance, and thread-safe entry/exit under a mutex.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a multi-level parking lot supporting different vehicle types, spot allocation strategies, dynamic fee calculation, and concurrent entry/exit gates.

### 2. Basic Requirements
1. Represent `Vehicle` (`licensePlate`, `VehicleType`: `MOTORCYCLE`, `CAR`, `TRUCK`) and `ParkingSpot` (`spotId`, `floor`, `SpotSize`: `SMALL`, `MEDIUM`, `LARGE`, `occupied`).
2. Enforce vehicle-to-spot compatibility (e.g., `MOTORCYCLE` fits `SMALL`/`MEDIUM`/`LARGE`; `CAR` fits `MEDIUM`/`LARGE`; `TRUCK` fits `LARGE`).
3. Support pluggable `SpotAllocationStrategy` and `FeeCalculationStrategy` (e.g., hourly rate with minimum charge).
4. Issue a `ParkingTicket` (`ticketId`, `spotId`, `licensePlate`, `entryTimeSec`) on entry and compute fee + free the spot on exit.
5. Guard entry/exit and spot allocation with a `std::mutex` for concurrent gate safety.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Vehicle` & `ParkingSpot` | Holds vehicle plate/type and spot ID/floor/size/occupancy state |
| `ParkingTicket` | Tracks ticket ID, assigned spot ID, vehicle plate, and entry timestamp |
| `SpotAllocationStrategy` | Interface selecting an available compatible `ParkingSpot*` |
| `FeeCalculationStrategy` | Interface computing parking fee in cents from `VehicleType`, entry time, and exit time |
| `ParkingLot` | Coordinates floors/spots, active tickets, allocation/fee strategies, and thread-safe `parkVehicle` / `unparkVehicle` |

### 4. Concepts from Your Roadmap
- **Strategy Pattern:** Separates spot selection (`FirstAvailableStrategy`) and pricing (`HourlyFeeStrategy`) from `ParkingLot` state transitions.
- **Concurrency & Resource Accounting:** Mutex-protected entry/exit prevents two gates from assigning the same `ParkingSpot` concurrently.

### 5. Your First Task (Before Coding)
1. Which spot sizes can a `CAR` park in vs. a `TRUCK` vs. a `MOTORCYCLE`?
2. Why compute parked duration using `max(0LL, exitSec - entrySec)` and round up partial hours (e.g., `(seconds + 3599) / 3600`)?
3. What must happen if `unparkVehicle` is called with an unknown or already-closed `ticketId`?
4. Why guard `parkVehicle` and `unparkVehicle` with a mutex when multiple entry/exit gates run concurrently?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Parking Lot Gate & Strategy Design

```text
Entry Gate ──(parkVehicle)──► SpotAllocationStrategy ──► marks spot occupied & issues ParkingTicket
Exit Gate  ──(unparkVehicle)─► FeeCalculationStrategy ──► releases spot & returns feeCents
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

enum class VehicleType {
    MOTORCYCLE,
    CAR,
    TRUCK
};

enum class SpotSize {
    SMALL,
    MEDIUM,
    LARGE
};

struct Vehicle {
    string plate;
    VehicleType type;
};

class ParkingSpot {
private:
    string spotId;
    int floor;
    SpotSize size;
    bool occupied = false;
    string currentPlate;

public:
    ParkingSpot(string id, int fl, SpotSize sz)
        : spotId(move(id)), floor(fl), size(sz) {}

    const string& getSpotId() const { return spotId; }
    int getFloor() const { return floor; }
    SpotSize getSize() const { return size; }
    bool isOccupied() const { return occupied; }

    bool canFit(VehicleType vt) const {
        switch (vt) {
            case VehicleType::MOTORCYCLE:
                return true; // fits SMALL, MEDIUM, LARGE
            case VehicleType::CAR:
                return size == SpotSize::MEDIUM || size == SpotSize::LARGE;
            case VehicleType::TRUCK:
                return size == SpotSize::LARGE;
        }
        return false;
    }

    void occupy(const string& plate) {
        occupied = true;
        currentPlate = plate;
    }

    void vacate() {
        occupied = false;
        currentPlate.clear();
    }
};

struct ParkingTicket {
    string ticketId;
    string spotId;
    string plate;
    VehicleType vehicleType;
    long long entrySec;
    bool active = true;
};

// ---------- Allocation & Fee Strategies ----------

class SpotAllocationStrategy {
public:
    virtual ParkingSpot* selectSpot(const vector<ParkingSpot*>& spots, VehicleType vt) const = 0;
    virtual ~SpotAllocationStrategy() = default;
};

class BestFitSpotStrategy : public SpotAllocationStrategy {
private:
    static int sizeRank(SpotSize s) {
        switch (s) {
            case SpotSize::SMALL:  return 1;
            case SpotSize::MEDIUM: return 2;
            case SpotSize::LARGE:  return 3;
        }
        return 3;
    }

public:
    ParkingSpot* selectSpot(const vector<ParkingSpot*>& spots, VehicleType vt) const override {
        ParkingSpot* best = nullptr;
        int bestRank = 100;
        for (ParkingSpot* sp : spots) {
            if (!sp->isOccupied() && sp->canFit(vt)) {
                int r = sizeRank(sp->getSize());
                if (r < bestRank) {
                    bestRank = r;
                    best = sp;
                }
            }
        }
        return best;
    }
};

class FeeCalculationStrategy {
public:
    virtual long long calculateFeeCents(VehicleType vt, long long entrySec, long long exitSec) const = 0;
    virtual ~FeeCalculationStrategy() = default;
};

class HourlyFeeStrategy : public FeeCalculationStrategy {
public:
    long long calculateFeeCents(VehicleType vt, long long entrySec, long long exitSec) const override {
        long long elapsedSec = max(0LL, exitSec - entrySec);
        long long billableHours = max(1LL, (elapsedSec + 3599LL) / 3600LL);
        long long ratePerHour = 2000; // Rs. 20/hr default
        if (vt == VehicleType::MOTORCYCLE) ratePerHour = 1000;
        else if (vt == VehicleType::TRUCK) ratePerHour = 5000;
        return billableHours * ratePerHour;
    }
};

// ---------- ParkingLot ----------

class ParkingLot {
private:
    vector<ParkingSpot> spots;
    unordered_map<string, ParkingTicket> tickets;
    unique_ptr<SpotAllocationStrategy> allocator;
    unique_ptr<FeeCalculationStrategy> feeCalc;
    mutable mutex lotMutex;
    int ticketSeq = 0;

public:
    ParkingLot(unique_ptr<SpotAllocationStrategy> alloc, unique_ptr<FeeCalculationStrategy> fee)
        : allocator(move(alloc)), feeCalc(move(fee)) {}

    void addSpot(const string& spotId, int floor, SpotSize size) {
        lock_guard<mutex> lk(lotMutex);
        spots.emplace_back(spotId, floor, size);
    }

    string parkVehicle(const Vehicle& v, long long entrySec) {
        lock_guard<mutex> lk(lotMutex);
        vector<ParkingSpot*> refs;
        refs.reserve(spots.size());
        for (auto& s : spots) refs.push_back(&s);

        ParkingSpot* chosen = allocator->selectSpot(refs, v.type);
        if (!chosen) {
            cout << "[Lot Full] No compatible spot for " << v.plate << "\n";
            return "";
        }

        chosen->occupy(v.plate);
        string tid = "TKT-" + to_string(++ticketSeq);
        tickets[tid] = ParkingTicket{tid, chosen->getSpotId(), v.plate, v.type, entrySec, true};
        cout << "[Parked] " << v.plate << " -> Spot " << chosen->getSpotId()
             << " (Ticket " << tid << ")\n";
        return tid;
    }

    long long unparkVehicle(const string& ticketId, long long exitSec) {
        lock_guard<mutex> lk(lotMutex);
        auto it = tickets.find(ticketId);
        if (it == tickets.end() || !it->second.active) {
            return -1;
        }
        ParkingTicket& tkt = it->second;
        tkt.active = false;

        for (auto& s : spots) {
            if (s.getSpotId() == tkt.spotId) {
                s.vacate();
                break;
            }
        }

        long long fee = feeCalc ? feeCalc->calculateFeeCents(tkt.vehicleType, tkt.entrySec, exitSec) : 0;
        cout << "[Unparked] Ticket " << ticketId << " | Spot " << tkt.spotId
             << " freed | Fee=" << fee << " cents\n";
        return fee;
    }

    size_t availableSpotsCount() const {
        lock_guard<mutex> lk(lotMutex);
        size_t cnt = 0;
        for (const auto& s : spots) {
            if (!s.isOccupied()) ++cnt;
        }
        return cnt;
    }
};

// ---------- Demo ----------

int main() {
    ParkingLot lot(make_unique<BestFitSpotStrategy>(), make_unique<HourlyFeeStrategy>());
    lot.addSpot("S-101", 1, SpotSize::SMALL);
    lot.addSpot("M-102", 1, SpotSize::MEDIUM);
    lot.addSpot("L-201", 2, SpotSize::LARGE);

    string t1 = lot.parkVehicle(Vehicle{"KA01AB1234", VehicleType::CAR}, 1000);
    string t2 = lot.parkVehicle(Vehicle{"KA05XY9999", VehicleType::MOTORCYCLE}, 1200);

    lot.unparkVehicle(t1, 1000 + 5400); // 1.5 hrs -> billed as 2 hrs = 4000 cents
    lot.unparkVehicle(t2, 1200 + 900);  // 15 mins -> billed as 1 hr = 1000 cents
    cout << "Available spots now: " << lot.availableSpotsCount() << "\n";
    return 0;
}
```

**Output:**
```text
[Parked] KA01AB1234 -> Spot M-102 (Ticket TKT-1)
[Parked] KA05XY9999 -> Spot S-101 (Ticket TKT-2)
[Unparked] Ticket TKT-1 | Spot M-102 freed | Fee=4000 cents
[Unparked] Ticket TKT-2 | Spot S-101 freed | Fee=1000 cents
Available spots now: 3
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Best-Fit Spot Selection & Ceiling Hourly Billing
`BestFitSpotStrategy` picks the smallest compatible unoccupied spot (`SMALL -> MEDIUM -> LARGE`) so large spots remain available for trucks/cars. `HourlyFeeStrategy` computes ceiling hours via `(elapsedSec + 3599LL) / 3600LL` with a minimum of `1` hour.

### 2. Complexity Table
Let $S$ be total parking spots:
- `parkVehicle()`: **$O(S)$** candidate scan (can be $O(1)$ per spot size using per-size free lists/queues).
- `unparkVehicle()`: **$O(S)$** to locate spot by ID (can be $O(1)$ with a `spotId -> index` map).

---

## Part 4: Revision Strategy & Interview Tips
- **Explain Best-Fit vs. First-Fit:** Show why `BestFitSpotStrategy` conserves `LARGE` spots for oversized vehicles.
- **Keep Fees in Integer Cents:** Avoid floating-point errors on hourly rates and discounts.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you support multiple vehicle types and optimize spot assignment?
**Answer:** Enforce `ParkingSpot::canFit(VehicleType)` and maintain per-size free lists/queues (`freeSmall`, `freeMedium`, `freeLarge`) so allocating the best-fit spot runs in $O(1)$ instead of scanning all spots.

### Follow-Up 2: How do you handle concurrent entries and exits safely?
**Answer:** Guard `parkVehicle()`, `unparkVehicle()`, and `availableSpotsCount()` with a `std::mutex` (`std::lock_guard<std::mutex>`) so two gates cannot claim the same spot concurrently.

### Follow-Up 3: How do you support dynamic pricing (e.g., peak hours, EV charging spots)?
**Answer:** Implement a `FeeCalculationStrategy` (e.g., `PeakHourlyFeeStrategy`) that inspects entry/exit timestamps, spot attributes, or lot occupancy.

### Follow-Up 4: How do you support VIP/reserved spots?
**Answer:** Add a `SpotType` / `reservedForUser` attribute on `ParkingSpot` and check reservation eligibility during `selectSpot()`.

### Follow-Up 5: What if a ticket is presented twice to `unparkVehicle`?
**Answer:** Setting `tkt.active = false` on first exit ensures a second call sees `!it->second.active` and returns `-1` without double-vacating or double-charging.

### Follow-Up 6: How do you track available spots per floor?
**Answer:** Filter or counter `s.getFloor() == targetFloor && !s.isOccupied()`.

### Follow-Up 7: How do you support lost-ticket flat penalty fees?
**Answer:** Provide a `lostTicketFee(ticketId)` method or strategy branch charging a fixed penalty when a ticket is lost.

### Follow-Up 8: How do you extend `Vehicle` with EV charging requirements?
**Answer:** Add a `bool needsEvCharging` field to `Vehicle` and `bool hasEvCharger` to `ParkingSpot`, requiring `hasEvCharger` when `needsEvCharging` is true.
