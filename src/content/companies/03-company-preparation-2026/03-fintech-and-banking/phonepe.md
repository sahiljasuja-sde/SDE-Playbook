---
title: "PhonePe Software Engineer Interview Preparation (2026)"
order: 512
---

<!-- COMPANY_TAB_DSA -->
## **3. DSA preparation**

### **Reported-style problems**

- Top view of a binary tree.
- Bipartite graph coloring.
- Matrix transformation.
- Graph problems.
- Set-based problems.
- Knight probability.
- Tree problems.
- String matching.

3+ YOE+2

### **Practice problems**

1. [Binary Tree Top View — related traversal practice](https://leetcode.com/problems/binary-tree-level-order-traversal/?utm_source=chatgpt.com)
2. [Is Graph Bipartite?](https://leetcode.com/problems/is-graph-bipartite/?utm_source=chatgpt.com)
3. [Knight Probability in Chessboard](https://leetcode.com/problems/knight-probability-in-chessboard/?utm_source=chatgpt.com)
4. [Number of Islands](https://leetcode.com/problems/number-of-islands/?utm_source=chatgpt.com)
5. [Accounts Merge](https://leetcode.com/problems/accounts-merge/?utm_source=chatgpt.com)
6. [Word Ladder](https://leetcode.com/problems/word-ladder/?utm_source=chatgpt.com)
7. [Set Matrix Zeroes](https://leetcode.com/problems/set-matrix-zeroes/?utm_source=chatgpt.com)
8. [Rotate Image](https://leetcode.com/problems/rotate-image/?utm_source=chatgpt.com)
9. [Distribute Coins in Binary Tree](https://leetcode.com/problems/distribute-coins-in-binary-tree/?utm_source=chatgpt.com)
10. [Course Schedule](https://leetcode.com/problems/course-schedule/?utm_source=chatgpt.com)

<!-- COMPANY_TAB_LLD -->
## **2. Machine coding — very high priority**

### **Problem 1: Multi-level cache**
A recent report described a cache with three levels:

- L1.
- L2.
- L3.
Each level has configurable capacity and supports `get` and `set`.

Important design questions:

- What happens when L1 misses?
- Is data promoted from L2 to L1?
- How is eviction handled?
- How do you keep levels consistent?
- What happens when an entry is updated?
- Can each level use a different eviction policy?
- How do you handle concurrent access?
Suggested abstraction:

```
class CacheLevel {
public:
    virtual bool get(int key, Value& value) = 0;
    virtual void put(int key, const Value& value) = 0;
    virtual ~CacheLevel() = default;
};
```

Possible implementation choices:

- Hash map + doubly linked list for LRU.
- Configurable capacity.
- Strategy interface for eviction.
- Cache coordinator to manage promotion and write propagation.

### **Problem 2: To-do application**
Reported requirements included a working application followed by a code review.

Practice:

- Create task.
- Update task.
- Delete task.
- Mark complete.
- Filter tasks.
- Search.
- Sort.
- Persist tasks.
- Handle invalid IDs.
- Add analytics.
The important part is not just the basic CRUD operations. The interviewer may inspect your code and ask you to improve inefficient functions.

### **Problem 3: Home automation**
Requirements:

- Register devices.
- Turn devices on/off.
- Read device state.
- Configure schedules.
- Create automation rules.
- Trigger actions based on events.
- Support different device types.
Design:

- `Device`
- `Light`
- `Thermostat`
- `Sensor`
- `AutomationRule`
- `DeviceRegistry`
- `AutomationEngine`
Discuss device abstraction, event processing, retries, state synchronization, and failure handling.

### **Problem 4: Notification service**
Requirements:

- SMS.
- Email.
- Push.
- User preferences.
- Delivery status.
- Scheduling.
- Retry.
- Duplicate prevention.

<!-- COMPANY_TAB_BEHAVIORAL -->
## Behavioral preparation

Prepare truthful examples about collaboration, ambiguity, feedback, disagreement, failure and learning, ownership, and measurable impact. Use a concise situation-action-result structure, make your personal contribution clear, and explain what you would change next time. Adapt examples to the role and team; do not present invented scenarios as personal experience.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

Primary preparation emphasis: machine coding, LLD, DSA, HLD, concurrency, payments, and project ownership.

## **1. Interview structure**
Recent PhonePe SDE-2 reports show a strong practical-design emphasis.

A November 2026 Bengaluru report described:

1. Machine coding / LLD.
2. DSA.
3. HLD.
4. Hiring-manager discussion.
The machine-coding assignment involved a to-do application, followed by a code review covering design choices, edge cases, trade-offs, and optimization. The DSA round included graph and set-based problems. The reported HLD question involved identifying a song from a short audio clip. 

LeetCode+1

Other recent reports mention:

- Multi-level cache.
- Flight aggregator.
- IoT home automation.
- Ship-battle game.
- Rate limiter.
- Notification system.
- Parking lot.

Ankit Kanojiya+2

## **4. HLD and system design**

### **Reported prompts**

- Shazam-like song recognition.
- Flight aggregator.
- Rate limiter.
- Distributed scheduler.
- Booking system.
- Quora-like internal Q&A.
- Parking system.

Reddit+3

### **Example: Design a Shazam-like audio recognition service**
Requirements:

- User records a short audio clip.
- System identifies the song.
- Return title, artist, and metadata.
- Support large-scale search.
- Provide low-latency results.
Architecture:

1. Audio upload API.
2. Audio preprocessing service.
3. Fingerprint-generation service.
4. Fingerprint index.
5. Search/matching service.
6. Metadata service.
7. Result API.

### **Important technical concepts**
**Audio fingerprinting**

Rather than comparing the entire audio file byte-for-byte, extract robust features from the audio and generate a compact fingerprint.

**Search**

Search for matching fingerprints in an index and identify the candidate track based on matching patterns and offsets.

**Storage**

Separate large audio objects from searchable fingerprint metadata.

**Scaling**

- Partition the fingerprint index.
- Use caching.
- Parallelize matching.
- Manage ingestion pipelines.
- Handle noisy or incomplete audio.
- Optimize query latency.

### **Example: Distributed rate limiter**
Components:

- API gateway.
- Rate-limit policy service.
- Shared state store.
- Token-bucket implementation.
- Metrics.
Discuss:

- Token refill.
- Atomic updates.
- Multiple application instances.
- Redis failure.
- Hot keys.
- Burst traffic.
- Fail-open vs fail-closed.
- Consistency and latency trade-offs.

## **5. Fintech and payments fundamentals**
PhonePe is a payments and financial-technology company. Prepare payment correctness and transaction lifecycle carefully.

### **Payment lifecycle**
A simplified lifecycle:

`INITIATED → PENDING → SUCCESS / FAILED`

Depending on the payment rail and provider, additional states and reconciliation transitions may exist.

Understand:

- Payment initiation.
- Payment authorization.
- Confirmation.
- Settlement.
- Reconciliation.
- Refund.
- Reversal.
- Timeout.
- Duplicate request.
- Pending transaction recovery.

### **Idempotency**
Suppose a customer clicks Pay twice because the first request appears stuck.

Without idempotency, the backend could create two payment attempts.

An idempotency key allows the server to recognize repeated requests and return the existing result rather than executing the operation again.

### **Ledger**
Understand:

- Double-entry bookkeeping.
- Debit and credit.
- Immutable transaction records.
- Ledger balance.
- Available balance.
- Reconciliation.
- Auditability.

### **Important follow-ups**

- What if the payment provider succeeds but your server times out?
- How do you recover a pending payment?
- How do you prevent duplicate refunds?
- How do you reconcile provider records against internal records?
- How do you ensure debit and credit entries remain consistent?

## **6. Databases and distributed systems**
Prepare:

- SQL transactions.
- Isolation levels.
- Optimistic locking.
- Pessimistic locking.
- Unique constraints.
- Idempotency tables.
- Redis.
- Kafka.
- Outbox pattern.
- Saga.
- Eventual consistency.
- Distributed retries.
- Circuit breakers.
- Observability.

## **7. Hiring-manager and project discussion**
A recent report described questions around:

- Architecture of previous projects.
- Production incidents.
- CI/CD.
- On-call experience.
- Team operations.
- Technical ownership.
- Retry mechanisms.
- Code reviews.
- Documentation.
- Mentoring.

LeetCode+1
Prepare detailed explanations of:

1. Your most complex project.
2. Architecture and technology choices.
3. Performance bottlenecks.
4. Failure handling.
5. CI/CD pipeline.
6. Production debugging.
7. How you review code.
8. How you improve reliability.
9. How you use AI tools responsibly in engineering.

## **8. Preparation priority**

Area | Allocation

Machine coding/LLD | 30%

HLD | 25%

DSA | 20%

Payments/distributed systems | 15%

Project/behavioral | 10%

**Sources**

- [PhonePe SDE-2 interview reports](https://interviewexperiences.in/company/phonepe/sde-2?utm_source=chatgpt.com)
- [PhonePe SDE-2 multi-level cache and flight aggregator report](https://www.ankitkanojiya.com/interview-experience/phonepe-sde-interview-experience?utm_source=chatgpt.com)
- [PhonePe SDE-2 backend interview report](https://leetcode.com/discuss/post/8547106/?utm_source=chatgpt.com)
- [PhonePe candidate experience: rate limiter and system design](https://www.reddit.com/r/TechInterviewsIndia/comments/1wlgvj7/phonepe_sde_interview_experience_3_yoe/?utm_source=chatgpt.com)
- [PhonePe official careers page](https://www.phonepe.com/careers/?utm_source=chatgpt.com)
