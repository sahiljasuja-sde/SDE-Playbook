---
title: "Q20: Design a Hotel Reservation System"
order: 1320
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q20]
---

# Q20: Design a Hotel Reservation System — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A hotel reservation system lets travelers search room availability by `(hotel_id, room_type_id, check_in_date, check_out_date)`, place temporary holds or bookings, prevent double-booking across concurrent users and OTAs/channels, and handle cancellations, modifications, and refunds reliably.

In Tier-1 interviews, Q20 tests **date-range inventory / capacity modeling (per-day room-type availability vs. overlapping interval queries)**, **concurrency control & oversell prevention (conditional updates, optimistic locking, overbooking/buffer policy)**, **distributed saga/idempotency across booking, inventory, and payment**, and **read-heavy search caching vs. strong consistency on booking**.

---

## 2. Clarifying Questions to Ask First
Before designing inventory tables and booking flows, clarify hospitality domain rules:
1. **Room Type vs. Exact Room Number:** Are users booking a **room type** (e.g., `Deluxe King` where any available room of that type on those dates works) or a specific room unit?
2. **Overbooking Policy:** Do hotels allow controlled overbooking (e.g., `+5–10%` based on historical no-show rates) or strictly `0` overbooking above `total_inventory`?
3. **Hold & Cancellation Rules:** Is there a short hold window during checkout (e.g., `10–15 minutes`), and what are cancellation/modification cutoff rules?
4. **Scale & Read/Write Mix:** How many hotels, room types, daily searches, and daily bookings do we support, and what is target search/booking latency?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a global platform hosts `100,000` hotels averaging `5` room types each (`500,000` room types) over a rolling `365`-day booking horizon:
- **Daily Inventory Rows (`(hotel_id, room_type_id, stay_date)`):** `500,000 * 365` $= 182.5\text{ million}$ rows (`~182.5M` rows/year; if `2` years forward horizon, `~365M` rows). At `~100 bytes` per row, that is `~18–36 GB`—easily sharded by `hotel_id` (or `(hotel_id, room_type_id)`) so all dates for a hotel stay co-located!
- **Search vs. Booking QPS:** Suppose `5M` searches/day (`~58` avg QPS, `~300–500` peak QPS) and `250,000` bookings/day (`~2.9` avg TPS, `~30–50` peak TPS during flash deals). Because reads far exceed writes, caching search availability with short TTLs + invalidation/recheck on booking works cleanly.

---

## 4. API Design & Data Model

### Core REST APIs
- **Search Availability:** `GET /v1/hotels/search?city=BLR&check_in=2027-01-10&check_out=2027-01-13&guests=2&rooms=1`
- **Create Reservation:** `POST /v1/reservations`
  - Headers: `Idempotency-Key: <uuid>`
  - Request: `{"user_id": "u_88", "hotel_id": "h_101", "room_type_id": "rt_king", "check_in": "2027-01-10", "check_out": "2027-01-13", "rooms_count": 1}`
  - Response (`201 Created` / `409 Conflict`): `{"reservation_id": "res_7701", "status": "CONFIRMED", "total_amount": ...}`.
- **Cancel Reservation:** `POST /v1/reservations/{reservation_id}/cancel` (`Idempotency-Key`).

### Core Data Models
- **Daily Room-Type Inventory (`room_type_daily_inventory`):**
  - Composite PK: `(hotel_id, room_type_id, stay_date)` (where `stay_date` covers `[check_in, check_out)`—e.g., Jan 10–13 means nights of Jan 10, Jan 11, Jan 12).
  - Columns: `total_capacity`, `booked_count`, `held_count`, `version`.
- **Reservations (`reservations`):** `reservation_id` (`PK`), `idempotency_key` (unique), `user_id`, `hotel_id`, `room_type_id`, `check_in`, `check_out`, `rooms_count`, `status` (`HELD`, `CONFIRMED`, `CANCELLED`, `EXPIRED`), `created_at`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Traveler / OTA Client] ---> [API Gateway + Rate Limiter]
                                 |---> [Search Service] -> [Availability Cache / Search Index]
                                 +---> [Reservation & Saga Service]
                                          |-- Atomic multi-day capacity check & increment
                                          |-- Payment charge / refund (idempotent)
                                          +-- Outbox / Event Stream -> Cache invalidation & Alerts
```

### Real-World Examples & Industry Patterns
- **Pre-Materialized Daily Inventory Rows (`[check_in, check_out)` Half-Open Nights):** Instead of expensive overlapping-interval locking across arbitrary date ranges on a single row, materializing `(hotel_id, room_type_id, stay_date)` per night lets a stay from `Jan 10` to `Jan 13` atomically decrement/increment the `3` night rows (`Jan 10, 11, 12`) within a transaction/conditional check.
- **Saga Pattern for Booking + Payment:** Reserve room nights atomically -> charge payment idempotently -> confirm booking; if payment fails or times out, release the reserved room nights via compensation.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Model Nightly Capacity Cleanly:** *"I'll represent availability per `(hotel_id, room_type_id, stay_date)` for half-open night intervals `[check_in, check_out)` and shard by `hotel_id` so multi-night checks/updates for a hotel stay local."*
2. **Prevent Double-Booking Atomically:** *"During booking, I'll check and increment `booked_count` (or `held_count`) atomically across all nights in the stay range under idempotency keys—rejecting if any single night would exceed capacity."*
3. **Combine Fast Search Cache with Authoritative Booking:** *"Search can use cached/indexed availability with short TTLs, while booking always validates live capacity and coordinates payment via a saga with compensating release on failure."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent double-booking when two users book overlapping dates for the last room?
Treat each night `stay_date` in `[check_in, check_out)` as a capacity counter (`booked_count + held_count + rooms_count <= total_capacity`). Within a transaction or atomic conditional update across the requested `stay_date`s, increment `booked_count` (or `held_count`) only if **every** night in the stay has enough remaining capacity; if any night lacks capacity, abort/roll back so no partial multi-night booking occurs.

### Follow-Up 2: Why use half-open date intervals `[check_in, check_out)`?
A guest checking in on `Jan 10` and checking out on `Jan 13` occupies the room on the nights of `Jan 10`, `Jan 11`, and `Jan 12`—and a new guest can check in on `Jan 13` on that same day without overlap conflict. Half-open ranges `[start, end)` avoid off-by-one boundary bugs.

### Follow-Up 3: How do you handle cancellations and payment failures cleanly?
Use a **Saga** with idempotency keys: if payment fails after placing a hold/reservation, release the incremented room counts on each affected `stay_date` and mark the reservation `CANCELLED`; if a confirmed guest cancels, decrement `booked_count` (subject to policy rules) and trigger an idempotent refund.

<!-- HLD_CODE_TAB -->

# Q20: C++17 LLD Implementation & Interview Follow-Ups — Hotel Reservation System

## 1. LLD Design Overview
This C++17 implementation models a core **Hotel Room-Type Nightly Inventory, Atomic Multi-Night Booking, Cancellation & Saga Compensation Engine** with:
- **Per-`(hotelId, roomTypeId, dayIndex)` Nightly Capacity Tracking** (`capacity`, `bookedCount`) using half-open night ranges `[checkInDay, checkOutDay)`.
- **Atomic All-Nights Booking & Compensation** (`bookStay`, `cancelReservation`) with `Idempotency-Key` deduplication and payment-failure rollback.

---

## 2. Complete C++17 Code (`hotel_reservation_system_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <tuple>
#include <unordered_map>
#include <vector>

using namespace std;

enum class BookingStatus { CONFIRMED, CANCELLED, FAILED_PAYMENT, NO_AVAILABILITY };

struct NightSlot {
    int capacity = 0;
    int booked = 0;
};

struct Reservation {
    string reservationId;
    string idempotencyKey;
    string hotelId;
    string roomTypeId;
    int checkInDay;  // inclusive day index
    int checkOutDay; // exclusive day index -> nights [checkInDay, checkOutDay - 1]
    int roomsCount;
    BookingStatus status;
};

class HotelReservationEngine {
private:
    mutable mutex mtx;
    uint64_t seq = 3000;

    // key: hotelId + "#" + roomTypeId + "#" + to_string(day)
    unordered_map<string, NightSlot> nightlyInventory;
    unordered_map<string, Reservation> reservations;
    unordered_map<string, string> idemToResId;

    static string slotKey(const string& hotelId, const string& roomTypeId, int day) {
        return hotelId + "#" + roomTypeId + "#" + to_string(day);
    }

public:
    // Configures capacity for half-open day range [startDay, endDay)
    void configureRange(const string& hotelId, const string& roomTypeId,
                        int startDay, int endDay, int capacity) {
        lock_guard<mutex> lk(mtx);
        for (int d = startDay; d < endDay; ++d) {
            nightlyInventory[slotKey(hotelId, roomTypeId, d)].capacity = capacity;
        }
    }

    int minAvailableInRange(const string& hotelId, const string& roomTypeId,
                            int checkInDay, int checkOutDay) const {
        lock_guard<mutex> lk(mtx);
        if (checkOutDay <= checkInDay) return 0;
        int minAvail = 1e9;
        for (int d = checkInDay; d < checkOutDay; ++d) {
            auto it = nightlyInventory.find(slotKey(hotelId, roomTypeId, d));
            if (it == nightlyInventory.end()) return 0;
            int avail = it->second.capacity - it->second.booked;
            if (avail < minAvail) minAvail = avail;
        }
        return (minAvail == 1e9) ? 0 : minAvail;
    }

    // Books rooms across [checkInDay, checkOutDay); if paymentFails=true, compensates back to 0
    Reservation bookStay(const string& idemKey,
                         const string& hotelId,
                         const string& roomTypeId,
                         int checkInDay,
                         int checkOutDay,
                         int roomsCount,
                         bool paymentFails = false) {
        lock_guard<mutex> lk(mtx);
        auto idIt = idemToResId.find(idemKey);
        if (idIt != idemToResId.end()) {
            return reservations.at(idIt->second);
        }

        string rid = "res_" + to_string(++seq);
        Reservation r{rid, idemKey, hotelId, roomTypeId, checkInDay, checkOutDay,
                      roomsCount, BookingStatus::CONFIRMED};

        if (roomsCount <= 0 || checkOutDay <= checkInDay) {
            r.status = BookingStatus::NO_AVAILABILITY;
            reservations[rid] = r;
            idemToResId[idemKey] = rid;
            return r;
        }

        // 1. Check capacity across every night in [checkInDay, checkOutDay)
        for (int d = checkInDay; d < checkOutDay; ++d) {
            auto it = nightlyInventory.find(slotKey(hotelId, roomTypeId, d));
            if (it == nightlyInventory.end() ||
                (it->second.capacity - it->second.booked) < roomsCount) {
                r.status = BookingStatus::NO_AVAILABILITY;
                reservations[rid] = r;
                idemToResId[idemKey] = rid;
                return r;
            }
        }

        // 2. Reserve rooms across all nights
        for (int d = checkInDay; d < checkOutDay; ++d) {
            nightlyInventory[slotKey(hotelId, roomTypeId, d)].booked += roomsCount;
        }

        // 3. Simulate payment step; if failed, compensate by releasing booked nights
        if (paymentFails) {
            for (int d = checkInDay; d < checkOutDay; ++d) {
                nightlyInventory[slotKey(hotelId, roomTypeId, d)].booked -= roomsCount;
            }
            r.status = BookingStatus::FAILED_PAYMENT;
        }

        reservations[rid] = r;
        idemToResId[idemKey] = rid;
        return r;
    }

    bool cancelReservation(const string& reservationId) {
        lock_guard<mutex> lk(mtx);
        auto it = reservations.find(reservationId);
        if (it == reservations.end()) return false;
        Reservation& r = it->second;
        if (r.status == BookingStatus::CANCELLED) return true; // Idempotent
        if (r.status != BookingStatus::CONFIRMED) return false;

        for (int d = r.checkInDay; d < r.checkOutDay; ++d) {
            NightSlot& slot = nightlyInventory[slotKey(r.hotelId, r.roomTypeId, d)];
            slot.booked = max(0, slot.booked - r.roomsCount);
        }
        r.status = BookingStatus::CANCELLED;
        return true;
    }
};

int main() {
    HotelReservationEngine engine;
    // Days 10..15 (5 nights: 10,11,12,13,14), 2 rooms available per night
    engine.configureRange("htl_1", "rt_deluxe", 10, 15, 2);

    // Guest 1 books days [10, 13) (nights 10, 11, 12), 2 rooms -> all 2 rooms used on nights 10..12
    auto g1 = engine.bookStay("b1", "htl_1", "rt_deluxe", 10, 13, 2, false);
    // Guest 2 tries [12, 14) for 1 room -> night 12 has 0 available -> rejected!
    auto g2 = engine.bookStay("b2", "htl_1", "rt_deluxe", 12, 14, 1, false);
    // Guest 2 tries [13, 15) for 1 room -> nights 13, 14 have 2 available -> succeeds!
    auto g3 = engine.bookStay("b3", "htl_1", "rt_deluxe", 13, 15, 1, false);

    cout << "g1=" << (g1.status == BookingStatus::CONFIRMED ? "CONFIRMED" : "FAIL")
         << " | g2(overlap night 12)=" << (g2.status == BookingStatus::NO_AVAILABILITY ? "NO_AVAIL" : "OTHER")
         << " | g3(days 13..15)=" << (g3.status == BookingStatus::CONFIRMED ? "CONFIRMED" : "FAIL") << "\n";

    // Guest 1 cancels -> nights 10..12 open up again!
    engine.cancelReservation(g1.reservationId);
    cout << "Avail for [10, 13) after g1 cancel: "
         << engine.minAvailableInRange("htl_1", "rt_deluxe", 10, 13) << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread hotel_reservation_system_lld.cpp -o hotel_reservation_system_lld
./hotel_reservation_system_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Two-Pass Check-Then-Reserve in `bookStay`:** First verifies every night `d` in `[checkInDay, checkOutDay)` has `capacity - booked >= roomsCount` before incrementing `booked` on any night, preventing partial multi-night allocations.
- **Payment Rollback Compensation:** When `paymentFails == true`, decrements `booked` across `[checkInDay, checkOutDay)` and records `FAILED_PAYMENT`.

### Implementation-Focused Follow-Ups
1. **In `bookStay`, why check all nights before incrementing any night instead of incrementing inside a single loop and rolling back on failure?**
   - Checking upfront avoids mutating earlier nights when a later night in the range is already full, keeping the failure path clean and predictable.
2. **How do you support temporary cart/checkout holds before payment completes?**
   - Add a `held` counter per `NightSlot` with a hold expiration time (similar to Q15/Q19), move `held -> booked` on payment success, and release `held` if payment times out or fails.
3. **Why shard `nightlyInventory` by `hotelId` rather than `day`?**
   - A single reservation spans multiple days for **one** hotel; sharding by `hotelId` keeps all nights for a hotel on the same shard so multi-night checks/updates stay local.
