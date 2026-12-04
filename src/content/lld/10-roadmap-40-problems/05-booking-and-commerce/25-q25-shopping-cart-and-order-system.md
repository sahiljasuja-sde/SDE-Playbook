---
title: "Q25: Shopping Cart & Order System"
order: 2125
difficulty: Medium
tags: [lld, cpp, state-pattern, inventory-hold, idempotency, shopping-cart, order]
subsection: "LLD - Booking and Commerce"
---

# Q25: Shopping Cart & Order System

A **Shopping Cart & Order System** models product catalog/inventory with soft checkout reservations (TTL expiry), cart item mutations, **idempotent checkout** (`checkoutToken`), and an explicit **Order State Machine** (`PLACED -> PAID -> SHIPPED -> DELIVERED`, or `CANCELLED`).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an e-commerce shopping cart and checkout pipeline managing item inventory reservations, checkout state transitions, payment integration, and split shipments.

### 2. Basic Requirements
1. Manage `Product` catalog items (`sku`, `name`, `priceCents`, `availableStock`, `reservedStock`).
2. Allow adding/updating/removing items in a user's `Cart` (`CartItem`).
3. Support soft inventory holds (`reserveCheckoutStock`) during checkout with TTL expiry so abandoned checkouts release stock automatically.
4. Guarantee **idempotent order placement** (`placeOrder(userId, checkoutToken, nowSec)`) so double-clicking "Pay" doesn't create duplicate orders or double-deduct stock.
5. Enforce order state transitions: `PLACED -> PAID -> SHIPPED -> DELIVERED` (and `CANCELLED` with stock restoration).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `InventoryItem` | Tracks `sku`, `name`, `priceCents`, `availableQty`, and `reservedQty` |
| `CartItem` / `Cart` | Holds selected `sku` and `quantity` for a user |
| `OrderState` | Enum (`PLACED`, `PAID`, `SHIPPED`, `DELIVERED`, `CANCELLED`) + transition guards |
| `Order` | Stores `orderId`, `userId`, `items`, `totalCents`, and `OrderState` |
| `CommerceService` | Coordinates catalog stock, soft reservations, idempotent order creation, and order lifecycle under a mutex |

### 4. Concepts from Your Roadmap
- **Inventory Soft Hold & TTL:** Temporarily reserves stock during checkout and releases expired holds when `nowSec >= expiresAtSec`.
- **Idempotent Checkout:** Maps `checkoutToken -> orderId` so retries return the already-created order.
- **Order State Pattern:** Enforces valid lifecycle progression (`PLACED -> PAID -> SHIPPED -> DELIVERED`).

### 5. Your First Task (Before Coding)
1. Why separate `availableQty` from `reservedQty` instead of immediately deleting stock when a user clicks "Checkout"?
2. What happens if a soft stock reservation expires before payment finishes?
3. If a user clicks "Place Order" twice with the same `checkoutToken`, what should happen?
4. When is a `CANCELLED` order allowed to restore inventory back to `availableQty`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Cart, Soft Reservation & Order Pipeline

```text
Cart ──(holdForCheckout)──► Soft Hold (reservedQty, TTL) ──(placeOrder [idempotent])──► Order
                                                                                          ├── PLACED ──► PAID ──► SHIPPED ──► DELIVERED
                                                                                          └── CANCELLED (restores stock if not shipped)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class OrderLifecycle {
    PLACED,
    PAID,
    SHIPPED,
    DELIVERED,
    CANCELLED
};

string lifecycleStr(OrderLifecycle s) {
    switch (s) {
        case OrderLifecycle::PLACED:    return "PLACED";
        case OrderLifecycle::PAID:      return "PAID";
        case OrderLifecycle::SHIPPED:   return "SHIPPED";
        case OrderLifecycle::DELIVERED: return "DELIVERED";
        case OrderLifecycle::CANCELLED: return "CANCELLED";
    }
    return "UNKNOWN";
}

struct CatalogItem {
    string sku;
    string name;
    long long unitPriceCents;
    int availableQty;
    int reservedQty = 0;
};

struct SoftHold {
    string holdId;
    string userId;
    vector<pair<string, int>> items; // {sku, qty}
    long long expiresAtSec;
    bool active = true;
};

struct OrderRecord {
    string orderId;
    string userId;
    vector<pair<string, int>> items;
    long long totalCents;
    OrderLifecycle status = OrderLifecycle::PLACED;
};

class CommerceService {
private:
    unordered_map<string, CatalogItem> catalog;
    unordered_map<string, unordered_map<string, int>> carts; // userId -> (sku -> qty)
    unordered_map<string, SoftHold> holds;
    unordered_map<string, string> tokenToOrderId; // idempotencyKey -> orderId
    unordered_map<string, OrderRecord> orders;
    mutable mutex svcMutex;
    int holdSeq = 0;
    int orderSeq = 0;
    const long long holdTtlSec = 900; // 15 minutes

    void releaseHoldLocked(SoftHold& h) {
        if (!h.active) return;
        for (const auto& [sku, qty] : h.items) {
            auto it = catalog.find(sku);
            if (it != catalog.end()) {
                int takeRes = min(qty, it->second.reservedQty);
                it->second.reservedQty -= takeRes;
                it->second.availableQty += takeRes;
            }
        }
        h.active = false;
    }

    void expireStaleHoldsLocked(long long nowSec) {
        for (auto& [_, h] : holds) {
            if (h.active && nowSec >= h.expiresAtSec) {
                releaseHoldLocked(h);
            }
        }
    }

public:
    void addProduct(const string& sku, const string& name, long long priceCents, int stockQty) {
        lock_guard<mutex> lk(svcMutex);
        catalog[sku] = CatalogItem{sku, name, priceCents, max(0, stockQty), 0};
    }

    bool addToCart(const string& userId, const string& sku, int qty) {
        lock_guard<mutex> lk(svcMutex);
        if (qty <= 0 || catalog.find(sku) == catalog.end()) return false;
        carts[userId][sku] += qty;
        return true;
    }

    string reserveCartForCheckout(const string& userId, long long nowSec) {
        lock_guard<mutex> lk(svcMutex);
        expireStaleHoldsLocked(nowSec);

        auto cIt = carts.find(userId);
        if (cIt == carts.end() || cIt->second.empty()) return "";

        vector<pair<string, int>> requested(cIt->second.begin(), cIt->second.end());
        for (const auto& [sku, qty] : requested) {
            auto pIt = catalog.find(sku);
            if (pIt == catalog.end() || pIt->second.availableQty < qty) {
                cout << "[Hold Failed] Insufficient available stock for SKU " << sku << "\n";
                return "";
            }
        }

        for (const auto& [sku, qty] : requested) {
            CatalogItem& item = catalog.at(sku);
            item.availableQty -= qty;
            item.reservedQty += qty;
        }

        string hid = "HLD-" + to_string(++holdSeq);
        long long exp = nowSec + holdTtlSec;
        holds[hid] = SoftHold{hid, userId, requested, exp, true};
        cout << "[Soft Hold] " << hid << " created for " << userId << " (expires at t=" << exp << ")\n";
        return hid;
    }

    string placeOrderIdempotent(const string& idempotencyToken, const string& userId,
                                  const string& holdId, long long nowSec) {
        lock_guard<mutex> lk(svcMutex);
        expireStaleHoldsLocked(nowSec);

        auto tokIt = tokenToOrderId.find(idempotencyToken);
        if (tokIt != tokenToOrderId.end()) {
            cout << "[Idempotent Order] Token " << idempotencyToken
                 << " -> returning existing " << tokIt->second << "\n";
            return tokIt->second;
        }

        auto hIt = holds.find(holdId);
        if (hIt == holds.end() || !hIt->second.active || hIt->second.userId != userId) {
            cout << "[Order Failed] Invalid or expired hold " << holdId << "\n";
            return "";
        }

        SoftHold& h = hIt->second;
        long long total = 0;
        for (const auto& [sku, qty] : h.items) {
            CatalogItem& item = catalog.at(sku);
            int takeRes = min(qty, item.reservedQty);
            item.reservedQty -= takeRes; // Converted from reserved hold into committed order
            total += item.unitPriceCents * takeRes;
        }
        h.active = false;
        carts[userId].clear();

        string oid = "ORD-" + to_string(++orderSeq);
        orders[oid] = OrderRecord{oid, userId, h.items, total, OrderLifecycle::PLACED};
        tokenToOrderId[idempotencyToken] = oid;
        cout << "[Order Created] " << oid << " for " << userId << " | Total=" << total << " cents\n";
        return oid;
    }

    bool advanceOrder(const string& oid, OrderLifecycle nextStatus) {
        lock_guard<mutex> lk(svcMutex);
        auto it = orders.find(oid);
        if (it == orders.end()) return false;
        OrderRecord& rec = it->second;

        if (rec.status == OrderLifecycle::PLACED && nextStatus == OrderLifecycle::PAID) {
            rec.status = OrderLifecycle::PAID;
            return true;
        }
        if (rec.status == OrderLifecycle::PAID && nextStatus == OrderLifecycle::SHIPPED) {
            rec.status = OrderLifecycle::SHIPPED;
            return true;
        }
        if (rec.status == OrderLifecycle::SHIPPED && nextStatus == OrderLifecycle::DELIVERED) {
            rec.status = OrderLifecycle::DELIVERED;
            return true;
        }
        return false;
    }

    bool cancelOrder(const string& oid) {
        lock_guard<mutex> lk(svcMutex);
        auto it = orders.find(oid);
        if (it == orders.end()) return false;
        OrderRecord& rec = it->second;
        if (rec.status == OrderLifecycle::SHIPPED ||
            rec.status == OrderLifecycle::DELIVERED ||
            rec.status == OrderLifecycle::CANCELLED) {
            return false;
        }
        for (const auto& [sku, qty] : rec.items) {
            catalog.at(sku).availableQty += qty;
        }
        rec.status = OrderLifecycle::CANCELLED;
        cout << "[Order Cancelled] " << oid << " -> inventory restored.\n";
        return true;
    }
};

// ---------- Demo ----------

int main() {
    CommerceService svc;
    svc.addProduct("SKU-1", "Mechanical Keyboard", 80000, 5);
    svc.addToCart("U1", "SKU-1", 2);

    string hid = svc.reserveCartForCheckout("U1", 100);
    string o1 = svc.placeOrderIdempotent("TOK-99", "U1", hid, 110);
    string o2 = svc.placeOrderIdempotent("TOK-99", "U1", hid, 111); // Duplicate click

    svc.advanceOrder(o1, OrderLifecycle::PAID);
    svc.cancelOrder(o1);
    (void)o2;
    return 0;
}
```

**Output:**
```text
[Soft Hold] HLD-1 created for U1 (expires at t=1000)
[Order Created] ORD-1 for U1 | Total=160000 cents
[Idempotent Order] Token TOK-99 -> returning existing ORD-1
[Order Cancelled] ORD-1 -> inventory restored.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Soft Reservation (`availableQty` $\rightarrow$ `reservedQty`) + Idempotent Order Creation
`reserveCartForCheckout()` moves items from `availableQty` to `reservedQty` with a TTL (`expiresAtSec`). If a soft hold expires before checkout, `expireStaleHoldsLocked()` returns stock to `availableQty`. Once placed, `tokenToOrderId` makes retries with the same `idempotencyToken` return the same `orderId` without creating duplicate orders.

### 2. Complexity Table
Let $K$ be items in cart/order and $H$ be active soft holds:
- `reserveCartForCheckout()`: **$O(K + H)$**.
- `placeOrderIdempotent()` / `advanceOrder()` / `cancelOrder()`: **$O(K)$** average.

### 3. Limitations & Improvements
- For large hold tables, a min-heap ordered by `expiresAtSec` avoids scanning inactive/distant holds on every call.

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight Soft Holds vs. Hard Deduction:** Explain why soft holds protect stock during checkout without permanently locking inventory if a user abandons payment.
- **Enforce Terminal States:** Prevent cancelling orders that are already `SHIPPED` or `DELIVERED`.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you hold inventory temporarily when a user enters checkout?
**Answer:** Move `qty` from `availableQty` to `reservedQty` in a `SoftHold` record with `expiresAtSec = nowSec + ttlSec`, releasing back to `availableQty` if expired before order placement.

### Follow-Up 2: How do you handle partial fulfillment if one item in an order is out of stock?
**Answer:** Split fulfillment into per-item / per-warehouse sub-orders (`FulfillmentPackage`) so available items can ship while out-of-stock items are backordered or refunded.

### Follow-Up 3: How do you guarantee idempotent order creation if a user clicks "Pay" twice?
**Answer:** Map a unique `idempotencyToken` in `tokenToOrderId` to the created `orderId` inside the locked checkout method so duplicate submissions return the existing `orderId`.

### Follow-Up 4: Why prevent cancelling a `SHIPPED` order via `cancelOrder()`?
**Answer:** Once handed to a carrier (`SHIPPED`), cancelling requires a return/RMA workflow rather than a simple pre-shipment cancellation.

### Follow-Up 5: How do you remove an item or change quantity in `Cart`?
**Answer:** Set `carts[userId][sku] = newQty` (or erase if `newQty <= 0`) before `reserveCartForCheckout()`.

### Follow-Up 6: How do you make `CommerceService` safe across concurrent checkouts?
**Answer:** Guard `catalog`, `carts`, `holds`, `tokenToOrderId`, and `orders` with `std::mutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 7: How do you support multiple concurrent carts per user (e.g., per device/session)?
**Answer:** Key carts by `(userId, sessionId)` or `cartId` instead of `userId` alone.

### Follow-Up 8: How do you store monetary amounts safely?
**Answer:** Use integer minor units (`long long` cents/paise) across catalog prices, totals, and refunds.
