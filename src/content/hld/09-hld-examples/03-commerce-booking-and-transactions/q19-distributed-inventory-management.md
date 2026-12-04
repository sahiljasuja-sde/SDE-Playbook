---
title: "Q19: Design a Distributed Inventory Management System"
order: 1319
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q19]
---

# Q19: Design a Distributed Inventory Management System — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed inventory management system tracks stock across warehouses, fulfillment centers, and virtual channels/SKUs (`available`, `reserved`, `committed/sold`, `damaged/in-transit`), handles high-concurrency reservations and checkouts without overselling, and syncs accurate stock views to storefronts and order workflows.

In Tier-1 interviews, Q19 tests **oversell prevention under contention (atomic conditional writes / optimistic concurrency / sharded or queued stock)**, **reservation leases & TTL expiry**, **multi-warehouse / multi-channel allocation & consistency vs. availability trade-offs**, and **idempotent ledger/state transitions**[cite: 27, 28, 32].

---

## 2. Clarifying Questions to Ask First
Before designing stock allocation and consistency guarantees, clarify inventory rules:
1. **Granularity & Warehouses:** Is inventory tracked globally per `sku_id`, per `(sku_id, warehouse_id)`, or both with a routing policy?
2. **Oversell Tolerance:** Must stock never go below `0` on guaranteed checkout, or is temporary backorder/estimated-restock allowed on specific SKUs?
3. **Hold / Reservation TTL:** How long does a cart or checkout hold reserve stock before expiring and returning units to `available`?
4. **Read vs. Write Hotspots:** Are browse/product pages reading cached stock estimates while checkout/order placement performs strict conditional decrements?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `10M` SKUs across `50` warehouses (`500M` `(sku_id, warehouse_id)` pairs), `20,000` product-page stock reads/sec (`~80k` peak), and `1,000` inventory reserve/commit/release mutations/sec (`~10,000` peak during major flash sales):
- **Hot-Key Contention Math:** If `5,000` requests/sec hit a single hot `(sku_id, warehouse_id)` row, serialized row locks on one node can queue up—so hot SKUs benefit from **fast conditional updates, bounded reservation queues/tokens, or split/sharded stock buckets** where safe.
- **State Footprint:** `500M` `(sku_id, warehouse_id)` rows $\times \sim 120\text{ bytes}$ $\approx 60\text{ GB}$ of active inventory state—easily shardable across a modest cluster of transactional/KV nodes.

---

## 4. API Design & Data Model

### Core REST / gRPC APIs
- **Query Stock:** `GET /v1/inventory/{sku_id}?warehouse_id={wh_id}` $\rightarrow$ `200 OK` (`{"sku_id": "SKU_1", "available": 42, "reserved": 8}`).
- **Reserve Stock (Hold):** `POST /v1/inventory/reservations`
  - Headers: `Idempotency-Key: <uuid>`
  - Request: `{"order_or_cart_id": "chk_55", "sku_id": "SKU_1", "warehouse_id": "wh_blr_1", "qty": 2, "ttl_sec": 600}`
  - Response (`200 OK` / `409 Conflict`): `{"reservation_id": "res_901", "expires_at": "..."}`.
- **Commit / Release Reservation:** `POST /v1/inventory/reservations/{reservation_id}/commit` or `/release`.

### Core Data Models
- **Inventory Balance (`inventory_items`):** Composite PK `(sku_id, warehouse_id)`, `available_qty`, `reserved_qty`, `committed_qty`, `version`.
- **Reservations (`inventory_reservations`):** `reservation_id` (`PK`), `idempotency_key` (unique), `sku_id`, `warehouse_id`, `qty`, `state` (`ACTIVE`, `COMMITTED`, `RELEASED`, `EXPIRED`), `expires_at`.
- **Inventory Movement Log (`inventory_movements`):** Append-only audit log of `RESERVE`, `COMMIT`, `RELEASE`, `EXPIRE`, `RESTOCK` for debugging and auditability.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Product / Browse Tier] ---> [Stock Read Cache (Redis, short TTL)] <---(Async Stock Events)--- [Inventory Service]
                                                                                                   |
[Order / Checkout Saga] --(Reserve / Commit / Release + Idempotency-Key)------------------------> [Transactional DB / KV]
                                                                                                   |
[Expiry Reaper / Delayed Queue] --(Expire past-TTL ACTIVE reservations -> restore available_qty)----+
```

### Real-World Examples & Industry Patterns
- **Read-Through Cache for Browsing + Authoritative Conditional Writes for Checkout:** Product pages can tolerate slightly stale cached stock counts (`1–5s`), whereas actual `RESERVE` / `COMMIT` mutations must check and update authoritative stock atomically so two checkouts never claim the last unit.
- **Explicit Reservation State Machine (`ACTIVE -> COMMITTED | RELEASED | EXPIRED`):** Decouples holding stock during payment from permanently selling it, ensuring abandoned checkouts automatically return units to `available_qty`.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Read Estimates from Authoritative Mutations:** *"I'll serve high-QPS browse stock checks from a short-TTL cache, while routing all reservations, commits, and releases through atomic conditional writes against the authoritative inventory store."*
2. **Prevent Overselling & Stale Holds:** *"Reservations require an `Idempotency-Key`, check `available_qty >= qty` atomically, and carry an `expires_at` timestamp so expired holds return stock to `available_qty`."*
3. **Keep Auditability & Recovery Clear:** *"Every balance change records an idempotent movement event so retries are safe and stock discrepancies can be audited cleanly."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent race conditions when two concurrent requests reserve the last remaining units?
Use **atomic conditional updates** (e.g., `UPDATE inventory_items SET available_qty = available_qty - :qty, reserved_qty = reserved_qty + :qty, version = version + 1 WHERE sku_id = :sku AND warehouse_id = :wh AND available_qty >= :qty`) or an atomic single-key CAS/Lua operation. Because the availability check and decrement happen as one atomic operation, only requests seeing `available_qty >= :qty` succeed; competing requests see insufficient stock and fail cleanly without going negative.

### Follow-Up 2: What happens if a service crashes right after committing a reservation or releasing stock?
- **Client/Caller Retries:** Because `RESERVE`, `COMMIT`, and `RELEASE` are keyed by `Idempotency-Key` (or `reservation_id` state transitions), retrying a timed-out request is a safe no-op that returns the already-recorded outcome rather than double-decrementing or double-releasing stock.
- **Expired Holds:** A background expiry sweeper / delayed job transitions `ACTIVE` reservations past `expires_at` to `EXPIRED` and moves `qty` from `reserved_qty` back to `available_qty` idempotently.

### Follow-Up 3: How do you handle multi-warehouse fulfillment when one warehouse runs out?
Query or route across candidate warehouses (e.g., closest fulfillment center first) and reserve from warehouses that have sufficient `available_qty`—either fulfilling from a single warehouse when possible or splitting/allocating across warehouses according to fulfillment policy.

<!-- HLD_CODE_TAB -->

# Q19: C++17 LLD Implementation & Interview Follow-Ups — Distributed Inventory Management

## 1. LLD Design Overview
This C++17 implementation models a core **Multi-Warehouse Inventory Reservation, TTL Expiry, Commit & Release Engine** with:
- **Per-`(skuId, warehouseId)` Stock Buckets** (`availableQty`, `reservedQty`, `committedQty`) and **Restock** support.
- **Idempotent Reservation with TTL** (`reserveStock`) that expires stale `ACTIVE` reservations automatically before checking stock.
- **Idempotent Commit & Release** (`commitReservation`, `releaseReservation`) with movement audit history.

---

## 2. Complete C++17 Code (`distributed_inventory_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class ReservationState { ACTIVE, COMMITTED, RELEASED, EXPIRED };

struct StockBucket {
    int availableQty = 0;
    int reservedQty = 0;
    int committedQty = 0;
};

struct Reservation {
    string reservationId;
    string idempotencyKey;
    string skuId;
    string warehouseId;
    int qty;
    long long expiresAtSec;
    ReservationState state = ReservationState::ACTIVE;
};

struct MovementLog {
    string reservationId;
    string skuId;
    string warehouseId;
    string action; // RESERVE, COMMIT, RELEASE, EXPIRE, RESTOCK
    int qty;
    long long tsSec;
};

class DistributedInventoryEngine {
private:
    mutable mutex mtx;
    uint64_t seq = 2000;

    // key: warehouseId + "#" + skuId
    unordered_map<string, StockBucket> buckets;
    unordered_map<string, Reservation> reservations;
    unordered_map<string, string> idemToResId;
    vector<MovementLog> movements;

    static string bucketKey(const string& warehouseId, const string& skuId) {
        return warehouseId + "#" + skuId;
    }

    void expireStaleLocked(long long nowSec) {
        for (auto& [rid, r] : reservations) {
            if (r.state == ReservationState::ACTIVE && nowSec >= r.expiresAtSec) {
                r.state = ReservationState::EXPIRED;
                StockBucket& b = buckets[bucketKey(r.warehouseId, r.skuId)];
                int moveQty = min(r.qty, b.reservedQty);
                b.reservedQty -= moveQty;
                b.availableQty += moveQty;
                movements.push_back(MovementLog{rid, r.skuId, r.warehouseId, "EXPIRE", moveQty, nowSec});
            }
        }
    }

public:
    void restock(const string& warehouseId, const string& skuId, int addQty, long long nowSec) {
        if (addQty <= 0) return;
        lock_guard<mutex> lk(mtx);
        expireStaleLocked(nowSec);
        buckets[bucketKey(warehouseId, skuId)].availableQty += addQty;
        movements.push_back(MovementLog{"", skuId, warehouseId, "RESTOCK", addQty, nowSec});
    }

    optional<Reservation> reserve(const string& idemKey,
                                  const string& warehouseId,
                                  const string& skuId,
                                  int qty,
                                  long long nowSec,
                                  long long ttlSec = 600) {
        if (qty <= 0) return nullopt;
        lock_guard<mutex> lk(mtx);
        expireStaleLocked(nowSec);

        auto idIt = idemToResId.find(idemKey);
        if (idIt != idemToResId.end()) {
            return reservations.at(idIt->second);
        }

        StockBucket& b = buckets[bucketKey(warehouseId, skuId)];
        if (b.availableQty < qty) {
            return nullopt; // Insufficient available stock
        }

        b.availableQty -= qty;
        b.reservedQty += qty;

        string rid = "res_" + to_string(++seq);
        Reservation r{rid, idemKey, skuId, warehouseId, qty, nowSec + ttlSec, ReservationState::ACTIVE};
        reservations[rid] = r;
        idemToResId[idemKey] = rid;
        movements.push_back(MovementLog{rid, skuId, warehouseId, "RESERVE", qty, nowSec});
        return r;
    }

    bool commit(const string& reservationId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        expireStaleLocked(nowSec);

        auto it = reservations.find(reservationId);
        if (it == reservations.end()) return false;
        Reservation& r = it->second;

        if (r.state == ReservationState::COMMITTED) return true; // Idempotent
        if (r.state != ReservationState::ACTIVE) return false;

        StockBucket& b = buckets[bucketKey(r.warehouseId, r.skuId)];
        b.reservedQty -= r.qty;
        b.committedQty += r.qty;
        r.state = ReservationState::COMMITTED;
        movements.push_back(MovementLog{r.reservationId, r.skuId, r.warehouseId, "COMMIT", r.qty, nowSec});
        return true;
    }

    bool release(const string& reservationId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        expireStaleLocked(nowSec);

        auto it = reservations.find(reservationId);
        if (it == reservations.end()) return false;
        Reservation& r = it->second;

        if (r.state == ReservationState::RELEASED || r.state == ReservationState::EXPIRED) {
            return true; // Idempotent
        }
        if (r.state != ReservationState::ACTIVE) return false;

        StockBucket& b = buckets[bucketKey(r.warehouseId, r.skuId)];
        b.reservedQty -= r.qty;
        b.availableQty += r.qty;
        r.state = ReservationState::RELEASED;
        movements.push_back(MovementLog{r.reservationId, r.skuId, r.warehouseId, "RELEASE", r.qty, nowSec});
        return true;
    }

    StockBucket getBucket(const string& warehouseId, const string& skuId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        expireStaleLocked(nowSec);
        return buckets[bucketKey(warehouseId, skuId)];
    }

    size_t movementCount() const {
        lock_guard<mutex> lk(mtx);
        return movements.size();
    }
};

int main() {
    DistributedInventoryEngine inv;
    inv.restock("wh_blr", "SKU_10", 5, 100);

    // Reserve 3 units with 60s TTL (expires at t=160); retry same idempotencyKey -> no extra hold
    auto r1 = inv.reserve("inv_idem_1", "wh_blr", "SKU_10", 3, 100, 60);
    auto r1Retry = inv.reserve("inv_idem_1", "wh_blr", "SKU_10", 3, 101, 60);
    cout << "Reserved=" << r1->reservationId << " (retry=" << r1Retry->reservationId << ")\n";

    // Another user tries to reserve 3 units at t=105 -> only 2 available -> fails
    auto r2Fail = inv.reserve("inv_idem_2", "wh_blr", "SKU_10", 3, 105, 60);
    cout << "Concurrent reserve of 3 when only 2 free -> " << (r2Fail.has_value() ? "OK" : "REJECTED") << "\n";

    // At t=160, first reservation expires -> 3 units return to available!
    auto bAt160 = inv.getBucket("wh_blr", "SKU_10", 160);
    cout << "At t=160 after TTL -> avail=" << bAt160.availableQty
         << " reserved=" << bAt160.reservedQty << " committed=" << bAt160.committedQty << "\n";

    // Reserve 4 units and commit
    auto r3 = inv.reserve("inv_idem_3", "wh_blr", "SKU_10", 4, 161, 60);
    inv.commit(r3->reservationId, 165);
    auto bFinal = inv.getBucket("wh_blr", "SKU_10", 165);
    cout << "After commit of 4 -> avail=" << bFinal.availableQty
         << " reserved=" << bFinal.reservedQty << " committed=" << bFinal.committedQty
         << " | movements=" << inv.movementCount() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_inventory_lld.cpp -o distributed_inventory_lld
./distributed_inventory_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Idempotent `commit` & `release`:** If a reservation is already `COMMITTED`, `commit()` returns `true` without double-committing; if already `RELEASED` or `EXPIRED`, `release()` returns `true` without double-incrementing `availableQty`.
- **Automatic Expiry Before Mutations (`expireStaleLocked`):** Ensures expired holds are reclaimed before evaluating new reservations or commits.

### Implementation-Focused Follow-Ups
1. **Why use `min(r.qty, b.reservedQty)` inside `expireStaleLocked` when restoring `reservedQty` to `availableQty`?**
   - Defensive guard so a bug or manual adjustment can never drive `b.reservedQty` negative.
2. **In a distributed multi-node system, why wouldn't a global scan over `reservations` in `expireStaleLocked` scale to millions of holds?**
   - Scanning all reservations on every request is `O(R)`; instead, index active reservations by `expires_at` bucket/sorted set or use a delayed queue/TTL event per reservation so only due expirations are processed.
3. **Why track `availableQty`, `reservedQty`, and `committedQty` separately instead of a single `stock` integer?**
   - Separating them makes in-flight checkout holds vs. confirmed sales explicit, prevents overselling during checkout windows, and supports accurate accounting and refunds.
