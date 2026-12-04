---
title: "Q19: Movie Ticket Booking (BookMyShow)"
order: 2119
difficulty: Hard
tags: [lld, cpp, state-pattern, seat-locking, strategy-pattern, concurrency, bookmyshow]
subsection: "LLD - Booking and Commerce"
---

# Q19: Movie Ticket Booking (BookMyShow)

A **Movie Ticket Booking System** models theaters, screens, shows, and per-show seat states (`AVAILABLE`, `LOCKED`/`HELD`, `RESERVED`/`BOOKED`), prevents concurrent double-locks with atomic multi-seat locking and TTL hold expiration, and supports pluggable `PricingStrategy` (e.g., base vs. surge/fill-rate pricing).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a movie ticket booking platform managing theaters, screens, shows, temporary seat locks, concurrent booking races, pricing strategies, and payment sessions.

### 2. Basic Requirements
1. Represent `Cinema`/`Theater`, `Screen`/`Hall`, `Seat` (`SILVER`, `GOLD`, `VIP`), `Movie`, and `Show`.
2. Track per-show seat states (`AVAILABLE`, `LOCKED`, `RESERVED`) so static seat layouts are shared across shows while occupancy is per-show.
3. Lock multiple seats atomically (`lockSeats`) so concurrent users never partially lock overlapping seats.
4. Expire stale locks automatically once `nowSec >= lockExpiresAtSec` (`TTL` hold timeout).
5. Support pluggable `PricingStrategy` (base tier pricing vs. surge/occupancy-based pricing).
6. Confirm a payment session (`confirmBooking`) to move locked seats to `RESERVED`, or release locks on cancellation/timeout.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Seat` & `ShowSeat` | Static seat metadata (`seatId`, `SeatType`) paired with per-show state (`AVAILABLE`, `LOCKED`, `RESERVED`), holder ID, and `expiresAtSec` |
| `PricingStrategy` | Interface computing seat price from `SeatType` and show occupancy/surge context |
| `BasePricingStrategy` & `SurgePricingStrategy` | Concrete pricing strategies |
| `Show` | Holds `showId`, `movie`, `screen`, per-show seats, and `PricingStrategy` |
| `BookingSession` | Tracks `bookingId`, `showId`, `userId`, `seatIds`, `totalCents`, `expiresAtSec`, and status |
| `BookMyShowService` | Coordinates shows, sessions, TTL lock expiry, atomic seat locking, and payment confirmation under mutex |

### 4. Concepts from Your Roadmap
- **Seat State Machine & Pessimistic Locking:** Mutex-protected atomic two-phase seat locking prevents race conditions between concurrent users.
- **Expiration Timers / TTL:** Expired holds release seats back to `AVAILABLE` when `nowSec >= expiresAtSec`.
- **Strategy Pattern:** `PricingStrategy` computes prices without hardcoding surge/tier formulas in `Show`.

### 5. Your First Task (Before Coding)
1. Why must seat lock/booking state be stored per `Show` rather than on the physical `Seat` object?
2. If User A locks `{"B1", "B2"}` and User B tries `{"B2", "B3"}` while the lock is active, what should happen?
3. How should `SurgePricingStrategy` adjust seat price as show occupancy rises?
4. What happens if a user attempts to confirm payment *after* their hold TTL has expired?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Per-Show Seat Locking & Pricing Design

```text
BookMyShowService (mutex)
 ├── shows[showId]
 │     ├── ShowSeat[seatId]: AVAILABLE ──(lockSeats)──► LOCKED (TTL) ──(confirm)──► RESERVED
 │     └── PricingStrategy: BasePricingStrategy / SurgePricingStrategy
 └── sessions[bookingId]: BookingSession (HELD / CONFIRMED / EXPIRED / CANCELLED)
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

enum class SeatType {
    SILVER,
    GOLD,
    VIP
};

enum class SeatState {
    AVAILABLE,
    LOCKED,
    RESERVED
};

enum class SessionState {
    LOCKED,
    CONFIRMED,
    CANCELLED,
    EXPIRED
};

struct Seat {
    string seatId;
    SeatType type;
};

struct ShowSeat {
    Seat seat;
    SeatState state = SeatState::AVAILABLE;
    string lockedByUser;
    long long lockExpiresAtSec = 0;
};

struct BookingSession {
    string bookingId;
    string showId;
    string userId;
    vector<string> seatIds;
    long long totalCents;
    long long expiresAtSec;
    SessionState state;
};

// ---------- Strategy Pattern for Seat Pricing ----------

class PricingStrategy {
public:
    virtual long long priceCents(SeatType type, double occupancyRatio) const = 0;
    virtual ~PricingStrategy() = default;
};

class BasePricingStrategy : public PricingStrategy {
public:
    long long priceCents(SeatType type, double) const override {
        switch (type) {
            case SeatType::SILVER: return 20000; // Rs. 200
            case SeatType::GOLD:   return 35000; // Rs. 350
            case SeatType::VIP:    return 60000; // Rs. 600
        }
        return 20000;
    }
};

class SurgePricingStrategy : public PricingStrategy {
private:
    unique_ptr<PricingStrategy> base;
    double surgeMultiplier;

public:
    SurgePricingStrategy(unique_ptr<PricingStrategy> baseStrat, double multiplier = 1.25)
        : base(move(baseStrat)), surgeMultiplier(max(1.0, multiplier)) {}

    long long priceCents(SeatType type, double occupancyRatio) const override {
        long long raw = base->priceCents(type, occupancyRatio);
        if (occupancyRatio >= 0.70) {
            return static_cast<long long>(raw * surgeMultiplier);
        }
        return raw;
    }
};

// ---------- Show & Service ----------

class Show {
private:
    string showId;
    string movieTitle;
    string cinemaName;
    unordered_map<string, ShowSeat> seats;
    unique_ptr<PricingStrategy> pricing;

public:
    Show(string id, string movie, string cinema, unique_ptr<PricingStrategy> strat)
        : showId(move(id)), movieTitle(move(movie)), cinemaName(move(cinema)), pricing(move(strat)) {}

    const string& getShowId() const { return showId; }
    void setPricingStrategy(unique_ptr<PricingStrategy> strat) { pricing = move(strat); }

    void addSeat(const Seat& s) {
        seats[s.seatId] = ShowSeat{s, SeatState::AVAILABLE, "", 0};
    }

    ShowSeat* findSeat(const string& seatId) {
        auto it = seats.find(seatId);
        return (it != seats.end()) ? &it->second : nullptr;
    }

    double occupancyRatio() const {
        if (seats.empty()) return 0.0;
        size_t occupied = 0;
        for (const auto& [_, ss] : seats) {
            if (ss.state == SeatState::LOCKED || ss.state == SeatState::RESERVED) {
                ++occupied;
            }
        }
        return static_cast<double>(occupied) / static_cast<double>(seats.size());
    }

    long long quoteSeatCents(SeatType t) const {
        return pricing ? pricing->priceCents(t, occupancyRatio()) : 20000;
    }
};

class BookMyShowService {
private:
    unordered_map<string, Show> shows;
    unordered_map<string, BookingSession> sessions;
    mutable mutex svcMutex;
    int sessionSeq = 0;
    const long long lockTtlSec = 600; // 10-minute lock TTL

    void releaseExpiredLocksLocked(Show& show, long long nowSec) {
        for (auto& [sid, sess] : sessions) {
            if (sess.showId == show.getShowId() &&
                sess.state == SessionState::LOCKED &&
                nowSec >= sess.expiresAtSec) {
                for (const auto& seatId : sess.seatIds) {
                    ShowSeat* ss = show.findSeat(seatId);
                    if (ss && ss->state == SeatState::LOCKED && ss->lockedByUser == sess.userId) {
                        ss->state = SeatState::AVAILABLE;
                        ss->lockedByUser.clear();
                        ss->lockExpiresAtSec = 0;
                    }
                }
                sess.state = SessionState::EXPIRED;
            }
        }
    }

public:
    void addShow(Show s) {
        lock_guard<mutex> lk(svcMutex);
        string id = s.getShowId();
        shows.emplace(id, move(s));
    }

    string lockSeats(const string& showId, const string& userId,
                     const vector<string>& seatIds, long long nowSec) {
        lock_guard<mutex> lk(svcMutex);
        auto it = shows.find(showId);
        if (it == shows.end() || seatIds.empty()) return "";

        Show& show = it->second;
        releaseExpiredLocksLocked(show, nowSec);

        // Phase 1: Atomic availability check across all requested seats
        vector<ShowSeat*> targets;
        targets.reserve(seatIds.size());
        long long total = 0;
        for (const auto& sid : seatIds) {
            ShowSeat* ss = show.findSeat(sid);
            if (!ss || ss->state != SeatState::AVAILABLE) {
                cout << "[Lock Denied] Seat " << sid << " unavailable for " << userId << "\n";
                return "";
            }
            targets.push_back(ss);
            total += show.quoteSeatCents(ss->seat.type);
        }

        // Phase 2: Lock all seats under mutex
        long long expiry = nowSec + lockTtlSec;
        for (ShowSeat* ss : targets) {
            ss->state = SeatState::LOCKED;
            ss->lockedByUser = userId;
            ss->lockExpiresAtSec = expiry;
        }

        string bId = "SES-" + to_string(++sessionSeq);
        sessions[bId] = BookingSession{bId, showId, userId, seatIds, total, expiry, SessionState::LOCKED};
        cout << "[Locked] " << bId << " for " << userId << " | Total=" << total
             << " cents (expires at t=" << expiry << ")\n";
        return bId;
    }

    bool confirmPayment(const string& bookingId, const string& userId, long long nowSec) {
        lock_guard<mutex> lk(svcMutex);
        auto sIt = sessions.find(bookingId);
        if (sIt == sessions.end()) return false;
        BookingSession& sess = sIt->second;
        if (sess.userId != userId || sess.state != SessionState::LOCKED) return false;

        Show& show = shows.at(sess.showId);
        if (nowSec >= sess.expiresAtSec) {
            releaseExpiredLocksLocked(show, nowSec);
            cout << "[Payment Failed] Session " << bookingId << " expired.\n";
            return false;
        }

        for (const auto& seatId : sess.seatIds) {
            ShowSeat* ss = show.findSeat(seatId);
            if (!ss || ss->state != SeatState::LOCKED || ss->lockedByUser != userId) {
                return false;
            }
            ss->state = SeatState::RESERVED;
            ss->lockExpiresAtSec = 0;
        }
        sess.state = SessionState::CONFIRMED;
        cout << "[Confirmed] " << bookingId << " -> seats RESERVED.\n";
        return true;
    }
};

// ---------- Demo ----------

int main() {
    Show sh("SHW-1", "Interstellar", "PVR Whitefield",
            make_unique<SurgePricingStrategy>(make_unique<BasePricingStrategy>(), 1.25));
    sh.addSeat(Seat{"A1", SeatType::GOLD});
    sh.addSeat(Seat{"A2", SeatType::GOLD});
    sh.addSeat(Seat{"A3", SeatType::GOLD});

    BookMyShowService svc;
    svc.addShow(move(sh));

    string ses1 = svc.lockSeats("SHW-1", "U1", {"A1", "A2"}, 100);
    svc.lockSeats("SHW-1", "U2", {"A2", "A3"}, 105); // Fails because A2 is locked
    svc.confirmPayment(ses1, "U1", 120);
    return 0;
}
```

**Output:**
```text
[Locked] SES-1 for U1 | Total=70000 cents (expires at t=700)
[Lock Denied] Seat A2 unavailable for U2
[Confirmed] SES-1 -> seats RESERVED.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Atomic Two-Phase Locking & TTL Expiry
`lockSeats()` first verifies that every seat in `seatIds` is `AVAILABLE` (after expiring stale holds where `nowSec >= expiresAtSec`), and only then transitions all of them to `LOCKED` under `svcMutex`.

### 2. Complexity Table
Let $K$ be requested seats and $S$ be total booking sessions:
- `lockSeats()`: **$O(K + S)$** (can drop the $S$ scan using a min-heap keyed by `expiresAtSec`).
- `confirmPayment()`: **$O(K)$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight All-or-Nothing Seat Locking:** Explain why partial locks frustrate users and risk deadlocks/inconsistent state.
- **Connect Single-Process Mutex to Distributed Locks:** Note how in a multi-node system you'd use distributed locks/TTL keys or DB row/version locks.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you prevent two users from locking the same seat simultaneously?
**Answer:** Serialize `lockSeats()` under a mutex (`svcMutex`) and validate all seats in Phase 1 before mutating any seat to `LOCKED` in Phase 2 (or use distributed lock/SQL conditional update in multi-instance setups).

### Follow-Up 2: How do you automatically release locked seats if payment times out after 10 mins?
**Answer:** Store `expiresAtSec` (`nowSec + lockTtlSec`) on the session/seat lock and release expired `LOCKED` seats when `nowSec >= expiresAtSec` (or via a scheduled expiry timer/heap).

### Follow-Up 3: How do you support dynamic surge pricing based on seat location and fill rate?
**Answer:** Inject a `PricingStrategy` (`BasePricingStrategy` / `SurgePricingStrategy`) that takes `SeatType` and `occupancyRatio` (or seat tier/row) to compute the price.

### Follow-Up 4: How do you support cancelling a `CONFIRMED` booking?
**Answer:** Add `cancelBooking(bookingId, userId)` that verifies `sess.state == SessionState::CONFIRMED`, sets seats back to `SeatState::AVAILABLE`, and sets `sess.state = SessionState::CANCELLED`.

### Follow-Up 5: What if a user passes duplicate seat IDs in a single `lockSeats` call?
**Answer:** Check membership in a `unordered_set<string> seen` during Phase 1 so duplicate IDs in one request are rejected cleanly.

### Follow-Up 6: How do you prevent a slow payment gateway from holding a lock indefinitely?
**Answer:** Enforce `nowSec < sess.expiresAtSec` inside `confirmPayment()` so expired locks cannot be confirmed late.

### Follow-Up 7: How do you support multiple shows per movie across theaters?
**Answer:** Maintain a `Theater` -> `Screen` hierarchy and index `showId -> Show` in `BookMyShowService`.

### Follow-Up 8: How do you send booking confirmation notifications?
**Answer:** Notify registered `BookingObserver` listeners once `confirmPayment()` transitions the session to `CONFIRMED`.
