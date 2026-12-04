---
title: "Q20: Meeting Room Scheduler"
order: 2120
difficulty: Medium
tags: [lld, cpp, interval-scheduling, specification-pattern, calendar, meeting-room]
subsection: "LLD - Booking and Commerce"
---

# Q20: Meeting Room Scheduler

A **Meeting Room Scheduler** models meeting rooms (`capacity`, `location`, `amenities`), checks time-interval overlaps (`[startSec, endSec)`), filters candidate rooms using composable predicates (**Specification Pattern**), and supports recurring meetings and room scoring.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a meeting room booking system finding available rooms based on capacity, location, and equipment, handling interval conflicts and recurring bookings.

### 2. Basic Requirements
1. Represent `MeetingRoom` (`roomId`, `name`, `capacity`, `location`, `amenities`) and `TimeSlot` (`startSec`, `endSec` with `startSec < endSec`).
2. Prevent overlapping bookings on the same room (`a.startSec < b.endSec && b.startSec < a.endSec`).
3. Filter rooms by capacity, location, and equipment/amenities using composable **Specification Pattern** filters.
4. Support recurring meetings (e.g., weekly occurrences over $N$ weeks) with all-or-nothing conflict checking.
5. Support cancelling an existing booking (`cancelBooking(bookingId)`) and scoring/ranking matching rooms.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `TimeSlot` | Represents `[startSec, endSec)` and checks overlap with another `TimeSlot` |
| `MeetingRoom` | Stores room ID, capacity, location, and `unordered_set<string> amenities` |
| `RoomSpecification` | Interface (`isSatisfiedBy(const MeetingRoom&) const -> bool`) for composable room filtering |
| `CapacitySpec`, `LocationSpec`, `AmenitySpec`, `AndSpec` | Concrete specifications for filtering rooms |
| `RoomBooking` | Represents a scheduled meeting (`bookingId`, `roomId`, `TimeSlot`, `organizerId`) |
| `MeetingRoomScheduler` | Manages rooms, bookings, conflict checks, recurring slots, and room selection/cancellation |

### 4. Concepts from Your Roadmap
- **Specification Pattern:** Compose `CapacitySpec`, `LocationSpec`, and `AmenitySpec` cleanly without combinatorial subclasses.
- **Calendar Conflict & Recurrence:** Half-open intervals `[startSec, endSec)` make back-to-back meetings (`[100, 200)` and `[200, 300)`) non-overlapping while catching any real overlap.

### 5. Your First Task (Before Coding)
1. Why use half-open intervals `[startSec, endSec)` so a meeting ending at `10:00` doesn't conflict with one starting at `10:00`?
2. Write down the exact boolean overlap condition for two intervals `[s1, e1)` and `[s2, e2)`.
3. For a weekly recurring meeting of 5 occurrences, should booking succeed if Week 3 has a conflict?
4. How do we rank candidate rooms when multiple rooms satisfy capacity and equipment requirements?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Room Filtering & Booking Conflict Design

```text
MeetingRoomScheduler
 ├── rooms[roomId] ──► MeetingRoom (capacity, location, amenities)
 ├── bookingsByRoom[roomId] ──► vector<RoomBooking> (non-overlapping [startSec, endSec))
 └── RoomSpecification (CapacitySpec && LocationSpec && AmenitySpec)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct TimeSlot {
    long long startSec;
    long long endSec;

    bool isValid() const { return startSec < endSec; }

    bool overlaps(const TimeSlot& other) const {
        if (!isValid() || !other.isValid()) return true;
        return (startSec < other.endSec) && (other.startSec < endSec);
    }
};

class MeetingRoom {
private:
    string roomId;
    string name;
    size_t capacity;
    string location;
    unordered_set<string> amenities;

public:
    MeetingRoom(string id, string roomName, size_t cap, string loc, vector<string> eq = {})
        : roomId(move(id)), name(move(roomName)), capacity(cap), location(move(loc)) {
        for (const auto& e : eq) amenities.insert(e);
    }

    const string& getRoomId() const { return roomId; }
    const string& getName() const { return name; }
    size_t getCapacity() const { return capacity; }
    const string& getLocation() const { return location; }

    bool hasAmenity(const string& item) const {
        return amenities.find(item) != amenities.end();
    }
};

// ---------- Specification Pattern for Room Filtering ----------

class RoomSpecification {
public:
    virtual bool isSatisfiedBy(const MeetingRoom& room) const = 0;
    virtual ~RoomSpecification() = default;
};

class MinCapacitySpec : public RoomSpecification {
private:
    size_t minCap;

public:
    explicit MinCapacitySpec(size_t cap) : minCap(cap) {}
    bool isSatisfiedBy(const MeetingRoom& room) const override {
        return room.getCapacity() >= minCap;
    }
};

class LocationSpec : public RoomSpecification {
private:
    string loc;

public:
    explicit LocationSpec(string targetLoc) : loc(move(targetLoc)) {}
    bool isSatisfiedBy(const MeetingRoom& room) const override {
        return room.getLocation() == loc;
    }
};

class AmenitySpec : public RoomSpecification {
private:
    string amenity;

public:
    explicit AmenitySpec(string reqAmenity) : amenity(move(reqAmenity)) {}
    bool isSatisfiedBy(const MeetingRoom& room) const override {
        return room.hasAmenity(amenity);
    }
};

class AndRoomSpec : public RoomSpecification {
private:
    vector<unique_ptr<RoomSpecification>> specs;

public:
    void add(unique_ptr<RoomSpecification> s) {
        if (s) specs.push_back(move(s));
    }

    bool isSatisfiedBy(const MeetingRoom& room) const override {
        for (const auto& s : specs) {
            if (!s->isSatisfiedBy(room)) return false;
        }
        return true;
    }
};

struct RoomBooking {
    string bookingId;
    string roomId;
    string organizerId;
    TimeSlot slot;
    bool active = true;
};

// ---------- Scheduler ----------

class MeetingRoomScheduler {
private:
    unordered_map<string, MeetingRoom> rooms;
    unordered_map<string, vector<RoomBooking>> bookingsByRoom;
    int bookingSeq = 0;

    bool isRoomFreeForSlots(const string& roomId, const vector<TimeSlot>& slots) const {
        auto it = bookingsByRoom.find(roomId);
        if (it == bookingsByRoom.end()) return true;

        for (const auto& candidate : slots) {
            if (!candidate.isValid()) return false;
            for (const auto& existing : it->second) {
                if (existing.active && existing.slot.overlaps(candidate)) {
                    return false;
                }
            }
        }
        return true;
    }

public:
    void addRoom(MeetingRoom room) {
        string id = room.getRoomId();
        rooms.emplace(id, move(room));
    }

    vector<string> findAvailableRooms(const vector<TimeSlot>& slots,
                                      const RoomSpecification& spec) const {
        vector<string> matches;
        for (const auto& [id, room] : rooms) {
            if (spec.isSatisfiedBy(room) && isRoomFreeForSlots(id, slots)) {
                matches.push_back(id);
            }
        }
        return matches;
    }

    // Books single or recurring meeting (occurrences occurrences spaced by intervalSec)
    vector<string> bookRecurring(const string& roomId, const string& organizerId,
                                 TimeSlot firstSlot, int occurrences, long long intervalSec) {
        if (rooms.find(roomId) == rooms.end() || occurrences <= 0 || !firstSlot.isValid()) {
            return {};
        }

        vector<TimeSlot> allSlots;
        allSlots.reserve(occurrences);
        for (int i = 0; i < occurrences; ++i) {
            long long offset = static_cast<long long>(i) * intervalSec;
            allSlots.push_back(TimeSlot{firstSlot.startSec + offset, firstSlot.endSec + offset});
        }

        if (!isRoomFreeForSlots(roomId, allSlots)) {
            cout << "[Conflict] Room " << roomId << " unavailable for requested slot(s).\n";
            return {};
        }

        vector<string> createdIds;
        for (const auto& s : allSlots) {
            string bid = "MTG-" + to_string(++bookingSeq);
            bookingsByRoom[roomId].push_back(RoomBooking{bid, roomId, organizerId, s, true});
            createdIds.push_back(bid);
        }
        cout << "[Booked] " << createdIds.size() << " slot(s) on room " << roomId
             << " for " << organizerId << "\n";
        return createdIds;
    }

    bool cancelBooking(const string& roomId, const string& bookingId) {
        auto it = bookingsByRoom.find(roomId);
        if (it == bookingsByRoom.end()) return false;
        for (auto& b : it->second) {
            if (b.bookingId == bookingId && b.active) {
                b.active = false;
                cout << "[Cancelled] Booking " << bookingId << "\n";
                return true;
            }
        }
        return false;
    }
};

// ---------- Demo ----------

int main() {
    MeetingRoomScheduler sched;
    sched.addRoom(MeetingRoom("R1", "Kaveri", 6, "Whitefield", {"projector", "whiteboard"}));
    sched.addRoom(MeetingRoom("R2", "Cauvery", 12, "Whitefield", {"projector", "vc"}));

    AndRoomSpec filter;
    filter.add(make_unique<MinCapacitySpec>(5));
    filter.add(make_unique<LocationSpec>("Whitefield"));
    filter.add(make_unique<AmenitySpec>("projector"));

    auto avail = sched.findAvailableRooms({TimeSlot{1000, 1900}}, filter);
    cout << "Matching free rooms: " << avail.size() << "\n"; // 2

    // Book weekly for 3 weeks (every 604800s)
    auto ids = sched.bookRecurring("R1", "Sahil", TimeSlot{1000, 1900}, 3, 604800);
    // Conflict on first occurrence
    sched.bookRecurring("R1", "Saloni", TimeSlot{1500, 2200}, 1, 0);

    if (!ids.empty()) {
        sched.cancelBooking("R1", ids.front());
    }
    return 0;
}
```

**Output:**
```text
Matching free rooms: 2
[Booked] 3 slot(s) on room R1 for Sahil
[Conflict] Room R1 unavailable for requested slot(s).
[Cancelled] Booking MTG-1
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Half-Open Interval Overlap Check & All-or-Nothing Recurrence
`TimeSlot::overlaps()` uses `(startSec < other.endSec) && (other.startSec < endSec)` so adjacent slots `[1000, 1900)` and `[1900, 2500)` do not overlap. `bookRecurring()` expands all occurrences first and checks `isRoomFreeForSlots()` across every occurrence before writing any booking.

### 2. Complexity Table
Let $R$ be rooms and $B_r$ be bookings on room $r$:
- `findAvailableRooms()`: **$O(R \cdot \bar{B})$**.
- `bookRecurring()` for $K$ occurrences: **$O(K \cdot \bar{B})$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Show Composable Specifications:** Explain how `AndRoomSpec` combines arbitrary `RoomSpecification` predicates without class explosion.
- **Clarify All-or-Nothing Recurrence:** State clearly whether recurring series fail atomically on any conflict or book available occurrences.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you efficiently query available rooms among 10,000 options given start/end time?
**Answer:** Index bookings per room or globally using an **Interval Tree** or **Segment Tree** (or binary search on sorted/non-overlapping intervals) rather than linearly scanning every booking on every query.

### Follow-Up 2: How do you support recurring meetings (e.g., every Tuesday for 10 weeks)?
**Answer:** Expand the recurrence rule into concrete `TimeSlot` intervals (`firstSlot + k * intervalSec`) and validate/book them atomically (or return partial conflicts if configured).

### Follow-Up 3: How do you suggest the top 3 best matching rooms based on amenities and capacity proximity?
**Answer:** Score each matching room by how tightly its capacity fits the headcount (minimizing wasted seats) plus matched amenities, sort descending by score, and take the top 3.

### Follow-Up 4: How do you make `MeetingRoomScheduler` thread-safe?
**Answer:** Guard `rooms`, `bookingsByRoom`, and `bookingSeq` with a `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 5: How do you support an `OrRoomSpec` alongside `AndRoomSpec`?
**Answer:** Implement `OrRoomSpec : public RoomSpecification` returning `true` if *any* child specification is satisfied.

### Follow-Up 6: What if `startSec >= endSec` is passed to `TimeSlot`?
**Answer:** `TimeSlot::isValid()` returns `false`, and `overlaps()` / `bookRecurring()` reject invalid intervals safely.

### Follow-Up 7: How do you clean up cancelled bookings from memory over time?
**Answer:** Periodically compact `bookingsByRoom[roomId]` using `std::remove_if` for `!b.active && b.slot.endSec < nowSec`.

### Follow-Up 8: How do you support timezones cleanly?
**Answer:** Store timestamps in canonical UTC epoch seconds (`long long`) internally and convert to local display time only at the presentation boundary.
