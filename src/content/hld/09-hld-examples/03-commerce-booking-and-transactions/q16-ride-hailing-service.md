---
title: "Q16: Design a Ride-Hailing Service (Uber / Lyft)"
order: 1316
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q16]
---

# Q16: Design a Ride-Hailing Service (Uber / Lyft) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A ride-hailing backend ingests real-time GPS location updates from active drivers (e.g., `1M` active drivers pinging every `4` seconds $\approx 250,000$ location updates/sec), indexes spatial availability, matches riders to nearby available drivers in real time (`< 2` seconds), manages trip lifecycle state, and computes dynamic surge pricing.

In Tier-1 interviews (Uber, Google, Meta), Q16 tests **geospatial indexing (Geohash, Quadtrees, or Uber H3 hexagonal cells) vs. 2D B-Tree/lat-long queries**, **high-throughput streaming location ingestion & ephemeral spatial state**, **atomic driver-rider offer locking / Compare-And-Swap (CAS)** so two riders don't steal the same driver simultaneously, and **dynamic supply/demand surge calculation**.

---

## 2. Clarifying Questions to Ask First
Before designing geospatial indexes and matching flows, clarify trip and pricing scope:
1. **Matching & Latency Target:** What is the target rider-to-driver matching SLA (`< 2s`), and are offers sequential (one driver at a time) or parallel (top-N nearby drivers with first-accept lock)?
2. **Historical Trajectory vs. Live Location:** Do we need full historical GPS breadcrumb trajectories stored for replay/safety/billing, or primarily live/recent driver coordinates?
3. **Trip Features:** Are multi-stop rides, upfront vs. metered ETA/fare calculation, or driver cancellation/re-matching in scope?
4. **Surge Granularity:** How frequently should surge multipliers update (`30s–60s` windows) and at what spatial granularity (e.g., H3 resolution cell)?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `1M` active drivers sending location updates every `4` seconds:
- **Location Update Write QPS:** `1,000,000 / 4 s` $= 250,000\text{ location pings/sec}$ (`~400,000–500,000` peak pings/sec during rush hour/rain).
- **Hot Spatial State:** `1M` drivers $\times \sim 150\text{ bytes}$ live state (`driver_id`, `lat`, `lon`, `h3_cell`, `status` [`AVAILABLE`, `ON_TRIP`, `OFFLINE`], `updated_at`) $\approx 150\text{ MB}$ of core live state (or `~1–2 GB` with metadata/indexes)—easily fitting in distributed memory/spatial shards if partitioned cleanly, whereas naive per-ping relational `UPDATE`s on 1M rows every 4s would thrash locks and WALs.
- **Trajectory / Historical Log:** `250,000` pings/sec $\times 86,400\text{ s} \times 100\text{ bytes}$ $\approx 2.16\text{ TB/day}$ if every ping is persisted to append/cold/analytical storage (whereas live matching only needs the latest position).

---

## 4. API Design & Data Model

### Core REST / WebSocket APIs
- **Driver Location Ping (Stream / HTTP / WS):** `POST /v1/drivers/{driver_id}/location` (`{"lat": 12.9716, "lon": 77.5946, "heading": 90, "status": "AVAILABLE", "ts": 1733150000}`).
- **Request Ride:** `POST /v1/rides` (`Idempotency-Key`, `{"rider_id": "r_12", "pickup": {"lat": ..., "lon": ...}, "dropoff": {"lat": ..., "lon": ...}, "product_type": "UBERX"}`) $\rightarrow$ `201 Created` (`{"ride_id": "rd_501", "status": "MATCHING", "surge_multiplier": 1.3}`).
- **Driver Respond to Offer:** `POST /v1/rides/{ride_id}/respond` (`{"driver_id": "d_88", "accepted": true}`).

### Data Model
- **Live Driver Spatial Index (`driver_locations` in Redis Geo / Spatial Shard / H3 Map):** Keyed by `h3_cell` (or spatial bucket) + `driver_id`, storing `(lat, lon, status, last_seen_ts, active_offer_ride_id)`.
- **Trips / Rides (`rides`):** `ride_id` (`PK`), `rider_id`, `driver_id`, `state` (`REQUESTED`, `MATCHING`, `DRIVER_ASSIGNED`, `PICKED_UP`, `COMPLETED`, `CANCELLED`), `surge_multiplier`, `pickup_lat`, `pickup_lon`, `dropoff_lat`, `dropoff_lon`, `version`.
- **Surge Cells (`surge_metrics`):** `(h3_res7_cell, window_end_ts) -> {available_drivers, ride_requests, multiplier}`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Drivers (1M)] --(Location ping every 4s)--> [Location Ingestion Service]
                                                |-- (1) Update Live Spatial Index (H3 / Geo)
                                                +-- (2) Stream to Kafka -> Surge Aggregator & Trip Log

[Rider] --(POST /v1/rides)--> [Ride & Matching Service]
                                 |-- (1) Query nearby AVAILABLE drivers (H3 k-ring / Geo radius)
                                 |-- (2) Atomic CAS / Lock driver state (AVAILABLE -> OFFERED)
                                 |-- (3) Push offer to driver; if declined/timeout -> next candidate
                                 +-- (4) Persist Trip State Machine -> Push updates to Rider & Driver
```

### Real-World Examples & Industry Patterns
- **Uber H3 Hexagonal Spatial Index:** Discretizes 2D earth coordinates into hierarchical hexagonal cells (`h3_index`). Unlike rectangular grids or Geohash edge artifacts, hexagons have uniform neighbor distance (`k-ring` neighbors), making "find available drivers within `R` km" a fast cell + neighboring-cell lookup.
- **Atomic Driver Assignment Lock (CAS):** If two riders match simultaneously, only one may transition `driver.status` from `AVAILABLE` to `OFFERED/ASSIGNED` via an atomic Compare-And-Swap / Lua script / conditional DB write.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate High-Frequency Location Pings from Transactional Trips:** *"250,000 location updates/sec shouldn't contend on heavy transactional trip rows; I'll ingest pings into an in-memory/sharded spatial index (H3/geohash) and stream events to Kafka for surge and analytics."*
2. **Use Spatial Cells + Atomic Assignment Locks:** *"To match in `< 2s`, I'll query available drivers in the rider's H3 cell and immediate neighbor ring, rank by ETA/distance, and acquire an atomic CAS lock on the driver so two riders can't double-book the same driver."*
3. **Keep Trip State Explicit & Resilient:** *"Rides move through a strict state machine (`REQUESTED -> MATCHING -> DRIVER_ASSIGNED -> PICKED_UP -> COMPLETED/CANCELLED`) with timeouts/re-matching if a driver doesn't accept or cancels."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Why is a standard B-Tree DB index inadequate for fast geospatial radius queries?
A standard 1D B-Tree indexes a single column (`lat` OR `lon`), not a 2D geographic neighborhood: filtering `lat BETWEEN a AND b` still leaves a wide longitude band (or vice versa), requiring costly post-filtering or bounding-box scans that degrade under `250k` writes/sec. **Geohash**, **Quadtrees**, or **Uber H3** map 2D coordinates into spatial cells/prefixes so nearby points share cell IDs or neighboring cells, turning radius/proximity search into fast cell/prefix lookups.

### Follow-Up 2: How do you prevent assigning the same driver to two nearby riders simultaneously?
Use an **atomic state transition (Compare-And-Swap / Redis Lua script / conditional update)** on the driver's assignment lock: transition `driver_id` from `AVAILABLE` to `LOCKED_FOR_OFFER:{ride_id}` with a short TTL (e.g., `15s`). If Rider A's CAS succeeds and Rider B's CAS sees `status != AVAILABLE`, Rider B immediately skips that driver and tries the next candidate without ever double-assigning.

### Follow-Up 3: How do you compute dynamic surge pricing safely without oscillation?
In each spatial cell (e.g., H3 cell), streaming workers compute supply (`available_drivers`) vs. demand (`incoming_ride_requests`) over rolling windows, apply a smooth multiplier formula (clamped to min/max bounds), and publish updates periodically (e.g., every `30–60s`) with smoothing/hysteresis so prices don't flicker wildly every second.

<!-- HLD_CODE_TAB -->

# Q16: C++17 LLD Implementation & Interview Follow-Ups — Ride-Hailing Service

## 1. LLD Design Overview
This C++17 implementation models a core **Driver Location Index, Proximity Matching with Atomic Driver CAS Lock, Trip State Machine & Surge Calculator** with:
- **Live Driver Location & Status Registry** (`updateLocation`) with Haversine/Euclidean-style distance filtering and stale heartbeat check.
- **Atomic Driver Lock (`tryAcquireDriverLock` / `releaseDriverLock`)** preventing two simultaneous ride requests from claiming the same driver.
- **Ride Lifecycle & Cell Surge Multiplier Calculation** (`requestRide`, `acceptRide`, `completeRide`, `computeSurgeMultiplier`).

---

## 2. Complete C++17 Code (`ride_hailing_matching_lld.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class DriverStatus { OFFLINE, AVAILABLE, OFFERED, ON_TRIP };
enum class RideStatus { REQUESTED, MATCHING, DRIVER_ASSIGNED, PICKED_UP, COMPLETED, CANCELLED };

struct DriverInfo {
    string driverId;
    double lat = 0.0;
    double lon = 0.0;
    string cellId; // e.g. H3 / grid cell
    DriverStatus status = DriverStatus::OFFLINE;
    long long lastPingSec = 0;
    string lockedForRideId;
};

struct RideRecord {
    string rideId;
    string riderId;
    string assignedDriverId;
    double pickupLat;
    double pickupLon;
    string cellId;
    double surgeMultiplier = 1.0;
    RideStatus status = RideStatus::REQUESTED;
};

class RideHailingEngine {
private:
    mutable mutex mtx;
    uint64_t rideSeq = 5000;
    long long stalePingSec = 15;

    unordered_map<string, DriverInfo> drivers;
    unordered_map<string, RideRecord> rides;
    // cellId -> recent demand counter for surge estimation
    unordered_map<string, int> cellDemandCount;

    // Approximate distance in km for small lat/lon deltas
    static double approxKm(double lat1, double lon1, double lat2, double lon2) {
        constexpr double kmPerDegLat = 111.0;
        double avgLatRad = ((lat1 + lat2) * 0.5) * (3.14159265358979323846 / 180.0);
        double kmPerDegLon = 111.0 * cos(avgLatRad);
        double dLat = (lat2 - lat1) * kmPerDegLat;
        double dLon = (lon2 - lon1) * kmPerDegLon;
        return sqrt(dLat * dLat + dLon * dLon);
    }

    double computeSurgeLocked(const string& cellId) const {
        int availableInCell = 0;
        for (const auto& [_, d] : drivers) {
            if (d.cellId == cellId && d.status == DriverStatus::AVAILABLE) {
                ++availableInCell;
            }
        }
        int demand = cellDemandCount.count(cellId) ? cellDemandCount.at(cellId) : 0;
        if (availableInCell <= 0) return demand > 0 ? 2.0 : 1.0;
        double ratio = static_cast<double>(demand) / static_cast<double>(availableInCell);
        double raw = 1.0 + max(0.0, (ratio - 1.0) * 0.5);
        return min(3.0, max(1.0, raw));
    }

public:
    void updateDriverLocation(const string& driverId, double lat, double lon,
                             const string& cellId, DriverStatus desiredStatus, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto& d = drivers[driverId];
        d.driverId = driverId;
        d.lat = lat;
        d.lon = lon;
        d.cellId = cellId;
        d.lastPingSec = nowSec;
        // Do not overwrite OFFERED/ON_TRIP via a routine ping
        if (d.status != DriverStatus::OFFERED && d.status != DriverStatus::ON_TRIP) {
            d.status = desiredStatus;
        }
    }

    // Requests a ride, finds nearest AVAILABLE driver, and atomically locks them via CAS-style check
    optional<RideRecord> requestRide(const string& riderId, double pickupLat, double pickupLon,
                                   const string& cellId, double maxRadiusKm, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        cellDemandCount[cellId] += 1;
        double surge = computeSurgeLocked(cellId);

        string bestDriverId;
        double bestDist = maxRadiusKm + 1.0;

        for (const auto& [did, d] : drivers) {
            if (d.status != DriverStatus::AVAILABLE) continue;
            if ((nowSec - d.lastPingSec) > stalePingSec) continue;
            double dist = approxKm(pickupLat, pickupLon, d.lat, d.lon);
            if (dist <= maxRadiusKm && dist < bestDist) {
                bestDist = dist;
                bestDriverId = did;
            }
        }

        string rid = "ride_" + to_string(++rideSeq);
        RideRecord rec{rid, riderId, "", pickupLat, pickupLon, cellId, surge, RideStatus::MATCHING};

        if (!bestDriverId.empty()) {
            // Atomic CAS-style transition: AVAILABLE -> OFFERED
            DriverInfo& chosen = drivers.at(bestDriverId);
            if (chosen.status == DriverStatus::AVAILABLE) {
                chosen.status = DriverStatus::OFFERED;
                chosen.lockedForRideId = rid;
                rec.assignedDriverId = bestDriverId;
                rec.status = RideStatus::DRIVER_ASSIGNED;
            }
        }

        rides[rid] = rec;
        return rec;
    }

    // If driver declines or offer times out, release lock so another ride can claim driver
    bool declineOrTimeoutOffer(const string& rideId, const string& driverId) {
        lock_guard<mutex> lk(mtx);
        auto rIt = rides.find(rideId);
        auto dIt = drivers.find(driverId);
        if (rIt == rides.end() || dIt == drivers.end()) return false;

        if (dIt->second.status == DriverStatus::OFFERED &&
            dIt->second.lockedForRideId == rideId) {
            dIt->second.status = DriverStatus::AVAILABLE;
            dIt->second.lockedForRideId.clear();
            rIt->second.assignedDriverId.clear();
            rIt->second.status = RideStatus::MATCHING;
            return true;
        }
        return false;
    }

    bool startTrip(const string& rideId, const string& driverId) {
        lock_guard<mutex> lk(mtx);
        auto rIt = rides.find(rideId);
        auto dIt = drivers.find(driverId);
        if (rIt == rides.end() || dIt == drivers.end()) return false;
        if (rIt->second.assignedDriverId != driverId) return false;

        dIt->second.status = DriverStatus::ON_TRIP;
        rIt->second.status = RideStatus::PICKED_UP;
        return true;
    }

    bool completeTrip(const string& rideId, const string& driverId) {
        lock_guard<mutex> lk(mtx);
        auto rIt = rides.find(rideId);
        auto dIt = drivers.find(driverId);
        if (rIt == rides.end() || dIt == drivers.end()) return false;

        rIt->second.status = RideStatus::COMPLETED;
        dIt->second.status = DriverStatus::AVAILABLE;
        dIt->second.lockedForRideId.clear();
        return true;
    }
};

int main() {
    RideHailingEngine engine;
    engine.updateDriverLocation("drv_1", 12.9716, 77.5946, "h3_8961892c33fffff",
                                 DriverStatus::AVAILABLE, 1000);
    engine.updateDriverLocation("drv_2", 12.9750, 77.6000, "h3_8961892c33fffff",
                                 DriverStatus::AVAILABLE, 1000);

    // Rider 1 gets nearest driver drv_1 (locked as OFFERED)
    auto ride1 = engine.requestRide("rider_1", 12.9718, 77.5948, "h3_8961892c33fffff", 5.0, 1002);
    // Rider 2 requests right away -> drv_1 is already OFFERED, so Rider 2 gets drv_2!
    auto ride2 = engine.requestRide("rider_2", 12.9719, 77.5949, "h3_8961892c33fffff", 5.0, 1003);

    cout << "Ride 1 driver=" << ride1->assignedDriverId << " surge=" << ride1->surgeMultiplier << "\n";
    cout << "Ride 2 driver=" << ride2->assignedDriverId << " surge=" << ride2->surgeMultiplier << "\n";

    engine.startTrip(ride1->rideId, ride1->assignedDriverId);
    engine.completeTrip(ride1->rideId, ride1->assignedDriverId);
    cout << "Ride 1 completed and drv_1 returned to AVAILABLE\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread ride_hailing_matching_lld.cpp -o ride_hailing_matching_lld
./ride_hailing_matching_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Stale Ping Guard (`(nowSec - d.lastPingSec) > stalePingSec`):** Prevents matching a driver whose app lost network connectivity and stopped pinging.
- **Offer Lock & Release (`lockedForRideId` + `declineOrTimeoutOffer`):** Ensures only one ride holds an offer lock on a driver at a time and frees the driver cleanly if declined or timed out.

### Implementation-Focused Follow-Ups
1. **In `requestRide`, iterating over `drivers` (`O(D)`) works for a small demo, but how do you make proximity lookup fast for `1M` drivers?**
   - Bucket or index drivers by spatial cell (`cellId` / H3 cell) and search only the target cell and its immediate neighboring ring (`k-ring`), reducing candidate checks from all `1M` drivers to a handful of nearby drivers.
2. **Why does `updateDriverLocation` avoid setting `d.status = desiredStatus` when `d.status` is `OFFERED` or `ON_TRIP`?**
   - Prevents a delayed/out-of-order background GPS ping from accidentally flipping an active or offered driver back to `AVAILABLE` mid-assignment.
3. **What happens if a driver accepts a ride offer right after the offer timeout expired on the server?**
   - The server checks whether `lockedForRideId` still belongs to `rideId` and is still `OFFERED`; if expired and reassigned elsewhere, the late acceptance is rejected gracefully and re-matching proceeds.
