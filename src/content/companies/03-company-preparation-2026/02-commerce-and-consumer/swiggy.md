---
title: "Swiggy Software Engineer Interview Preparation (2026)"
order: 414
---

<!-- COMPANY_TAB_DSA -->
## **2. DSA preparation**

### **Reported-style problems**

- Best Time to Buy and Sell Stock.
- Sort Colors.
- Search in Rotated Sorted Array.
- Asteroid Collision.
- Longest Harmonious Subsequence.
- Shortest Path with K Hops.
- Top-K frequent events.
- Graph and BFS/heap problems.

Interview Experiences+2

### **Practice problems**

1. [Best Time to Buy and Sell Stock II](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/?utm_source=chatgpt.com)
2. [Sort Colors](https://leetcode.com/problems/sort-colors/?utm_source=chatgpt.com)
3. [Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/?utm_source=chatgpt.com)
4. [Asteroid Collision](https://leetcode.com/problems/asteroid-collision/?utm_source=chatgpt.com)
5. [Longest Harmonious Subsequence](https://leetcode.com/problems/longest-harmonious-subsequence/?utm_source=chatgpt.com)
6. [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/?utm_source=chatgpt.com)
7. [Network Delay Time](https://leetcode.com/problems/network-delay-time/?utm_source=chatgpt.com)
8. [Merge Intervals](https://leetcode.com/problems/merge-intervals/?utm_source=chatgpt.com)
9. [Unique Binary Search Trees](https://leetcode.com/problems/unique-binary-search-trees/?utm_source=chatgpt.com)
10. [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/?utm_source=chatgpt.com)

<!-- COMPANY_TAB_LLD -->
## **3. LLD and machine coding — very high priority**

### **Problem 1: Inventory management system**
This is especially relevant to Swiggy and Instamart.

Requirements:

- Maintain product inventory.
- Support multiple warehouses or stores.
- Reserve stock.
- Confirm an order.
- Release expired reservations.
- Handle concurrent purchase requests.
- Track stock movements.
- Handle replenishment.
Suggested classes:

Class | Responsibility

Product | Product information

Store | Store or warehouse

InventoryItem | Stock for a product at a location

Reservation | Temporary stock reservation

Order | Customer order

StockMovement | Inventory change record

InventoryService | Inventory operations

ReservationService | Reservation lifecycle

### **Critical correctness requirements**
**Prevent overselling**

Suppose a store has five units of a product and ten customers try to buy one simultaneously.

Only five reservations should succeed.

**Reservation expiry**

If a customer reserves an item but doesn't complete checkout, the reservation must expire and stock must become available again.

**Order confirmation**

A reservation should be converted into committed stock consumption exactly once.

**Concurrent updates**

Two requests must not both consume the same available stock.

Possible mechanisms:

- Database transactions.
- Conditional atomic updates.
- Optimistic locking.
- Pessimistic locking.
- Reservation records with expiry.
A mutex only protects shared memory within a process. It does not solve concurrency across multiple service instances.

LeetCode+1

### **Problem 2: Notification system**
Requirements:

- Email.
- SMS.
- Push.
- In-app notifications.
- Notification history.
- Scheduling.
- Retry.
- Duplicate prevention.
Discuss:

- Notification entity.
- Channel abstraction.
- Provider integration.
- User preferences.
- Async delivery.
- Retry policy.
- Idempotency.
- Database schema.

### **Problem 3: Logger**
Requirements:

- Multiple severity levels.
- Configurable output destinations.
- File logging.
- Console logging.
- Search by keyword.
- Thread safety.
- Log rotation.
Follow-up: how would you search logs for a word efficiently?

Consider:

- File indexing.
- In-memory indexing.
- Time-based partitions.
- Background ingestion.
- Search complexity.

### **Problem 4: Parking slot booking**
Requirements:

- Multiple floors.
- Multiple spot types.
- Vehicle types.
- Allocation.
- Pricing.
- Tickets.
- Entry and exit.
- Concurrent reservations.

<!-- COMPANY_TAB_BEHAVIORAL -->
## **7. Behavioral and project discussion**
Prepare:

- A project you owned end-to-end.
- A difficult production incident.
- A performance bottleneck.
- A system you scaled.
- A disagreement over technical direction.
- An example of delivering with limited resources.
- A time you improved engineering quality.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

Primary preparation emphasis: DSA, machine coding, LLD, inventory/order systems, concurrency, and HLD.

## **1. Interview structure**
Recent SDE-2 reports describe different combinations of:

- Online assessment.
- DSA + LLD.
- Machine coding.
- System design.
- Hiring-manager discussion.
One June 2026 report described a DSA/LLD round followed by a 90-minute inventory-management design exercise and an engineering/manager discussion. Another March 2026 report described an OA, DSA, and logger LLD. 

LeetCode+1

A November 2026 report described an OA, DSA + LLD, and a final Splitwise design round. 

Interview Experiences

## **4. HLD and system design**

### **Reported prompts**

- Inventory management.
- Notification system.
- Splitwise.
- Parking-slot booking.
- Cab booking.
- Mixed grocery and pharmacy order splitting.

Interview Experiences+2

### **Example: Mixed grocery and pharmacy order**
Suppose a customer places one order containing:

- Grocery items.
- Pharmacy items.
These items may need to be fulfilled by different stores or business units.

Design:

1. Customer submits a parent order.
2. Order service validates the request.
3. Order orchestration splits it into child orders.
4. Each child order has a reference to the parent.
5. Inventory is reserved independently.
6. Payments are handled according to the chosen payment model.
7. Child-order status updates are aggregated.
8. Customer receives a consolidated status.
Important questions:

- What if grocery inventory is available but pharmacy inventory is not?
- Can one child order be cancelled independently?
- How do refunds work?
- What happens when one child order succeeds and another fails?
- How are duplicate events handled?
- How do you preserve a consistent customer-facing order status?

### **Food delivery system**
Practice designing:

- Restaurant discovery.
- Menu service.
- Cart.
- Pricing.
- Order placement.
- Restaurant acceptance.
- Delivery partner allocation.
- Location tracking.
- Payment.
- Notifications.

### **Quick-commerce system**
Practice:

- Product catalog.
- Store-level inventory.
- Store selection.
- Stock reservation.
- Picking and packing.
- Delivery assignment.
- Substitutions.
- Cancellation and refund.

## **5. Concurrency and distributed systems**
High-priority topics:

- Database isolation.
- Optimistic vs pessimistic locking.
- Atomic stock updates.
- Distributed locks and their failure modes.
- Idempotency.
- Saga.
- Outbox pattern.
- Event ordering.
- Retry and backoff.
- Dead-letter queues.
- Cache invalidation.
- Hot keys.
- Backpressure.
Understand the difference between inventory reservation and actual inventory consumption. They are separate state transitions.

## **6. Core backend fundamentals**
For Java roles:

- Collections.
- JVM.
- Garbage collection.
- Spring Boot.
- Dependency injection.
- Thread pools.
- ConcurrentHashMap.
- REST APIs.
- SQL and indexing.
For C++ roles:

- Object lifetime.
- RAII.
- Memory management.
- STL.
- Concurrency.
- Linux.
- Debugging.

## **8. Preparation priority**

Area | Allocation

Machine coding/LLD | 30%

DSA | 25%

HLD | 20%

Concurrency/backend fundamentals | 15%

Project/behavioral | 10%

**Sources**

- [Swiggy SDE-2 interview experiences](https://interviewexperiences.in/company/swiggy/sde-2?utm_source=chatgpt.com)
- [Swiggy SDE-2 inventory-management interview](https://leetcode.com/discuss/post/8314817/?utm_source=chatgpt.com)
- [Swiggy India SDE-II interview report](https://leetcode.com/discuss/post/7714478/india-swiggy-sde-ii-interview-experience-5dbj/?utm_source=chatgpt.com)
- [Swiggy interview question collection](https://interviewexperiences.in/company/swiggy/interview-questions?utm_source=chatgpt.com)
