---
title: "Razorpay Software Engineer Interview Preparation (2026)"
order: 514
---

<!-- COMPANY_TAB_DSA -->
## **3. DSA preparation**
Razorpay interview reports include DSA, although machine coding and system design are prominent in many SDE-2 reports.

### **Practice problems**

1. [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/?utm_source=chatgpt.com)
2. [Merge Intervals](https://leetcode.com/problems/merge-intervals/?utm_source=chatgpt.com)
3. [LRU Cache](https://leetcode.com/problems/lru-cache/?utm_source=chatgpt.com)
4. [Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/?utm_source=chatgpt.com)
5. [Sliding Window Maximum](https://leetcode.com/problems/sliding-window-maximum/?utm_source=chatgpt.com)
6. [Number of Islands](https://leetcode.com/problems/number-of-islands/?utm_source=chatgpt.com)
7. [Course Schedule](https://leetcode.com/problems/course-schedule/?utm_source=chatgpt.com)
8. [Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/?utm_source=chatgpt.com)
9. [Accounts Merge](https://leetcode.com/problems/accounts-merge/?utm_source=chatgpt.com)
10. [Insert Delete GetRandom O(1)](https://leetcode.com/problems/insert-delete-getrandom-o1/?utm_source=chatgpt.com)

<!-- COMPANY_TAB_LLD -->
## **2. Machine coding and LLD — extremely high priority**

### **Problem 1: In-memory SQL database**
Requirements:

- Create database.
- Create and delete tables.
- Define columns and types.
- Add constraints.
- Insert records.
- Create an index on one column.
- Filter records.
- Print records.
Reported constraints included:

- String length up to 20 characters.
- Integer range from -1024 to 1024.
- Single-column indexing.

Bengaluru, Karnataka
Suggested classes:

Class | Responsibility

Database | Holds tables

Table | Holds schema and records

Column | Column definition

DataType | Type validation

Constraint | Validation rules

Record | Row data

Index | Column-value lookup

QueryEngine | Filtering and retrieval

Follow-ups:

- How do you implement a hash index?
- What happens when an indexed column is updated?
- How do you handle duplicate values?
- How do you enforce uniqueness?
- What is the complexity of lookup?
- How do you support multiple indexes?
- How would you persist the database?
- How would you support concurrent writes?

### **Problem 2: ATM machine**
Reported requirements included:

- Card validation.
- PIN authentication.
- Balance enquiry.
- Cash withdrawal.
- Transaction status.
- Insufficient balance.
- Insufficient cash.
- Invalid PIN and blocked card.
- Rollback scenarios.
- Duplicate transaction prevention.
- Mutex locking.

Interview Experiences+1
Suggested classes:

- ATM
- Card
- BankAccount
- Transaction
- CashDispenser
- AuthenticationService
- TransactionService
Important design question: what happens if the account is debited but the cash dispenser fails?

You need a transaction state machine and a compensation/reversal strategy. Simply throwing an exception does not undo an already committed external banking operation.

### **Problem 3: Splitwise**
Requirements:

- Add users.
- Create groups.
- Add expenses.
- Split equally.
- Show user balances.
- Show expenses involving a user.
- Simplify settlements.
Follow-ups:

- Unequal splits.
- Percentage splits.
- Multiple currencies.
- Expense deletion.
- Concurrent expense creation.
- Settlement tracking.
A reported Razorpay exercise explicitly asked for equal splits while keeping the design extensible for unequal and percentage splits. 

Dec 2024 - Discuss - LeetCode

### **Problem 4: Git-like version control**
Prepare:

- Repository.
- Commit.
- Branch.
- Checkout.
- File changes.
- Commit history.
- Parent commit.
- Merge basics.
Discuss how to represent commit graphs and how to avoid copying all file contents for every commit.

### **Problem 5: Notification service**
Requirements:

- Multiple channels.
- Priority.
- Delivery status.
- Retry.
- Scheduling.
- User preferences.
- Duplicate prevention.

<!-- COMPANY_TAB_BEHAVIORAL -->
## **7. Hiring-manager and project deep dive**
One reported Razorpay process included an extended discussion of the candidate's existing project and its design flaws, with questions about how the candidate would redesign it. 

Dec 2024 - Discuss - LeetCode

Prepare:

- Architecture of your current project.
- Data model.
- Major components.
- Bottlenecks.
- Failure scenarios.
- Testing strategy.
- Deployment.
- Monitoring.
- Technical debt.
- What you would redesign today.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

Primary preparation emphasis: machine coding, LLD, HLD, payments, databases, concurrency, and backend fundamentals.

## **1. Interview structure and reported questions**
Recent SDE-2 reports describe combinations of:

- DSA.
- Machine coding / LLD.
- HLD.
- Backend and database deep dive.
- Hiring-manager discussion.
A February 2026 SDE-2 report described an ATM machine implementation followed by a WhatsApp system-design round. 

Interview Experiences+1

Other reported machine-coding exercises include:

- In-memory SQL database.
- In-memory Splitwise.
- Survey management.
- Search engine.
- Git-like version control.
- Document storage and sharing.
- Notification service.

LeetCode+3
A 2025 Bengaluru report described an in-memory SQL-like database with table creation, column constraints, insertion, indexing, and filtering. 

Bengaluru, Karnataka

## **4. HLD and system design**

### **Reported prompts**

- WhatsApp.
- Notification service.
- Distributed tracing system.
- In-memory pub-sub.
- Job scheduler.
- Document storage.
- Petabyte-scale log storage and query system.

Interview Experiences+4

### **Design a distributed tracing system**
Components:

1. Instrumentation libraries.
2. Trace collectors.
3. Ingestion gateway.
4. Message queue.
5. Processing workers.
6. Trace storage.
7. Query service.
8. UI.
Important concepts:

- Trace ID.
- Span ID.
- Parent-child relationship.
- Sampling.
- High-cardinality attributes.
- Retention.
- Indexing.
- Query latency.
- Storage cost.

### **Design a payment system**
Components:

- Payment API.
- Merchant service.
- Payment orchestration.
- Payment provider adapters.
- Transaction database.
- Ledger.
- Webhook service.
- Reconciliation service.
- Monitoring.
Deep dives:

- How do you prevent duplicate payments?
- How do you handle provider timeouts?
- What if the provider succeeds but your system records failure?
- How do you process refunds?
- How do you reconcile external settlement data?
- How do you guarantee ledger consistency?
- How do you support multiple payment methods?

## **5. Payments and fintech fundamentals — very high priority**

### **Money representation**
Never use floating-point types such as `double` for financial amounts.

Use:

- Integer values in the smallest currency unit where appropriate.
- Decimal arithmetic for calculations requiring fractional precision.
For INR, an amount of ₹125.50 can be represented as 12,550 paise.

### **Transaction lifecycle**
Understand:

- Initiated.
- Pending.
- Authorized.
- Captured.
- Failed.
- Reversed.
- Refunded.
- Settled.
Actual states vary with payment method and provider.

### **Idempotency**
Prepare:

- Idempotency keys.
- Duplicate requests.
- Request fingerprinting.
- Concurrent duplicate submissions.
- Response persistence.
- Key expiration.
- Retry behavior.

### **Ledger**
Understand:

- Double-entry accounting.
- Debit and credit.
- Immutable entries.
- Available balance.
- Ledger balance.
- Reconciliation.
- Refund and reversal entries.

### **Concurrency**
Consider this scenario:

Two refunds of ₹500 arrive simultaneously for the same ₹500 refundable amount.

Your system must prevent both from succeeding.

Possible approaches:

- Database transactions.
- Conditional updates.
- Optimistic locking.
- Pessimistic locking.
- Unique operation identifiers.

## **6. Database and backend fundamentals**
Prepare:

- SQL joins.
- Indexes.
- Composite indexes.
- B-tree indexes.
- Transactions.
- Isolation levels.
- ACID.
- Query optimization.
- Connection pooling.
- Redis.
- Kafka.
- REST APIs.
- Microservices.
- Spring Boot for Java roles.
For backend roles, be prepared to explain how a request travels through the application:

`Client → Load Balancer → API Gateway → Controller → Service → Repository → Database`

Understand where authentication, validation, business logic, transactions, and error handling belong.

## **8. Preparation priority**

Area | Allocation

Machine coding/LLD | 30%

HLD | 25%

Payments and backend fundamentals | 20%

DSA | 15%

Project/behavioral | 10%

**Sources**

- [Razorpay SDE-2 interview experiences](https://interviewexperiences.in/company/razorpay/sde-2?utm_source=chatgpt.com)
- [Razorpay Bengaluru in-memory database interview](https://www.jointaro.com/interviews/companies/razorpay/experiences/software-engineer-bengaluru-karnataka-august-15-2025-declined-offer-positive-7c769415/?utm_source=chatgpt.com)
- [Razorpay ATM machine LLD report](https://leetcode.com/discuss/post/7544598/?utm_source=chatgpt.com)
- [Razorpay Splitwise and notification design report](https://leetcode.com/discuss/post/6180241/?utm_source=chatgpt.com)
- [Razorpay official careers](https://razorpay.com/jobs/?utm_source=chatgpt.com)
