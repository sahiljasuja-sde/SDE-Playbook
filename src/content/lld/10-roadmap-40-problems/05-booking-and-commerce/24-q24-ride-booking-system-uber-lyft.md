---
title: "Q24: Ride Booking System (Uber/Lyft)"
order: 2124
difficulty: Hard
tags: [lld, cpp, strategy-pattern, spatial-index, surge-pricing, ride-hailing]
subsection: "LLD - Booking and Commerce"
---

# Q24: Ride Booking System (Uber/Lyft)

A **Ride Booking System** coordinates riders, drivers, spatial location updates, pluggable driver matching, dynamic surge pricing based on area supply/demand, and trip lifecycles (`REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED`, or `CANCELLED`).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a ride-hailing backend matching riders with nearby drivers, calculating dynamic surge pricing, managing trip lifecycles, and updating spatial coordinates.

### 2. Basic Requirements
1. Register riders (`Rider`) and drivers (`Driver` with vehicle tier `BIKE`, `SEDAN`, `SUV`, coordinates, and availability).
2. Update driver locations continuously (`updateDriverLocation`) and support grid/spatial bucketing for fast nearby lookups.
3. Calculate dynamic surge multipliers based on local supply/demand ratio via `PricingStrategy` (`StandardPricingStrategy`, `SurgePricingStrategy`).
4. Match an eligible available driver and transition trips cleanly across `REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED` (or `CANCELLED`).
5. Ensure thread safety across concurrent ride requests, location updates, and trip transitions.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Coord` | 2D coordinates `(x, y)` with distance calculation and grid-cell quantization |
| `SpatialGridIndex` | Buckets drivers by `(cellX, cellY)` for fast neighborhood queries |
| `Driver` & `Rider` | Driver vehicle tier, coordinates, status (`AVAILABLE`, `ON_TRIP`, `OFFLINE`); rider ID/name |
| `PricingStrategy` | Interface computing fare from pickup, dropoff, vehicle tier, and surge multiplier |
| `MatchingStrategy` | Interface selecting the best available driver for a ride request |
| `Trip` | Encapsulates ride ID, rider ID, driver ID, pickup/dropoff, tier, fare, and `TripStatus` |
| `RideBookingService` | Coordinates spatial updates, surge pricing, driver matching, and trip lifecycle under a mutex |

### 4. Concepts from Your Roadmap
- **Spatial Indexing & Matching Engine:** Grid/spatial buckets narrow nearby drivers quickly before scoring distance/ETA.
- **Surge Strategy:** Computes multiplier dynamically from local demand vs. available supply.
- **Trip State Transitions & Concurrency:** Mutex-protected state guards prevent conflicting driver assignments or illegal state jumps.

### 5. Your First Task (Before Coding)
1. How does a spatial grid cell (`floor(x / cellSize), floor(y / cellSize)`) speed up finding nearby drivers?
2. When demand (`activeRequests`) is high relative to available supply (`availableDrivers`), how should surge multiplier behave?
3. What must happen to the driver's status when a trip is `COMPLETED` vs. `CANCELLED`?
4. Why guard `RideBookingService` methods with a `std::mutex`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Spatial Grid, Surge & Trip Design

```text
RideBookingService (mutex)
 ├── SpatialGridIndex (cellX, cellY -> set of driverIds)
 ├── Surge multiplier computed from local demand / supply
 ├── MatchingStrategy -> selects best AVAILABLE driver of matching VehicleType
 └── Trip: REQUESTED -> ACCEPTED -> IN_PROGRESS -> COMPLETED (or CANCELLED)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <cmath>
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

using namespace std;

enum class VehicleTier {
    BIKE,
    SEDAN,
    SUV
};

enum class CabDriverStatus {
    AVAILABLE,
    ON_TRIP,
    OFFLINE
};

enum class TripStatus {
    REQUESTED,
    ACCEPTED,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED
};

struct Coord {
    double x;
    double y;

    double distanceTo(const Coord& o) const {
        double dx = x - o.x;
        double dy = y - o.y;
        return sqrt(dx * dx + dy * dy);
    }
};

// Simple 2D spatial grid index for fast neighborhood queries
class SpatialGridIndex {
private:
    double cellSize;
    // key: "cx:cy" -> driverIds
    unordered_map<string, unordered_set<string>> cells;
    unordered_map<string, string> driverToCell;

    string makeCellKey(Coord c) const {
        long long cx = static_cast<long long>(floor(c.x / cellSize));
        long long cy = static_cast<long long>(floor(c.y / cellSize));
        return to_string(cx) + ":" + to_string(cy);
    }

public:
    explicit SpatialGridIndex(double gridCellSize = 5.0) : cellSize(max(0.5, gridCellSize)) {}

    void upsertDriver(const string& driverId, Coord loc) {
        string nextKey = makeCellKey(loc);
        auto prevIt = driverToCell.find(driverId);
        if (prevIt != driverToCell.end()) {
            if (prevIt->second == nextKey) return;
            cells[prevIt->second].erase(driverId);
        }
        cells[nextKey].insert(driverId);
        driverToCell[driverId] = nextKey;
    }

    // Returns driver IDs in the 3x3 neighborhood around `center`
    vector<string> queryNeighborhood(Coord center) const {
        long long cx = static_cast<long long>(floor(center.x / cellSize));
        long long cy = static_cast<long long>(floor(center.y / cellSize));
        vector<string> ids;
        for (long long dx = -1; dx <= 1; ++dx) {
            for (long long dy = -1; dy <= 1; ++dy) {
                string k = to_string(cx + dx) + ":" + to_string(cy + dy);
                auto it = cells.find(k);
                if (it != cells.end()) {
                    for (const auto& did : it->second) ids.push_back(did);
                }
            }
        }
        return ids;
    }
};

class CabDriver {
private:
    string id;
    string name;
    VehicleTier tier;
    Coord loc;
    CabDriverStatus status = CabDriverStatus::AVAILABLE;

public:
    CabDriver(string did, string dname, VehicleTier vt, Coord startLoc)
        : id(move(did)), name(move(dname)), tier(vt), loc(startLoc) {}

    const string& getId() const { return id; }
    const string& getName() const { return name; }
    VehicleTier getTier() const { return tier; }
    Coord getLocation() const { return loc; }
    CabDriverStatus getStatus() const { return status; }

    void setLocation(Coord c) { loc = c; }
    void setStatus(CabDriverStatus s) { status = s; }
};

class Trip {
private:
    string tripId;
    string riderId;
    string driverId;
    Coord pickup;
    Coord dropoff;
    VehicleTier tier;
    double fare;
    TripStatus status = TripStatus::REQUESTED;

public:
    Trip(string tid, string rid, string did, Coord p, Coord d, VehicleTier vt, double calculatedFare)
        : tripId(move(tid)), riderId(move(rid)), driverId(move(did)),
          pickup(p), dropoff(d), tier(vt), fare(calculatedFare) {}

    const string& getTripId() const { return tripId; }
    const string& getRiderId() const { return riderId; }
    const string& getDriverId() const { return driverId; }
    Coord getDropoff() const { return dropoff; }
    double getFare() const { return fare; }
    TripStatus getStatus() const { return status; }

    bool accept() {
        if (status != TripStatus::REQUESTED) return false;
        status = TripStatus::ACCEPTED;
        return true;
    }

    bool start() {
        if (status != TripStatus::ACCEPTED) return false;
        status = TripStatus::IN_PROGRESS;
        return true;
    }

    bool complete() {
        if (status != TripStatus::IN_PROGRESS) return false;
        status = TripStatus::COMPLETED;
        return true;
    }

    bool cancel() {
        if (status == TripStatus::COMPLETED || status == TripStatus::CANCELLED) return false;
        status = TripStatus::CANCELLED;
        return true;
    }
};

// ---------- Surge Pricing & Matching Strategies ----------

class SurgePricingStrategy {
public:
    virtual double computeMultiplier(int localDemand, int localAvailableSupply) const = 0;
    virtual double calculateFare(Coord pickup, Coord dropoff, VehicleTier tier,
                                 int localDemand, int localAvailableSupply) const = 0;
    virtual ~SurgePricingStrategy() = default;
};

class SupplyDemandSurgeStrategy : public SurgePricingStrategy {
public:
    double computeMultiplier(int localDemand, int localAvailableSupply) const override {
        if (localAvailableSupply <= 0) return 2.0;
        double ratio = static_cast<double>(max(1, localDemand)) / static_cast<double>(localAvailableSupply);
        if (ratio <= 1.0) return 1.0;
        return min(2.5, 1.0 + (ratio - 1.0) * 0.5);
    }

    double calculateFare(Coord pickup, Coord dropoff, VehicleTier tier,
                         int localDemand, int localAvailableSupply) const override {
        double dist = pickup.distanceTo(dropoff);
        double base = (tier == VehicleTier::BIKE) ? 15.0 : (tier == VehicleTier::SEDAN ? 40.0 : 75.0);
        double perKm = (tier == VehicleTier::BIKE) ? 6.0 : (tier == VehicleTier::SEDAN ? 14.0 : 22.0);
        double mult = computeMultiplier(localDemand, localAvailableSupply);
        return (base + dist * perKm) * mult;
    }
};

class CabMatchingStrategy {
public:
    virtual CabDriver* match(const vector<CabDriver*>& candidates,
                             Coord pickup, VehicleTier tier) const = 0;
    virtual ~CabMatchingStrategy() = default;
};

class NearestCabStrategy : public CabMatchingStrategy {
public:
    CabDriver* match(const vector<CabDriver*>& candidates,
                     Coord pickup, VehicleTier tier) const override {
        CabDriver* best = nullptr;
        double bestDist = 1e18;
        for (CabDriver* d : candidates) {
            if (d->getStatus() != CabDriverStatus::AVAILABLE || d->getTier() != tier) continue;
            double dist = d->getLocation().distanceTo(pickup);
            if (dist < bestDist) {
                bestDist = dist;
                best = d;
            }
        }
        return best;
    }
};

// ---------- RideBookingService ----------

class RideBookingService {
private:
    unordered_map<string, CabDriver> drivers;
    unordered_map<string, Trip> trips;
    SpatialGridIndex spatialIndex;
    unique_ptr<CabMatchingStrategy> matcher;
    unique_ptr<SurgePricingStrategy> pricer;
    mutable mutex svcMutex;
    int tripSeq = 0;
    int pendingDemandCount = 0;

public:
    RideBookingService(unique_ptr<CabMatchingStrategy> m,
                       unique_ptr<SurgePricingStrategy> p,
                       double cellSize = 5.0)
        : spatialIndex(cellSize), matcher(move(m)), pricer(move(p)) {}

    void registerDriver(const string& id, const string& name, VehicleTier tier, Coord loc) {
        lock_guard<mutex> lk(svcMutex);
        drivers.emplace(id, CabDriver(id, name, tier, loc));
        spatialIndex.upsertDriver(id, loc);
    }

    void updateDriverLocation(const string& driverId, Coord newLoc) {
        lock_guard<mutex> lk(svcMutex);
        auto it = drivers.find(driverId);
        if (it == drivers.end()) return;
        it->second.setLocation(newLoc);
        spatialIndex.upsertDriver(driverId, newLoc);
    }

    string bookRide(const string& riderId, Coord pickup, Coord dropoff, VehicleTier tier) {
        lock_guard<mutex> lk(svcMutex);
        ++pendingDemandCount;

        auto nearbyIds = spatialIndex.queryNeighborhood(pickup);
        vector<CabDriver*> candidates;
        int availSupply = 0;
        for (const auto& did : nearbyIds) {
            auto it = drivers.find(did);
            if (it != drivers.end()) {
                candidates.push_back(&it->second);
                if (it->second.getStatus() == CabDriverStatus::AVAILABLE && it->second.getTier() == tier) {
                    ++availSupply;
                }
            }
        }

        CabDriver* chosen = matcher->match(candidates, pickup, tier);
        if (chosen == nullptr) {
            cout << "[No Cab] No available " << static_cast<int>(tier) << " near pickup for " << riderId << "\n";
            return "";
        }

        double fare = pricer->calculateFare(pickup, dropoff, tier, pendingDemandCount, availSupply);
        string tid = "TRP-" + to_string(++tripSeq);
        chosen->setStatus(CabDriverStatus::ON_TRIP);

        Trip t(tid, riderId, chosen->getId(), pickup, dropoff, tier, fare);
        t.accept();
        trips.emplace(tid, move(t));
        pendingDemandCount = max(0, pendingDemandCount - 1);

        cout << "[Booked] " << tid << " | Driver=" << chosen->getName()
             << " | Fare=Rs. " << fare << "\n";
        return tid;
    }

    bool startTrip(const string& tid) {
        lock_guard<mutex> lk(svcMutex);
        auto it = trips.find(tid);
        return (it != trips.end()) && it->second.start();
    }

    bool completeTrip(const string& tid) {
        lock_guard<mutex> lk(svcMutex);
        auto it = trips.find(tid);
        if (it == trips.end() || !it->second.complete()) return false;
        Trip& t = it->second;
        CabDriver& d = drivers.at(t.getDriverId());
        d.setLocation(t.getDropoff());
        d.setStatus(CabDriverStatus::AVAILABLE);
        spatialIndex.upsertDriver(d.getId(), d.getLocation());
        cout << "[Completed] " << tid << " | Driver " << d.getName() << " back to AVAILABLE.\n";
        return true;
    }
};

// ---------- Demo ----------

int main() {
    RideBookingService svc(
        make_unique<NearestCabStrategy>(),
        make_unique<SupplyDemandSurgeStrategy>(),
        5.0
    );

    svc.registerDriver("D1", "Kiran", VehicleTier::SEDAN, Coord{1.0, 1.0});
    svc.registerDriver("D2", "Manoj", VehicleTier::SEDAN, Coord{4.0, 3.0});

    string t1 = svc.bookRide("R1", Coord{1.5, 1.5}, Coord{6.5, 6.5}, VehicleTier::SEDAN);
    svc.startTrip(t1);
    svc.completeTrip(t1);
    return 0;
}
```

**Output:**
```text
[Booked] TRP-1 | Driver=Kiran | Fare=Rs. 138.995
[Completed] TRP-1 | Driver Kiran back to AVAILABLE.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Neighborhood Spatial Grid + Surge Strategy
`SpatialGridIndex` partitions 2D coordinates into cells (`floor(x / cellSize), floor(y / cellSize)`) and queries the $3 \times 3$ cell neighborhood around `pickup` so matching only inspects nearby drivers instead of scanning the whole city. `SupplyDemandSurgeStrategy` scales fare smoothly based on local demand vs. supply.

### 2. Complexity Table
Let $K$ be drivers in the $3 \times 3$ neighborhood:
- `updateDriverLocation()`: **$O(1)$** average cell lookup/move.
- `bookRide()`: **$O(K)$** over nearby drivers.

### 3. Limitations & Improvements
- For very dense areas, a $3 \times 3$ cell query can expand radius outward if no matching driver is found in the immediate neighborhood.

---

## Part 4: Revision Strategy & Interview Tips
- **Connect Spatial Index to Matching:** Explain how grid cells / QuadTree / H3 reduce candidate search before applying `CabMatchingStrategy`.
- **Walk Through Driver State Reset:** Show that completing or cancelling a trip sets the driver back to `AVAILABLE` and updates their location.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you prevent multiple driver match offers from conflicting for one ride?
**Answer:** Lock the ride request/service under a mutex (or use an atomic state/lock on `RideRequest`) so only one assignment commits a driver to a ride request.

### Follow-Up 2: How do you dynamically calculate surge multipliers based on area supply/demand ratio?
**Answer:** Compute local demand vs. available supply in the area/cell and pass `(localDemand, localAvailableSupply)` into `SurgePricingStrategy::computeMultiplier()`.

### Follow-Up 3: How do you extend the design to support shared rides (e.g., carpool/pool matching)?
**Answer:** Allow a `Trip` to hold multiple rider segments with compatible pickup/dropoff directions and split/discount per-rider fares accordingly.

### Follow-Up 4: How do you handle a driver going `OFFLINE` while idle?
**Answer:** Add `setDriverStatus(driverId, status)` and skip non-`AVAILABLE` drivers during matching.

### Follow-Up 5: What if no cab is inside the $3 \times 3$ neighborhood?
**Answer:** Expand the search radius (e.g., $5 \times 5$ cells or fallback scan) before concluding no driver is nearby.

### Follow-Up 6: How do you prevent negative demand counts?
**Answer:** Clamp with `max(0, pendingDemandCount - 1)` when a request is matched or expires.

### Follow-Up 7: Why update `SpatialGridIndex` when a trip completes?
**Answer:** Because the driver's position moves to `t.getDropoff()`, so their spatial cell may have changed.

### Follow-Up 8: How do you support cancelling an `ACCEPTED` trip?
**Answer:** Add `cancelTrip(tid)` that transitions `TripStatus::CANCELLED` and sets the assigned driver back to `CabDriverStatus::AVAILABLE`.
