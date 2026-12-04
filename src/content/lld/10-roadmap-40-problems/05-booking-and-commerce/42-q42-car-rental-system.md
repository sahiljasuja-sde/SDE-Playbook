---
title: "Q42: Car Rental System"
order: 2142
difficulty: Medium
tags: [lld, cpp, car-rental, booking, inventory, concurrency]
subsection: "LLD - Booking and Commerce"
---

# Q42: Car Rental System

Design a rental service that searches a fleet, reserves a vehicle for a time interval, starts and completes rentals, and calculates charges. The central invariant is that one vehicle cannot have overlapping active reservations.

## Requirements

1. Track branches and vehicles by type, location, registration, and availability.
2. Search a branch for vehicles available over a requested interval.
3. Reserve, pick up, return, and cancel a booking.
4. Calculate rental charges and support late-return or damage fees as explicit extensions.
5. Prevent concurrent requests from booking the same vehicle for overlapping periods.

Clarify whether pickup and return must use the same branch and whether intervals are date-based or timestamp-based.

## Core model

| Type | Responsibility |
| --- | --- |
| `Branch` | Owns fleet-location and service-area information |
| `Vehicle` | Holds identity, category, branch, and maintenance/availability state |
| `Reservation` | Stores vehicle, customer, interval, and lifecycle state |
| `RentalSystem` | Searches inventory and coordinates booking operations |
| `PricingStrategy` | Calculates base, duration, and optional one-way fees |
| `PaymentProcessor` | Authorizes and settles charges through an external boundary |

Example reservation lifecycle:

```text
CONFIRMED -> ACTIVE -> COMPLETED
     \          \
      \          -> CANCELLED (only when policy allows)
       -> CANCELLED
```

## Availability and concurrency

For half-open intervals `[start, end)`, two reservations overlap when:

```text
first.start < second.end && second.start < first.end
```

Half-open intervals allow one rental to end exactly when the next begins. Validate `start < end`, then check overlapping reservations while holding a per-vehicle lock or performing an equivalent atomic database operation. A search result is advisory; availability must be revalidated when the reservation is committed.

## Edge cases and follow-ups

- Simultaneous bookings for one vehicle and interval.
- Cancellation, no-show, and expiration of an unpaid reservation hold.
- Vehicle maintenance or damage during a future reservation.
- Late return and turnaround/cleaning buffers.
- Cross-branch drop-off, relocation cost, and fleet-location updates.
- Idempotent payment and booking requests when a client retries after a timeout.

