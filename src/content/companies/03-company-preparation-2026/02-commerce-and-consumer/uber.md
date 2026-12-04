---
title: "Uber Software Engineer Interview Preparation (2026)"
order: 415
---

<!-- COMPANY_TAB_DSA -->
## **2. DSA preparation — very high priority**
Uber interviews can be algorithmically demanding. Prepare to explain the brute-force approach, optimize it, implement cleanly, and test edge cases.

### **Important reported problems**

Problem | Main concept

Alien Dictionary | Topological sorting

Median from Data Stream | Two heaps

Closest Palindrome | String construction

Minimum Number of Refueling Stops | Greedy + heap / DP

QuadTree Compression | Recursion, divide and conquer

Robot with charging cells | Graph search with state

Optimal strategy game | Interval DP

Longest subarray with bounded absolute difference | Sliding window + monotonic deque

### **LeetCode practice**

1. [Alien Dictionary](https://leetcode.com/problems/alien-dictionary/?utm_source=chatgpt.com) — premium; practise the standard graph formulation.
2. [Find Median from Data Stream](https://leetcode.com/problems/find-median-from-data-stream/?utm_source=chatgpt.com)
3. [Find the Closest Palindrome](https://leetcode.com/problems/find-the-closest-palindrome/?utm_source=chatgpt.com)
4. [Minimum Number of Refueling Stops](https://leetcode.com/problems/minimum-number-of-refueling-stops/?utm_source=chatgpt.com)
5. [Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit](https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/?utm_source=chatgpt.com)
6. [Construct Quad Tree](https://leetcode.com/problems/construct-quad-tree/?utm_source=chatgpt.com)
7. [Optimal Account Balancing](https://leetcode.com/problems/optimal-account-balancing/?utm_source=chatgpt.com)
8. [Design Hit Counter](https://leetcode.com/problems/design-hit-counter/?utm_source=chatgpt.com)
9. [Course Schedule II](https://leetcode.com/problems/course-schedule-ii/?utm_source=chatgpt.com)
10. [Word Ladder](https://leetcode.com/problems/word-ladder/?utm_source=chatgpt.com)

### **Additional patterns**

- Graphs: BFS, DFS, topological sort, shortest path.
- Dynamic programming: interval DP, state DP, game theory.
- Heaps: top-K, streaming median, greedy scheduling.
- Sliding window: monotonic deque, frequency map.
- Trees: serialization, traversal, lowest common ancestor.
- Binary search: answer-space binary search.

<!-- COMPANY_TAB_LLD -->
## **3. LLD and machine coding**

### **Problem 1: Premium cab-hailing system**
A reported Bengaluru interview specifically covered this type of design. 

Stackademic+1

Requirements:

- Rider requests a ride.
- Driver becomes available or unavailable.
- System finds nearby drivers.
- Driver accepts or rejects.
- Ride moves through lifecycle states.
- Fare is calculated.
- Ride is completed or cancelled.
Suggested classes:

Class | Responsibility

Rider | Customer information

Driver | Driver and availability

Location | Coordinates

RideRequest | Pickup, destination, preferences

Ride | Active trip and lifecycle

MatchingService | Find suitable drivers

PricingService | Fare calculation

PaymentService | Payment handling

NotificationService | Rider/driver updates

Important follow-ups:

- Prevent two rides from assigning the same driver.
- What if a driver accepts after the request expires?
- How do you handle driver location updates?
- How do you prevent duplicate ride creation?
- What happens when a driver cancels?
- How would you support scheduled rides?

### **Problem 2: In-memory file system**
Implement:

- `mkdir`
- `cd`
- `ls`
- `pwd`
- File creation.
- File deletion.
- Directory traversal.
Use a tree structure with directory and file nodes. Discuss path parsing, absolute vs relative paths, invalid paths, and concurrent modifications.

### **Problem 3: Kafka-like message broker**
Requirements:

- Topics.
- Partitions.
- Producers.
- Consumers.
- Message ordering.
- Consumer groups.
- Offsets.
- Concurrent access.
Important distinction: ordering is generally guaranteed within a partition, not globally across all partitions.

### **Problem 4: Asynchronous task management library**
Reported requirements included:

- Define tasks.
- Add dependencies between tasks.
- Store tasks in a global queue.
- Execute tasks through a task runner.

Ankit Kanojiya+1
Follow-ups:

- How do you detect dependency cycles?
- What happens when a dependency fails?
- Can tasks run concurrently?
- How do you prevent duplicate execution?
- How do you retry failed tasks?

<!-- COMPANY_TAB_BEHAVIORAL -->
## **5. Behavioral and project discussion**
Prepare:

- A system you designed or significantly improved.
- A production incident you resolved.
- A technical decision with meaningful trade-offs.
- A time you disagreed with a teammate.
- A project where you had to simplify scope.
- A performance or reliability improvement.
- An example of taking ownership beyond assigned work.
Uber's official engineering hiring material emphasizes collaborative problem solving and real engineering scenarios. 

jobs.uber.com+1

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

Primary preparation emphasis: DSA, machine coding, LLD, HLD, marketplace systems, and engineering judgment.

## **1. Interview structure and reported questions**
Uber's official hiring guidance describes collaborative technical interviews, hiring-manager discussions, and role-dependent functional assessments. The exact loop varies by team and level. 

jobs.uber.com+1

A Bengaluru SDE-2 report from 2026 described five rounds:

1. BPS screening: robot pathfinding on a grid with battery and charging constraints.
2. DSA: Median from Data Stream.
3. LLD: Premium cab-hailing system.
4. Hiring manager: behavioral and project discussion.
5. HLD: Stock-price alert system.

LeetCode+1
Other reported problems include:

- Alien Dictionary.
- Find the Closest Palindrome.
- Minimum Number of Refueling Stops.
- QuadTree compression.
- Parking lot.
- Google Calendar design.
- Uber ride-hailing system.
- In-memory file system.
- Splitwise.

Interview Experiences+1
A separate Bengaluru SDE-2 report described a machine-coding round involving a Kafka-like system with concurrency, followed by an Uber Eats HLD round. 

Bangalore - Discuss - LeetCode

## **4. HLD and system design**

### **Reported design prompts**

- Uber ride-hailing.
- Uber Eats.
- Stock-price alert service.
- News feed.
- Google Calendar.
- Splitwise.
- Chat application.

Interview Experiences+2

### **Design Uber ride-hailing**
Core services:

1. Rider service.
2. Driver service.
3. Location service.
4. Matching service.
5. Trip service.
6. Pricing service.
7. Payment service.
8. Notification service.

### **Deep dives**
**Driver location tracking**

- Drivers send periodic location updates.
- Store recent locations in a geospatial index.
- Query nearby available drivers.
- Remove stale locations.
- Avoid selecting drivers already assigned to another ride.
**Matching**

- Filter by proximity.
- Rank by estimated arrival time.
- Check driver availability.
- Reserve a driver atomically.
- Release the reservation if acceptance times out.
**Scaling**

- Partition location data geographically.
- Keep hot location data in a fast in-memory store.
- Use asynchronous event processing.
- Separate trip history from real-time trip state.
**Correctness**

- A driver must not accept two simultaneous trips.
- A ride should not be created twice for one request.
- Payment should be idempotent.
- Trip state transitions must be validated.

### **Design stock-price alerts**
A system that allows users to subscribe to conditions such as:

- Stock price exceeds a threshold.
- Stock price drops below a threshold.
- Percentage change exceeds a limit.
Discuss event ingestion, stream processing, rule evaluation, notification fan-out, deduplication, and delivery guarantees.

## **6. Preparation priority**

Area | Allocation

DSA | 30%

HLD | 25%

LLD/machine coding | 20%

Concurrency/distributed systems | 15%

Project/behavioral | 10%

**Sources**

- [Uber official hiring process](https://jobs.uber.com/en/what-moves-us/how-we-hire/?utm_source=chatgpt.com)
- [Uber Bengaluru SDE-2 interview experience, 2026](https://leetcode.com/discuss/post/8476675/uber-sde-ii-interview-experience-by-anon-vntx/?utm_source=chatgpt.com)
- [Uber SDE-2 interview question collection](https://interviewexperiences.in/company/uber/sde-2?utm_source=chatgpt.com)
- [Uber Bengaluru interview report](https://blog.stackademic.com/i-interviewed-for-uber-l4-in-bengaluru-heres-how-the-5-rounds-went-632e44e8073c?utm_source=chatgpt.com)
