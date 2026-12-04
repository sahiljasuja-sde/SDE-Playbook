---
title: "Q23: Food Delivery System (Swiggy)"
order: 2123
difficulty: Hard
tags: [lld, cpp, state-pattern, strategy-pattern, observer-pattern, food-delivery]
subsection: "LLD - Booking and Commerce"
---

# Q23: Food Delivery System (Swiggy)

A **Food Delivery System** coordinates customers, restaurants, menus, and delivery partners across an explicit **Order State Machine** (`PLACED -> COOKING -> READY -> PICKED_UP -> DELIVERED`, plus `CANCELLED` with stage-aware refunds), pluggable **Driver Matching Strategy**, and **Observer** notifications for real-time tracking.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a food delivery system connecting customers, restaurants, and delivery drivers, handling order state transitions, real-time location tracking, and driver matching.

### 2. Basic Requirements
1. Represent `Customer`, `Restaurant` (with location and menu items), `DeliveryPartner` (with location, availability, and active order), and `Order`.
2. Enforce order state transitions: `PLACED -> COOKING -> READY -> PICKED_UP -> DELIVERED`, and allow `CANCELLED` from early states with stage-based refund calculation.
3. Match an available delivery partner near the restaurant using a pluggable `DriverMatchingStrategy`.
4. Support updating delivery partner GPS/2D coordinates (`updateDriverLocation`) and notifying `OrderObserver` subscribers on state/location changes.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `GeoPoint` | 2D coordinates `(x, y)` with distance helper |
| `OrderState` | Enum (`PLACED`, `COOKING`, `READY`, `PICKED_UP`, `DELIVERED`, `CANCELLED`) + transition rules |
| `DeliveryPartner` | Driver state (`AVAILABLE`, `ASSIGNED`, `OFFLINE`), current `GeoPoint`, and assigned `orderId` |
| `DriverMatchingStrategy` | Interface selecting nearest available `DeliveryPartner*` to a restaurant |
| `OrderObserver` | Interface notified when an order changes state or driver moves |
| `FoodDeliveryService` | Coordinates customers, restaurants, drivers, orders, matching strategy, and observers |

### 4. Concepts from Your Roadmap
- **Order State Machine:** Prevents invalid jumps (e.g., delivering before pickup or cancelling after delivery).
- **Driver Matching Strategy:** Decouples nearest/best-driver selection from `FoodDeliveryService`.
- **Observer Pattern & Location Tracking:** Broadcasts order milestones and driver coordinate updates to observers.

### 5. Your First Task (Before Coding)
1. Why should a cancellation *before* `COOKING` vs. *after* `COOKING` have different refund rules?
2. Which order states are terminal (no further transitions allowed)?
3. When should a `DeliveryPartner` become `AVAILABLE` again?
4. Why decouple `DriverMatchingStrategy` from `FoodDeliveryService`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Order Lifecycle & Dispatch Design

```text
PLACED ──(acceptAndCook)──► COOKING ──(markReady)──► READY ──(pickup)──► PICKED_UP ──(deliver)──► DELIVERED
  │                           │
  └──(cancel: 100% refund)────┴──(cancel: 50% refund)──► CANCELLED
```

### 2. Complete C++17 Implementation

```cpp
#include <cmath>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct GeoPoint {
    double x;
    double y;

    double distanceTo(const GeoPoint& o) const {
        double dx = x - o.x;
        double dy = y - o.y;
        return sqrt(dx * dx + dy * dy);
    }
};

enum class OrderStatus {
    PLACED,
    COOKING,
    READY,
    PICKED_UP,
    DELIVERED,
    CANCELLED
};

enum class PartnerStatus {
    AVAILABLE,
    BUSY,
    OFFLINE
};

string orderStatusStr(OrderStatus s) {
    switch (s) {
        case OrderStatus::PLACED:    return "PLACED";
        case OrderStatus::COOKING:   return "COOKING";
        case OrderStatus::READY:     return "READY";
        case OrderStatus::PICKED_UP: return "PICKED_UP";
        case OrderStatus::DELIVERED: return "DELIVERED";
        case OrderStatus::CANCELLED: return "CANCELLED";
    }
    return "UNKNOWN";
}

class DeliveryPartner {
private:
    string id;
    string name;
    GeoPoint loc;
    PartnerStatus status = PartnerStatus::AVAILABLE;
    string activeOrderId;

public:
    DeliveryPartner(string pid, string pname, GeoPoint startLoc)
        : id(move(pid)), name(move(pname)), loc(startLoc) {}

    const string& getId() const { return id; }
    const string& getName() const { return name; }
    GeoPoint getLocation() const { return loc; }
    PartnerStatus getStatus() const { return status; }

    void setLocation(GeoPoint p) { loc = p; }
    void assignOrder(const string& oid) {
        status = PartnerStatus::BUSY;
        activeOrderId = oid;
    }
    void releaseOrder() {
        status = PartnerStatus::AVAILABLE;
        activeOrderId.clear();
    }
};

struct Restaurant {
    string id;
    string name;
    GeoPoint loc;
    bool open = true;
};

class Order {
private:
    string orderId;
    string customerId;
    string restaurantId;
    string partnerId;
    long long amountCents;
    OrderStatus status = OrderStatus::PLACED;

public:
    Order(string oid, string cid, string rid, long long cents)
        : orderId(move(oid)), customerId(move(cid)), restaurantId(move(rid)), amountCents(cents) {}

    const string& getOrderId() const { return orderId; }
    const string& getCustomerId() const { return customerId; }
    const string& getRestaurantId() const { return restaurantId; }
    const string& getPartnerId() const { return partnerId; }
    long long getAmountCents() const { return amountCents; }
    OrderStatus getStatus() const { return status; }

    void setPartnerId(const string& pid) { partnerId = pid; }

    bool startCooking() {
        if (status != OrderStatus::PLACED) return false;
        status = OrderStatus::COOKING;
        return true;
    }

    bool markReady() {
        if (status != OrderStatus::COOKING) return false;
        status = OrderStatus::READY;
        return true;
    }

    bool markPickedUp() {
        if (status != OrderStatus::READY) return false;
        status = OrderStatus::PICKED_UP;
        return true;
    }

    bool markDelivered() {
        if (status != OrderStatus::PICKED_UP) return false;
        status = OrderStatus::DELIVERED;
        return true;
    }

    // Returns refund cents if cancellation allowed, or -1 if disallowed (e.g., already picked up / delivered)
    long long cancelWithRefund() {
        if (status == OrderStatus::PLACED) {
            status = OrderStatus::CANCELLED;
            return amountCents; // 100% refund
        }
        if (status == OrderStatus::COOKING) {
            status = OrderStatus::CANCELLED;
            return amountCents / 2; // 50% refund once cooking started
        }
        return -1;
    }
};

// ---------- Strategy & Observer ----------

class DriverMatchingStrategy {
public:
    virtual DeliveryPartner* findBestPartner(const vector<DeliveryPartner*>& partners,
                                             const GeoPoint& restaurantLoc) const = 0;
    virtual ~DriverMatchingStrategy() = default;
};

class NearestPartnerStrategy : public DriverMatchingStrategy {
public:
    DeliveryPartner* findBestPartner(const vector<DeliveryPartner*>& partners,
                                     const GeoPoint& restaurantLoc) const override {
        DeliveryPartner* best = nullptr;
        double bestDist = 1e18;
        for (DeliveryPartner* p : partners) {
            if (p->getStatus() != PartnerStatus::AVAILABLE) continue;
            double d = p->getLocation().distanceTo(restaurantLoc);
            if (d < bestDist) {
                bestDist = d;
                best = p;
            }
        }
        return best;
    }
};

class OrderObserver {
public:
    virtual void onOrderUpdated(const string& orderId, OrderStatus status, const string& detail) = 0;
    virtual ~OrderObserver() = default;
};

class ConsoleOrderObserver : public OrderObserver {
public:
    void onOrderUpdated(const string& orderId, OrderStatus status, const string& detail) override {
        cout << "[Tracking] Order " << orderId << " -> " << orderStatusStr(status);
        if (!detail.empty()) cout << " (" << detail << ")";
        cout << "\n";
    }
};

// ---------- Service ----------

class FoodDeliveryService {
private:
    unordered_map<string, Restaurant> restaurants;
    unordered_map<string, DeliveryPartner> partners;
    unordered_map<string, Order> orders;
    unique_ptr<DriverMatchingStrategy> matcher;
    vector<OrderObserver*> observers;
    int orderSeq = 0;

    void notify(const Order& o, const string& detail = "") {
        for (OrderObserver* obs : observers) {
            if (obs) obs->onOrderUpdated(o.getOrderId(), o.getStatus(), detail);
        }
    }

public:
    explicit FoodDeliveryService(unique_ptr<DriverMatchingStrategy> strat)
        : matcher(move(strat)) {}

    void addObserver(OrderObserver* obs) { if (obs) observers.push_back(obs); }

    void registerRestaurant(const Restaurant& r) { restaurants[r.id] = r; }

    void registerPartner(const string& id, const string& name, GeoPoint loc) {
        partners.emplace(id, DeliveryPartner(id, name, loc));
    }

    void updatePartnerLocation(const string& partnerId, GeoPoint newLoc) {
        auto it = partners.find(partnerId);
        if (it != partners.end()) {
            it->second.setLocation(newLoc);
        }
    }

    string placeOrder(const string& customerId, const string& restaurantId, long long amountCents) {
        auto rIt = restaurants.find(restaurantId);
        if (rIt == restaurants.end() || !rIt->second.open || amountCents <= 0) return "";

        vector<DeliveryPartner*> avail;
        for (auto& [_, p] : partners) avail.push_back(&p);

        DeliveryPartner* driver = matcher->findBestPartner(avail, rIt->second.loc);
        string oid = "ORD-" + to_string(++orderSeq);
        Order ord(oid, customerId, restaurantId, amountCents);

        if (driver != nullptr) {
            driver->assignOrder(oid);
            ord.setPartnerId(driver->getId());
        }

        orders.emplace(oid, move(ord));
        notify(orders.at(oid), driver ? ("Driver=" + driver->getName()) : "Awaiting driver");
        return oid;
    }

    bool startCooking(const string& oid) {
        auto it = orders.find(oid);
        if (it == orders.end() || !it->second.startCooking()) return false;
        notify(it->second);
        return true;
    }

    bool markReady(const string& oid) {
        auto it = orders.find(oid);
        if (it == orders.end() || !it->second.markReady()) return false;
        notify(it->second);
        return true;
    }

    bool pickupOrder(const string& oid) {
        auto it = orders.find(oid);
        if (it == orders.end() || !it->second.markPickedUp()) return false;
        notify(it->second);
        return true;
    }

    bool deliverOrder(const string& oid) {
        auto it = orders.find(oid);
        if (it == orders.end() || !it->second.markDelivered()) return false;
        const string& pid = it->second.getPartnerId();
        if (!pid.empty() && partners.find(pid) != partners.end()) {
            partners.at(pid).releaseOrder();
        }
        notify(it->second);
        return true;
    }

    long long cancelOrder(const string& oid) {
        auto it = orders.find(oid);
        if (it == orders.end()) return -1;
        long long refund = it->second.cancelWithRefund();
        if (refund < 0) return -1;
        const string& pid = it->second.getPartnerId();
        if (!pid.empty() && partners.find(pid) != partners.end()) {
            partners.at(pid).releaseOrder();
        }
        notify(it->second, "Refund=" + to_string(refund) + " cents");
        return refund;
    }
};

// ---------- Demo ----------

int main() {
    FoodDeliveryService svc(make_unique<NearestPartnerStrategy>());
    ConsoleOrderObserver obs;
    svc.addObserver(&obs);

    svc.registerRestaurant(Restaurant{"RST-1", "Paustika Kitchen", GeoPoint{10.0, 20.0}, true});
    svc.registerPartner("DP-1", "Ramesh", GeoPoint{10.5, 20.2});
    svc.registerPartner("DP-2", "Suresh", GeoPoint{25.0, 30.0});

    string oid = svc.placeOrder("CUST-1", "RST-1", 45000);
    svc.startCooking(oid);
    svc.markReady(oid);
    svc.pickupOrder(oid);
    svc.updatePartnerLocation("DP-1", GeoPoint{12.0, 22.0});
    svc.deliverOrder(oid);
    return 0;
}
```

**Output:**
```text
[Tracking] Order ORD-1 -> PLACED (Driver=Ramesh)
[Tracking] Order ORD-1 -> COOKING
[Tracking] Order ORD-1 -> READY
[Tracking] Order ORD-1 -> PICKED_UP
[Tracking] Order ORD-1 -> DELIVERED
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. State Machine Guards & Refund Policy on `Order`
`Order` encapsulates state transitions (`startCooking`, `markReady`, `markPickedUp`, `markDelivered`, `cancelWithRefund`) so a customer cannot cancel once `PICKED_UP` or `DELIVERED`, and cancellations during `COOKING` yield a partial refund while `PLACED` yields a full refund.

### 2. Complexity Table
Let $D$ be registered delivery partners:
- `placeOrder()`: **$O(D)$** partner scan.
- State transitions (`startCooking`, `markReady`, `pickupOrder`, `deliverOrder`, `cancelOrder`): **$O(1)$** average lookup.

### 3. Limitations & Improvements
- Linear partner scan works well for modest local pools; at high scale, spatial indexes (e.g., geohash/grid buckets or H3 cells) narrow candidate drivers before distance scoring.

---

## Part 4: Revision Strategy & Interview Tips
- **Trace Order + Driver States Together:** Show both `OrderStatus` and `PartnerStatus` (`AVAILABLE -> BUSY -> AVAILABLE` on delivery or cancellation).
- **Clarify Cancellation Cutoffs:** State when refunds drop or cancellations become disallowed (e.g., after rider pickup).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you match the optimal nearby driver for an order?
**Answer:** Index active drivers by spatial buckets/geohash/QuadTree/H3 near the restaurant and evaluate candidates via a `DriverMatchingStrategy` (`NearestPartnerStrategy` or ETA/load-aware strategy).

### Follow-Up 2: How do you handle order cancellation at different stages (e.g., before vs. after food cooked)?
**Answer:** Enforce stage rules inside `cancelWithRefund()`—full refund in `PLACED`, partial refund (e.g., 50%) in `COOKING`, and reject (`-1`) once `PICKED_UP` or `DELIVERED`.

### Follow-Up 3: How do you batch multiple nearby orders into a single delivery route for one driver?
**Answer:** Introduce a `BatchRoutingStrategy` that groups compatible orders from nearby restaurants heading toward the same destination corridor.

### Follow-Up 4: What if no delivery partner is available when `placeOrder()` is called?
**Answer:** Keep the order in `PLACED` with an empty `partnerId` and re-run dispatch when a busy driver finishes a delivery (`deliverOrder`) or comes `AVAILABLE`.

### Follow-Up 5: How do you make `FoodDeliveryService` thread-safe?
**Answer:** Guard `restaurants`, `partners`, `orders`, and `orderSeq` with a `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 6: How do you prevent a closed restaurant from accepting orders?
**Answer:** Check `rIt->second.open` inside `placeOrder()` and reject if closed.

### Follow-Up 7: How do you expose live driver coordinates to riders?
**Answer:** Provide `getDriverLocationForOrder(orderId)` that reads `partners.at(order.getPartnerId()).getLocation()`.

### Follow-Up 8: How do you add multiple observers (e.g., Rider app, Restaurant kitchen display, Analytics)?
**Answer:** Register multiple `OrderObserver*` pointers via `addObserver()` and notify all of them on state transitions.
