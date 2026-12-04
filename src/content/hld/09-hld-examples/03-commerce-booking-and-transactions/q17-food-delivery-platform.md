---
title: "Q17: Design a Food Delivery Platform (DoorDash / UberEats)"
order: 1317
subsection: "HLD Examples - Commerce, Booking, and Transactions"
tags: [hld, system-design, example, q17]
---

# Q17: Design a Food Delivery Platform (DoorDash / UberEats) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A food delivery marketplace coordinates **three distinct actors—Consumers (Eaters), Merchants (Restaurants), and Couriers (Delivery Partners)**—across menu availability, order placement, kitchen preparation, courier dispatch, live delivery tracking, and order completion/refunds.

In Tier-1 interviews (DoorDash, Uber), Q17 tests **three-sided marketplace state machines & event-driven synchronization**, **dynamic dispatch & ETA/prep-time adjustment** (including batched deliveries and delayed kitchen prep), **real-time courier tracking & push updates**, and **saga/idempotency handling across restaurant acceptance, payment, and courier assignment**.

---

## 2. Clarifying Questions to Ask First
Before designing the order state machine and dispatch engine, clarify marketplace mechanics:
1. **Batching & Multi-Stop:** Can a single courier carry batched/stacked orders from nearby restaurants/drop-offs, and are scheduled/future orders in scope?
2. **Menu & Prep Time:** How dynamic is restaurant item availability (`OUT_OF_STOCK` mid-checkout) and kitchen prep-time estimation?
3. **Payment & Refunds:** Do we authorize payment on order placement and capture upon restaurant acceptance (void/refund if restaurant rejects or times out)?
4. **Live Tracking:** How often do couriers send location updates, and how do consumers/merchants receive real-time order status & map updates?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a regional/national marketplace handles `5M` orders/day (`~57.8` avg orders/sec, `~300–500` peak orders/sec during lunch/dinner rushes) and `200,000` active couriers sending location pings every `4` seconds (`~50,000` location updates/sec):
- **Order State Transitions:** Each order crosses ~`7–9` state transitions (`CREATED -> PAID_AUTH -> MERCHANT_ACCEPTED -> COURIER_ASSIGNED -> PICKED_UP -> DELIVERED`), generating `~35M–45M` order state events/day (`~400–500` avg events/sec, `~2,500+` peak) over Kafka/event streams.
- **ETA & Prep-Time Sensitivity:** Food quality degrades if a courier arrives 20 minutes early or food sits cold for 20 minutes—so dispatch timing must account for **restaurant prep duration + travel time to merchant + travel time to consumer**.

---

## 4. API Design & Data Model

### Core REST / WebSocket APIs
- **Place Order:** `POST /v1/orders` (`Idempotency-Key`, `{"user_id": "u_1", "restaurant_id": "r_22", "items": [...], "delivery_addr": {...}}`) $\rightarrow$ `201 Created` (`{"order_id": "fo_901", "status": "PENDING_MERCHANT"}`).
- **Merchant Accept / Reject / Delay:** `POST /v1/orders/{order_id}/merchant-decision` (`{"accepted": true, "prep_time_min": 18}`).
- **Courier Status Update:** `POST /v1/orders/{order_id}/courier-event` (`{"courier_id": "c_7", "event": "ACCEPTED" | "ARRIVED_MERCHANT" | "PICKED_UP" | "DELIVERED"}`).
- **Live Order & Courier Stream:** `WSS /v1/orders/{order_id}/track` (pushes state changes and courier coordinates).

### Core Data Models
- **Orders (`orders`):** `order_id` (`PK`), `user_id`, `restaurant_id`, `courier_id`, `state` (`CREATED`, `AUTH_HOLD`, `MERCHANT_ACCEPTED`, `COURIER_ASSIGNED`, `PICKED_UP`, `DELIVERED`, `CANCELLED`, `REFUNDED`), `estimated_prep_sec`, `eta_delivery_ts`, `version`.
- **Restaurant Menu & Capacity (`restaurants`, `menu_items`):** `restaurant_id`, `is_open`, `avg_prep_sec`, `active_order_load`; `item_id`, `in_stock`.
- **Courier Live State (`couriers`):** `courier_id`, `lat`, `lon`, `status` (`IDLE`, `OFFERED`, `HEADING_TO_MERCHANT`, `DELIVERING`, `OFFLINE`), `active_order_ids[]`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Consumer App] --(POST /orders)--> [Order Service (State Machine + Outbox)]
                                          |
                     +--------------------+--------------------+
                     | (Kafka / Order State Events)              |
                     v                                           v
         [Merchant Service / Tablet]                 [Dispatch & ETA Engine]
          (Accept / Reject / Prep ETA)                (Matches courier + prep timing)
                     |                                           |
                     +--------------------+--------------------+
                                          |
                                          v
                         [Real-Time Gateway (WS / Push)] -> [Consumer / Merchant / Courier]
```

### Real-World Examples & Industry Patterns
- **Centralized Order State Machine + Event Bus (Kafka):** Modeling order transitions explicitly and publishing state-change events lets Merchant apps, Dispatch workers, Notification services, and Consumer trackers stay synchronized without tight point-to-point coupling.
- **Prep-Aware Dispatch:** Dispatchers don't just pick the closest courier blindly—they factor in **estimated kitchen prep time** so a courier arrives near pickup readiness rather than waiting idle while food isn't started.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Anchor Around an Explicit Order State Machine:** *"Food delivery spans three parties, so I'll center the design on a durable Order State Machine (`CREATED -> MERCHANT_ACCEPTED -> COURIER_ASSIGNED -> PICKED_UP -> DELIVERED`) emitting events to Kafka for downstream consumers and WebSocket trackers."*
2. **Factor Kitchen Prep Time into Dispatch:** *"Dispatch considers both courier proximity and restaurant prep time so pickup aligns cleanly with food readiness, and dynamically adjusts if the restaurant reports a delay."*
3. **Handle Rejections & Cancellations Safely:** *"If a restaurant rejects an order or no courier accepts in time, a saga/compensation flow cancels the order, releases/refunds payment idempotently, and notifies the user."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle courier assignment when a restaurant delays food preparation unexpectedly?
When a merchant reports an increased prep time (e.g., `+15 minutes` due to kitchen backlog):
- Recalculate expected food-ready time (`food_ready_at`) and consumer **ETA**.
- If a courier hasn't been dispatched yet, delay dispatching slightly so the courier isn't wasted waiting at the restaurant; if a courier is already assigned/en route, update ETA/routing and optionally allow re-optimization if the delay is severe.

### Follow-Up 2: How do you keep order state synchronized reliably across Customer, Restaurant, and Driver apps?
Every valid transition on the **Order State Machine** is persisted atomically (with optimistic version/state checks) and published to an **order event stream (Kafka)**. A **Real-Time Notification / WebSocket Gateway** consumes those events and pushes state updates (plus courier location ticks) to subscribed Customer, Restaurant, and Courier clients, backed by REST polling/catch-up endpoints on reconnect.

### Follow-Up 3: What if a user orders an item that goes out of stock right as they click "Place Order"?
Validate item availability and restaurant open status during order creation/acceptance; if an item is out of stock before acceptance, fail fast (or offer substitution/partial acceptance per product rules) and void/release the payment authorization without charging for unavailable items.

<!-- HLD_CODE_TAB -->

# Q17: C++17 LLD Implementation & Interview Follow-Ups — Food Delivery Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Food Delivery Order State Machine, Prep-Aware ETA/Dispatch & Event Subscriber Bus** with:
- **Strict Order Lifecycle Transitions** (`createOrder`, `merchantRespond`, `assignCourier`, `markPickedUp`, `markDelivered`, `cancelOrder`) validating allowed state transitions.
- **Prep-Time & Distance-Aware ETA Recalculation** (`recalculateEtaSec`) when a restaurant reports a preparation delay.
- **Event Log / Observer Notifications** emitted on every state transition so Customer, Merchant, and Courier views stay in sync.

---

## 2. Complete C++17 Code (`food_delivery_platform_lld.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class OrderState {
    CREATED,
    MERCHANT_ACCEPTED,
    COURIER_ASSIGNED,
    PICKED_UP,
    DELIVERED,
    CANCELLED
};

struct DeliveryOrder {
    string orderId;
    string userId;
    string restaurantId;
    string courierId;
    OrderState state = OrderState::CREATED;
    long long createdAtSec = 0;
    long long prepDurationSec = 900;     // 15 min default
    long long travelToRestSec = 300;    // 5 min default
    long long travelToCustSec = 600;    // 10 min default
    long long etaDeliverySec = 0;
};

struct OrderStateEvent {
    string orderId;
    OrderState state;
    long long etaDeliverySec;
    string note;
};

class FoodDeliveryEngine {
private:
    mutable mutex mtx;
    uint64_t orderSeq = 7000;
    unordered_map<string, DeliveryOrder> orders;
    unordered_map<string, string> idemToOrderId;
    vector<OrderStateEvent> eventLog;

    static long long computeEtaLocked(const DeliveryOrder& o) {
        long long courierArrival = o.createdAtSec + o.travelToRestSec;
        long long foodReady = o.createdAtSec + o.prepDurationSec;
        long long pickupStart = max(courierArrival, foodReady);
        return pickupStart + o.travelToCustSec;
    }

    static string stateName(OrderState s) {
        switch (s) {
            case OrderState::CREATED: return "CREATED";
            case OrderState::MERCHANT_ACCEPTED: return "MERCHANT_ACCEPTED";
            case OrderState::COURIER_ASSIGNED: return "COURIER_ASSIGNED";
            case OrderState::PICKED_UP: return "PICKED_UP";
            case OrderState::DELIVERED: return "DELIVERED";
            case OrderState::CANCELLED: return "CANCELLED";
        }
        return "UNKNOWN";
    }

    void emitEventLocked(const DeliveryOrder& o, const string& note) {
        eventLog.push_back(OrderStateEvent{o.orderId, o.state, o.etaDeliverySec, note});
    }

public:
    DeliveryOrder createOrder(const string& idemKey, const string& userId,
                              const string& restaurantId, long long nowSec,
                              long long defaultPrepSec = 900) {
        lock_guard<mutex> lk(mtx);
        auto it = idemToOrderId.find(idemKey);
        if (it != idemToOrderId.end()) {
            return orders.at(it->second);
        }

        string oid = "fo_" + to_string(++orderSeq);
        DeliveryOrder ord;
        ord.orderId = oid;
        ord.userId = userId;
        ord.restaurantId = restaurantId;
        ord.state = OrderState::CREATED;
        ord.createdAtSec = nowSec;
        ord.prepDurationSec = defaultPrepSec;
        ord.etaDeliverySec = computeEtaLocked(ord);

        orders[oid] = ord;
        idemToOrderId[idemKey] = oid;
        emitEventLocked(ord, "Order created");
        return ord;
    }

    bool merchantRespond(const string& orderId, bool accepted, long long actualPrepSec) {
        lock_guard<mutex> lk(mtx);
        auto it = orders.find(orderId);
        if (it == orders.end()) return false;
        DeliveryOrder& o = it->second;
        if (o.state != OrderState::CREATED) return false;

        if (!accepted) {
            o.state = OrderState::CANCELLED;
            emitEventLocked(o, "Rejected by restaurant; trigger payment void/refund");
            return true;
        }

        o.prepDurationSec = max<long long>(60, actualPrepSec);
        o.state = OrderState::MERCHANT_ACCEPTED;
        o.etaDeliverySec = computeEtaLocked(o);
        emitEventLocked(o, "Accepted by restaurant");
        return true;
    }

    // Handles restaurant prep delay dynamically and recalculates ETA
    bool reportPrepDelay(const string& orderId, long long extraDelaySec) {
        lock_guard<mutex> lk(mtx);
        auto it = orders.find(orderId);
        if (it == orders.end()) return false;
        DeliveryOrder& o = it->second;
        if (o.state == OrderState::DELIVERED || o.state == OrderState::CANCELLED) return false;

        o.prepDurationSec += max<long long>(0, extraDelaySec);
        o.etaDeliverySec = computeEtaLocked(o);
        emitEventLocked(o, "Prep delay +" + to_string(extraDelaySec) + "s");
        return true;
    }

    bool assignCourier(const string& orderId, const string& courierId, long long travelToRestSec) {
        lock_guard<mutex> lk(mtx);
        auto it = orders.find(orderId);
        if (it == orders.end()) return false;
        DeliveryOrder& o = it->second;
        if (o.state != OrderState::MERCHANT_ACCEPTED && o.state != OrderState::COURIER_ASSIGNED) {
            return false;
        }
        o.courierId = courierId;
        o.travelToRestSec = max<long long>(0, travelToRestSec);
        o.state = OrderState::COURIER_ASSIGNED;
        o.etaDeliverySec = computeEtaLocked(o);
        emitEventLocked(o, "Assigned courier " + courierId);
        return true;
    }

    bool markPickedUp(const string& orderId) {
        lock_guard<mutex> lk(mtx);
        auto it = orders.find(orderId);
        if (it == orders.end() || it->second.state != OrderState::COURIER_ASSIGNED) return false;
        it->second.state = OrderState::PICKED_UP;
        emitEventLocked(it->second, "Picked up from restaurant");
        return true;
    }

    bool markDelivered(const string& orderId) {
        lock_guard<mutex> lk(mtx);
        auto it = orders.find(orderId);
        if (it == orders.end() || it->second.state != OrderState::PICKED_UP) return false;
        it->second.state = OrderState::DELIVERED;
        emitEventLocked(it->second, "Delivered to customer");
        return true;
    }

    vector<OrderStateEvent> getEventsForOrder(const string& orderId) const {
        lock_guard<mutex> lk(mtx);
        vector<OrderStateEvent> out;
        for (const auto& ev : eventLog) {
            if (ev.orderId == orderId) out.push_back(ev);
        }
        return out;
    }

    static string formatState(OrderState s) { return stateName(s); }
};

int main() {
    FoodDeliveryEngine engine;
    auto ord = engine.createOrder("fo-idem-1", "cust_10", "rest_5", /*nowSec=*/1000, /*prep=*/900);
    engine.merchantRespond(ord.orderId, /*accepted=*/true, /*actualPrepSec=*/900);
    engine.assignCourier(ord.orderId, "cour_88", /*travelToRestSec=*/240);
    // Restaurant kitchen falls behind by +600s (10 minutes)
    engine.reportPrepDelay(ord.orderId, 600);
    engine.markPickedUp(ord.orderId);
    engine.markDelivered(ord.orderId);

    auto events = engine.getEventsForOrder(ord.orderId);
    cout << "Order " << ord.orderId << " state history (" << events.size() << " events):\n";
    for (const auto& ev : events) {
        cout << "  -> state=" << FoodDeliveryEngine::formatState(ev.state)
             << " etaDelivery=" << ev.etaDeliverySec
             << " (" << ev.note << ")\n";
    }
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread food_delivery_platform_lld.cpp -o food_delivery_platform_lld
./food_delivery_platform_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`computeEtaLocked`:** Takes `max(courierArrival, foodReady)` before adding `travelToCustSec`, modeling the reality that delivery only starts once both food is ready and the courier has reached pickup.
- **Strict State Transition Guards:** `merchantRespond` requires `CREATED`, `assignCourier` requires `MERCHANT_ACCEPTED` (or reassignment), `markPickedUp` requires `COURIER_ASSIGNED`, and `markDelivered` requires `PICKED_UP`.

### Implementation-Focused Follow-Ups
1. **Why use `max(courierArrival, foodReady)` in `computeEtaLocked`?**
   - If the courier arrives at `t = 1240` but food isn't ready until `t = 1900`, the courier cannot depart until `t = 1900`; conversely, if food is ready early and the courier arrives later, departure waits for the courier.
2. **What happens if a restaurant neither accepts nor rejects within a timeout window (e.g., 3 minutes)?**
   - A timeout/watchdog transitions `CREATED` to `CANCELLED` (or escalates to backup/ops) and releases payment authorization so the customer isn't stuck waiting indefinitely.
3. **How would you extend this state machine to support batched orders for a single courier?**
   - Track a list/queue of active `orderId`s on the courier with per-stop pickup/drop-off sequence and recompute arrival times sequentially along the multi-stop route.
