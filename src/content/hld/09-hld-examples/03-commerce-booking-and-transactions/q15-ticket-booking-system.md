---
title: "Q15: Design a Ticket Booking System (Ticketmaster)"
order: 1315
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q15]
---

# Q15: Design a Ticket Booking System (Ticketmaster) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A high-demand ticket booking system enables users to browse events/seat maps, reserve seats temporarily (e.g., for `10` minutes while completing payment), and purchase confirmed tickets under extreme concurrency—such as `100,000` users competing for `10,000` seats simultaneously—with **zero double-booking**.

In Tier-1 interviews (Uber, Google, Apple), Q15 tests **strict mutual exclusion / concurrency control on seats (atomic DB constraints / optimistic locking vs. distributed locks/Lua)**, **temporary seat holds & automatic TTL expiration/release**, **virtual waiting rooms / fair queueing to absorb flash spikes**, and **payment callback idempotency & saga cleanup**.

---

## 2. Clarifying Questions to Ask First
Before designing seat locking and waiting rooms, clarify booking rules:
1. **Seat Selection vs. General Admission:** Are users selecting exact numbered seats (`Section A, Row 4, Seat 12`) or general-admission / tier buckets (`VIP x 2`)?
2. **Hold Window & Limits:** How long is the temporary reservation hold (e.g., `10 minutes`), and what is the max tickets per user/order?
3. **Double-Booking Guarantee:** Must double-booking be strictly impossible (`0` conflicts), and what happens if payment succeeds right as the 10-minute hold expires?
4. **Flash Spike Traffic:** Do we expect `100k+` concurrent users at ticket drop time, and should excess traffic enter a virtual waiting room/queue?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `100,000` concurrent users vying for `10,000` seats at drop time:
- **Contention & Hot-Spot Math:** `100,000` users hitting a single `event_id` within seconds can generate `20,000–50,000+` hold/check requests/sec. If all `100,000` requests hit a single un-queued DB transaction pool simultaneously, connection pools saturate and p99 latency spikes—making a **virtual waiting room** or **rate/admission gate** plus **fine-grained per-seat state** essential.
- **Seat Map Memory & Storage:** Even a large stadium of `100,000` seats at `~200 bytes` per seat state row is only `~20 MB` of hot state—meaning **correctness and contention control** matter far more than raw storage size.

---

## 4. API Design & Data Model

### Core REST APIs
- **Enter Queue / Get Seat Map:** `POST /api/v1/events/{event_id}/queue-token` and `GET /api/v1/events/{event_id}/seats` (cached/ETagged seat availability snapshot).
- **Hold Seats (Temporary Lock):** `POST /api/v1/events/{event_id}/holds`
  - Headers: `Idempotency-Key: <uuid>`
  - Request: `{"user_id": "u_77", "seat_ids": ["S-101", "S-102"]}`
  - Response (`201 Created` or `409 Conflict`): `{"hold_id": "h_551", "expires_at": "...", "seat_ids": ["S-101", "S-102"]}`.
- **Confirm Booking (Post-Payment):** `POST /api/v1/holds/{hold_id}/confirm` (`{"payment_intent_id": "pi_99"}`).

### Data Model
- **Seats Table (`seats`):**
  - Composite PK: `(event_id, seat_id)`
  - Columns: `section`, `row_label`, `seat_num`, `status` (`AVAILABLE`, `HELD`, `BOOKED`), `hold_id`, `held_by_user_id`, `hold_expires_at`, `version` (for optimistic concurrency).
- **Holds / Bookings (`booking_holds`, `bookings`):** `hold_id` (`PK`), `event_id`, `user_id`, `seat_ids[]`, `status` (`ACTIVE`, `EXPIRED`, `CONFIRMED`, `CANCELLED`), `expires_at`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[100k Users] ---> [CDN (Static Seat Map / Assets)]
               +---> [Virtual Waiting Room / Admission Gate] (throttles burst into booking tier)
                        |
                        v
               [Booking & Hold Service]
                 |-- Atomic Seat Hold (DB conditional/optimistic lock + Redis hold/TTL)
                 |-- Payment Service (idempotent charge)
                 +-- Hold Expiry Reaper / Delayed Queue (releases expired HELD -> AVAILABLE)
```

### Real-World Examples & Industry Patterns
- **Virtual Waiting Room (Queue-it / Ticketmaster-style drops):** Instead of letting `100,000` users stampede the booking database at `12:00:00 PM`, admissions are paced through a waiting room with issued pass tokens—keeping database/lock throughput predictable and fair.
- **Database Conditional Updates + Hold TTL:** Even when using Redis for fast hold tracking or distributed locks, the **authoritative seat state in the transactional DB** (`status = 'AVAILABLE'` $\rightarrow$ `'HELD'` with `hold_expires_at`) guarantees no two users ever hold or book the same seat permanently.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Absorb Spikes & Enforce Strict Seat Ownership:** *"I'll put a virtual waiting room ahead of high-demand drops to smooth traffic, and enforce atomic state transitions (`AVAILABLE -> HELD` with `expires_at`) on `(event_id, seat_id)` so two users can never claim the same seat."*
2. **Release Abandoned Holds Reliably:** *"Each hold has an explicit `hold_expires_at` timestamp; if the user doesn't pay in 10 minutes, background expiration/delayed jobs release the seats back to `AVAILABLE`."*
3. **Handle Race Conditions at Payment/Expiry:** *"If payment arrives right as a hold expires, the confirmation step atomically verifies the hold is still `ACTIVE` and un-expired—refunding/re-holding safely if the window already passed."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you ensure two users clicking the exact same seat at the exact same millisecond don't both get it?
Use **atomic conditional state transitions** backed by database row/version checks or Redis atomic scripts:
- **DB Conditional / Optimistic Locking:** `UPDATE seats SET status = 'HELD', held_by_user_id = :uid, hold_expires_at = :exp, version = version + 1 WHERE event_id = :eid AND seat_id = :sid AND (status = 'AVAILABLE' OR (status = 'HELD' AND hold_expires_at <= :now))`. Only **one** concurrent transaction affects `1` row; the other gets `0` rows updated and receives `409 Conflict`.
- **Redis Atomic Lua / SETNX with TTL:** Can acquire short-lived fast locks/holds in a single round-trip, always paired with authoritative DB state checks on final booking commit so a Redis failover never causes double-booking.

### Follow-Up 2: How do you automatically release held seats if a user abandons payment after 10 minutes?
Combine **two** mechanisms:
1. **Time-bounded `hold_expires_at`:** Any read/hold/confirm check treats `status == 'HELD' AND now >= hold_expires_at` as expired (`AVAILABLE` again).
2. **Active Delayed Queue / Expiration Sweeper:** Schedule a delayed message (or Redis keyspace/TTL/sweep job) for `hold_expires_at` that transitions expired `HELD` seats back to `AVAILABLE` and publishes seat-map updates so other users see freed seats promptly.

### Follow-Up 3: What if a user selects 4 seats and 3 succeed while 1 is already taken?
Make multi-seat hold **atomic (all-or-nothing)** within a transaction/batch: either all `4` seats transition to `HELD` together, or none are held and the user is shown which seat collided so they don't end up with partial/split seats.

<!-- HLD_CODE_TAB -->

# Q15: C++17 LLD Implementation & Interview Follow-Ups — Ticket Booking System

## 1. LLD Design Overview
This C++17 implementation models a core **All-or-Nothing Seat Hold, TTL Expiration & Booking Confirmation Engine** with:
- **Atomic All-or-Nothing Seat Hold (`holdSeats`)** that checks all requested seats first (treating expired holds as available) and locks them with `holdExpiresAtSec`.
- **Automatic Expired-Hold Release (`releaseExpiredHolds`)** that transitions expired `HELD` seats back to `AVAILABLE`.
- **Safe Booking Confirmation (`confirmBooking`)** that verifies `holdId` is still `ACTIVE` and unexpired (`nowSec < holdExpiresAtSec`) before marking seats `BOOKED`.

---

## 2. Complete C++17 Code (`ticket_booking_system_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class SeatStatus { AVAILABLE, HELD, BOOKED };
enum class HoldStatus { ACTIVE, CONFIRMED, EXPIRED };

struct SeatState {
    string seatId;
    SeatStatus status = SeatStatus::AVAILABLE;
    string activeHoldId;
    long long holdExpiresAtSec = 0;
};

struct BookingHold {
    string holdId;
    string userId;
    vector<string> seatIds;
    long long expiresAtSec;
    HoldStatus status = HoldStatus::ACTIVE;
};

class TicketBookingService {
private:
    mutable mutex mtx;
    uint64_t holdSeq = 100;
    unordered_map<string, SeatState> seats;
    unordered_map<string, BookingHold> holds;

    void releaseExpiredHoldsLocked(long long nowSec) {
        for (auto& [hid, h] : holds) {
            if (h.status == HoldStatus::ACTIVE && nowSec >= h.expiresAtSec) {
                h.status = HoldStatus::EXPIRED;
                for (const auto& sid : h.seatIds) {
                    auto& st = seats[sid];
                    if (st.status == SeatStatus::HELD && st.activeHoldId == hid) {
                        st.status = SeatStatus::AVAILABLE;
                        st.activeHoldId.clear();
                        st.holdExpiresAtSec = 0;
                    }
                }
            }
        }
    }

public:
    void addSeats(const vector<string>& seatIds) {
        lock_guard<mutex> lk(mtx);
        for (const auto& sid : seatIds) {
            seats[sid] = SeatState{sid, SeatStatus::AVAILABLE, "", 0};
        }
    }

    // All-or-nothing hold for holdDurationSec (default 600s = 10 minutes)
    optional<string> holdSeats(const string& userId,
                               const vector<string>& seatIds,
                               long long nowSec,
                               long long holdDurationSec = 600) {
        lock_guard<mutex> lk(mtx);
        releaseExpiredHoldsLocked(nowSec);

        if (seatIds.empty()) return nullopt;

        // 1. Verify every requested seat exists and is AVAILABLE
        for (const auto& sid : seatIds) {
            auto it = seats.find(sid);
            if (it == seats.end() || it->second.status != SeatStatus::AVAILABLE) {
                return nullopt; // Conflict: seat unavailable
            }
        }

        // 2. Atomically transition all requested seats to HELD
        string hid = "hold_" + to_string(++holdSeq);
        long long exp = nowSec + holdDurationSec;
        for (const auto& sid : seatIds) {
            seats[sid].status = SeatStatus::HELD;
            seats[sid].activeHoldId = hid;
            seats[sid].holdExpiresAtSec = exp;
        }

        holds[hid] = BookingHold{hid, userId, seatIds, exp, HoldStatus::ACTIVE};
        return hid;
    }

    bool confirmBooking(const string& holdId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        releaseExpiredHoldsLocked(nowSec);

        auto hIt = holds.find(holdId);
        if (hIt == holds.end()) return false;
        BookingHold& h = hIt->second;
        if (h.status != HoldStatus::ACTIVE || nowSec >= h.expiresAtSec) {
            h.status = HoldStatus::EXPIRED;
            return false; // Hold expired before payment confirmation
        }

        for (const auto& sid : h.seatIds) {
            SeatState& st = seats[sid];
            if (st.status != SeatStatus::HELD || st.activeHoldId != holdId) {
                return false;
            }
        }

        for (const auto& sid : h.seatIds) {
            seats[sid].status = SeatStatus::BOOKED;
            seats[sid].activeHoldId.clear();
            seats[sid].holdExpiresAtSec = 0;
        }
        h.status = HoldStatus::CONFIRMED;
        return true;
    }

    SeatStatus getSeatStatus(const string& seatId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        releaseExpiredHoldsLocked(nowSec);
        auto it = seats.find(seatId);
        return (it == seats.end()) ? SeatStatus::BOOKED : it->second.status;
    }
};

int main() {
    TicketBookingService booking;
    booking.addSeats({"A1", "A2", "A3", "A4"});

    // User 1 holds A1, A2 at t=100 for 600s (until t=700)
    auto h1 = booking.holdSeats("u_1", {"A1", "A2"}, 100, 600);
    // User 2 tries overlapping seat A2 at t=105 -> fails
    auto h2 = booking.holdSeats("u_2", {"A2", "A3"}, 105, 600);
    cout << "User 1 hold=" << h1.value_or("FAIL") << " | User 2 overlapping hold=" << h2.value_or("FAIL") << "\n";

    // After 600s (at t=700), User 1's hold expires -> User 2 can now hold A2 & A3!
    auto h2AfterExpiry = booking.holdSeats("u_2", {"A2", "A3"}, 700, 600);
    bool confirmed = booking.confirmBooking(*h2AfterExpiry, 710);
    cout << "User 2 hold after expiry=" << h2AfterExpiry.value_or("FAIL")
         << " | confirmed=" << confirmed
         << " | A2 status=" << (booking.getSeatStatus("A2", 710) == SeatStatus::BOOKED ? "BOOKED" : "OTHER") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread ticket_booking_system_lld.cpp -o ticket_booking_system_lld
./ticket_booking_system_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Two-Phase Check-Then-Mutate Under Lock (`holdSeats`):** Validates all target seats in `seatIds` before mutating any of them, preventing half-held seat sets when a collision occurs.
- **Expiration Guard in `confirmBooking`:** Calls `releaseExpiredHoldsLocked(nowSec)` and checks `nowSec >= h.expiresAtSec` so a late payment confirmation cannot book a seat whose hold has already expired.

### Implementation-Focused Follow-Ups
1. **Why must `confirmBooking` re-verify `st.status == SeatStatus::HELD && st.activeHoldId == holdId` for every seat?**
   - Guards against edge cases or bugs where a hold was invalidated/expired and another hold claimed a seat in the meantime.
2. **In `holdSeats`, what if a caller passes duplicate seat IDs like `{"A1", "A1"}`?**
   - Deduplicating `seatIds` before validation/locking avoids redundant checks or double-processing the same seat ID.
3. **How would you scale `TicketBookingService` across hundreds of events concurrently?**
   - Partition/shard seat state by `event_id` so different concerts/events don't contend on the same locks or database partitions.
