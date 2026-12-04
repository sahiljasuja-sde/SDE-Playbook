---
title: "Q14: Design an E-commerce Platform (Amazon Storefront)"
order: 1314
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q14]
---

# Q14: Design an E-commerce Platform (Amazon Storefront) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
An e-commerce storefront enables product discovery/search, shopping cart management, inventory holds, checkout, order placement, and payment processing while preserving stock accuracy under normal traffic and flash-sale spikes.

In Tier-1 interviews (Amazon, Atlassian), Q14 tests **distributed transactions across decoupled services (Saga pattern vs. 2PC)**, **transactional Outbox for reliable event publishing**, **shopping cart durability & caching (Redis + durable store)**, and **inventory reservation/oversell prevention during flash sales**.

---

## 2. Clarifying Questions to Ask First
Before designing services and state machines, clarify commerce scope and scale:
1. **Flash-Sale Traffic & Concurrency:** What is normal QPS vs. peak flash-sale multiplier on hot SKUs, and can inventory go negative or be oversold?
2. **Checkout & Cart Scope:** Is guest checkout allowed, are carts persisted across sessions/devices, and do we need multi-currency/tax/shipping calculation?
3. **Order & Payment Semantics:** How long are items reserved during checkout, and are payment retries/idempotency handled at checkout?
4. **Catalog & Search:** How frequently do product prices, stock counts, and catalog attributes update in search indexes?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a retail platform handles `50M` DAU, `500,000` orders/day (`~5.8` avg orders/sec, `~200–500` orders/sec during flash bursts), and `50,000` catalog/search read QPS (`~200k` peak):
- **Read-to-Write Ratio:** Product browsing and search heavily outnumber checkout writes (`~100:1` or higher overall), while flash sales concentrate thousands of concurrent writes onto a handful of `sku_id`s.
- **Hot-SKU Contention:** If `20,000` users hit checkout for `500` units of a single flash-sale SKU within `10` seconds, locking a single database row without queueing or sharded/atomic stock holds creates lock contention and timeouts.
- **Order & Ledger Growth:** `500k` orders/day $\times 1\text{ KB}$ order + line-item payload $\approx 500\text{ MB/day}$ (`~182 GB/year` raw before analytics/audit logs).

---

## 4. API Design & Data Model

### Core REST APIs
- **Search Catalog:** `GET /api/v1/products/search?q={query}&category={cat}&page=1`
- **Update Cart Item:** `PUT /api/v1/carts/{user_id}/items` (`Idempotency-Key`, `{"sku_id": "SKU_101", "qty": 2}`)
- **Place Order (Checkout):** `POST /api/v1/orders` (`Idempotency-Key`, `{"cart_id": "c_88", "payment_method_id": "pm_12", "shipping_address_id": "addr_5"}`) $\rightarrow$ `201 Created` (`{"order_id": "ord_9001", "status": "PENDING_PAYMENT"}`).

### Data Model & Patterns
- **Orders (`orders`, `order_items`):** `order_id` (`PK`), `user_id`, `status` (`PENDING`, `INVENTORY_RESERVED`, `PAID`, `CONFIRMED`, `CANCELLED`, `FAILED`), `total_amount`, `currency`, `created_at`.
- **Inventory (`inventory`):** `sku_id` (`PK`), `available_qty`, `reserved_qty`, `version` (for optimistic concurrency / conditional updates).
- **Transactional Outbox (`outbox_events`):** `event_id` (`PK`), `aggregate_id` (`order_id`), `event_type`, `payload_json`, `published` (`BOOL`), `created_at`—written in the **same local DB transaction** as the order state change so events never get lost if the broker is momentarily down.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client] ---> [API Gateway + Auth + Rate Limiter]
                 |---> [Catalog / Search Service] -> [Elasticsearch / Search Index + Cache]
                 |---> [Cart Service] -> [Redis (fast read/write) + Durable Store (DynamoDB/DB)]
                 +---> [Order & Saga Orchestrator]
                          |-- (1) Reserve Inventory (conditional update / hold)
                          |-- (2) Authorize / Charge Payment (idempotent)
                          |-- (3) Confirm Order (or Compensate: Release Inventory / Refund)
                          +-- [Transactional Outbox] -> [Kafka] -> [Notifications / Fulfillment]
```

### Real-World Examples & Industry Patterns
- **Saga Pattern vs. Two-Phase Commit (2PC):** Across independent microservices (Order, Inventory, Payment, Shipping), holding distributed 2PC locks across network hops hurts availability and latency. The **Saga pattern** executes local transactions step-by-step and runs **compensating actions** (e.g., releasing reserved stock or refunding payment) if a later step fails.
- **Transactional Outbox Pattern:** Writing to the database and publishing to Kafka as two separate network calls can fail halfway; inserting an event into an `outbox` table inside the same DB transaction and relaying it asynchronously guarantees at-least-once event delivery.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Decouple High-Read Browse from Transactional Checkout:** *"I'll serve product search/browsing via search indexes and caches, keep shopping carts fast in Redis backed by durable storage, and isolate order/inventory/payment state transitions."*
2. **Use Sagas + Outbox Instead of Blocking 2PC:** *"Rather than distributed 2PC locks across services, I'll coordinate checkout via a Saga with compensating rollbacks on failure and use the Transactional Outbox pattern to publish domain events reliably."*
3. **Protect Stock Under Flash Sales:** *"I'll guard inventory decrements with atomic conditional updates/reservations and short-lived checkout holds with TTL expiration so abandoned checkouts release stock automatically."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle distributed transactions across Cart, Payment, and Inventory without 2PC locking?
Use the **Saga pattern** (orchestrated by an Order/Checkout state machine or choreographed via events):
1. Create order in `PENDING` state and reserve inventory (`available_qty -= qty`, `reserved_qty += qty` via atomic/conditional check).
2. Charge payment using an `Idempotency-Key`.
3. If payment succeeds, commit `reserved_qty` to sold/fulfilled and mark order `CONFIRMED`. If payment fails or times out, execute **compensating transactions**: release the inventory hold (`reserved_qty -= qty`, `available_qty += qty`) and mark order `CANCELLED`.

### Follow-Up 2: How do you prevent users from losing cart items during Redis node replacement or eviction?
Treat Redis as a low-latency cache/session accelerator over a **durable backing store** (such as DynamoDB or sharded KV/DB): persist cart mutations durably (synchronously or via async durability pipeline/write-behind) and hydrate Redis on cache miss so node restarts or evictions never wipe active user carts.

### Follow-Up 3: How do you prevent overselling during a flash sale?
Use **atomic conditional writes** (`WHERE available_qty >= requested_qty` with version/stock check in DB or atomic Lua/compare-and-swap in an inventory store), place temporary time-bounded reservations (`TTL`) during checkout, and optionally smooth extreme bursts with a queue/rate limit per user.

<!-- HLD_CODE_TAB -->

# Q14: C++17 LLD Implementation & Interview Follow-Ups — E-commerce Platform

## 1. LLD Design Overview
This C++17 implementation models a core **E-Commerce Cart, Inventory Hold, Saga Checkout & Transactional Outbox Engine** with:
- **Atomic Inventory Reservation, Commit & Compensation (Release)** (`reserveStock`, `confirmStock`, `releaseStock`).
- **Idempotent Checkout Saga** (`checkoutOrder`) that reserves inventory, charges payment (idempotently by key), compensates by releasing inventory if payment fails, and records an **Outbox event** atomically with the order state transition.

---

## 2. Complete C++17 Code (`ecommerce_saga_outbox_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class OrderStatus { PENDING, CONFIRMED, CANCELLED };

struct CartItem {
    string skuId;
    int qty;
};

struct OrderRecord {
    string orderId;
    string userId;
    vector<CartItem> items;
    double totalAmount;
    OrderStatus status;
};

struct OutboxEvent {
    uint64_t eventId;
    string orderId;
    string eventType;
    bool published = false;
};

class EcommerceCheckoutEngine {
private:
    mutable mutex mtx;
    uint64_t orderSeq = 1000;
    uint64_t eventSeq = 1;

    // skuId -> {availableQty, reservedQty}
    unordered_map<string, pair<int, int>> inventory;
    // userId -> (skuId -> qty)
    unordered_map<string, unordered_map<string, int>> carts;
    // idempotencyKey -> orderId
    unordered_map<string, string> idemToOrderId;
    unordered_map<string, OrderRecord> orders;
    // paymentIdempotencyKey -> approved?
    unordered_map<string, bool> paymentResults;
    vector<OutboxEvent> outbox;

    void appendOutboxLocked(const string& orderId, const string& eventType) {
        outbox.push_back(OutboxEvent{++eventSeq, orderId, eventType, false});
    }

    bool reserveItemsLocked(const vector<CartItem>& items) {
        for (const auto& it : items) {
            auto& [avail, res] = inventory[it.skuId];
            if (avail < it.qty) return false;
        }
        for (const auto& it : items) {
            auto& [avail, res] = inventory[it.skuId];
            avail -= it.qty;
            res += it.qty;
        }
        return true;
    }

    void confirmItemsLocked(const vector<CartItem>& items) {
        for (const auto& it : items) {
            auto& [avail, res] = inventory[it.skuId];
            (void)avail;
            res -= it.qty;
        }
    }

    void releaseItemsLocked(const vector<CartItem>& items) {
        for (const auto& it : items) {
            auto& [avail, res] = inventory[it.skuId];
            res -= it.qty;
            avail += it.qty;
        }
    }

public:
    void setStock(const string& skuId, int availableQty) {
        lock_guard<mutex> lk(mtx);
        inventory[skuId] = {availableQty, 0};
    }

    void addToCart(const string& userId, const string& skuId, int qty) {
        lock_guard<mutex> lk(mtx);
        carts[userId][skuId] += qty;
    }

    // Executes Saga: Reserve Inventory -> Charge Payment -> Confirm or Compensate
    // simulatePaymentFail=true forces payment decline to demonstrate compensation rollback
    OrderRecord checkout(const string& userId,
                         const string& orderIdemKey,
                         const string& paymentIdemKey,
                         double amount,
                         bool simulatePaymentFail = false) {
        lock_guard<mutex> lk(mtx);
        auto existing = idemToOrderId.find(orderIdemKey);
        if (existing != idemToOrderId.end()) {
            return orders.at(existing->second);
        }

        vector<CartItem> items;
        for (const auto& [sku, q] : carts[userId]) {
            if (q > 0) items.push_back(CartItem{sku, q});
        }

        string oid = "ord_" + to_string(++orderSeq);
        OrderRecord rec{oid, userId, items, amount, OrderStatus::PENDING};

        if (!reserveItemsLocked(items)) {
            rec.status = OrderStatus::CANCELLED;
            orders[oid] = rec;
            idemToOrderId[orderIdemKey] = oid;
            appendOutboxLocked(oid, "ORDER_CANCELLED_OUT_OF_STOCK");
            return rec;
        }

        bool paid = false;
        auto pIt = paymentResults.find(paymentIdemKey);
        if (pIt != paymentResults.end()) {
            paid = pIt->second;
        } else {
            paid = !simulatePaymentFail;
            paymentResults[paymentIdemKey] = paid;
        }

        if (paid) {
            confirmItemsLocked(items);
            rec.status = OrderStatus::CONFIRMED;
            carts[userId].clear();
            appendOutboxLocked(oid, "ORDER_CONFIRMED");
        } else {
            // Saga compensating step: release reserved inventory
            releaseItemsLocked(items);
            rec.status = OrderStatus::CANCELLED;
            appendOutboxLocked(oid, "ORDER_CANCELLED_PAYMENT_FAILED");
        }

        orders[oid] = rec;
        idemToOrderId[orderIdemKey] = oid;
        return rec;
    }

    pair<int, int> getStock(const string& skuId) const {
        lock_guard<mutex> lk(mtx);
        auto it = inventory.find(skuId);
        return (it == inventory.end()) ? make_pair(0, 0) : it->second;
    }

    size_t outboxCount() const {
        lock_guard<mutex> lk(mtx);
        return outbox.size();
    }
};

int main() {
    EcommerceCheckoutEngine shop;
    shop.setStock("SKU_FLASH_1", 10);

    // 1. User A checks out 4 units, payment fails -> stock is compensated back to available=10
    shop.addToCart("u_a", "SKU_FLASH_1", 4);
    auto o1 = shop.checkout("u_a", "oidem-1", "pidem-1", 400.0, /*simulatePaymentFail=*/true);
    auto [av1, res1] = shop.getStock("SKU_FLASH_1");
    cout << "Order 1 status=" << (o1.status == OrderStatus::CANCELLED ? "CANCELLED" : "CONFIRMED")
         << " | avail=" << av1 << " reserved=" << res1 << "\n";

    // 2. User B checks out 6 units, payment succeeds -> available=4, reserved=0
    shop.addToCart("u_b", "SKU_FLASH_1", 6);
    auto o2 = shop.checkout("u_b", "oidem-2", "pidem-2", 600.0, /*simulatePaymentFail=*/false);
    // Retry same orderIdemKey -> returns same order without double-charging or decrementing again
    auto o2Retry = shop.checkout("u_b", "oidem-2", "pidem-2", 600.0, /*simulatePaymentFail=*/false);
    auto [av2, res2] = shop.getStock("SKU_FLASH_1");
    cout << "Order 2=" << o2.orderId << " (retry=" << o2Retry.orderId << ")"
         << " | avail=" << av2 << " reserved=" << res2
         << " | outboxEvents=" << shop.outboxCount() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread ecommerce_saga_outbox_lld.cpp -o ecommerce_saga_outbox_lld
./ecommerce_saga_outbox_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **All-or-Nothing Reservation (`reserveItemsLocked`):** Checks availability for all cart items first before decrementing `avail` and incrementing `res`, avoiding partial reservations when one item in a multi-item cart is out of stock.
- **Compensating Rollback (`releaseItemsLocked`):** Restores `avail` and decrements `res` if payment fails after reservation.

### Implementation-Focused Follow-Ups
1. **In `checkout`, why cache `paymentResults[paymentIdemKey]`?**
   - If the checkout call times out and retries with the same `paymentIdemKey`, returning the recorded payment outcome prevents charging the customer twice.
2. **Why is `appendOutboxLocked` placed inside the same lock/transaction as the order status update?**
   - Ensures every order state transition has a matching durable outbox event record rather than risking a process crash between DB write and message queue publish.
3. **In a real distributed system, how do you handle an inventory hold if the user never completes or retries payment?**
   - Attach an expiration timestamp / TTL timer to the reservation so an unconfirmed hold automatically expires and releases `reserved` stock back to `available`.
