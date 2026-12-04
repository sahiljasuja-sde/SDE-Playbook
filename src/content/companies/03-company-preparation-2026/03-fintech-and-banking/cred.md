---
title: "CRED Software Engineer Interview Preparation (2026)"
order: 516
---

<!-- COMPANY_TAB_DSA -->
### **DSA preparation**
Candidate-reported topics include:

- Huffman coding.
- Counting palindromic substrings.
- Tree + DP problems.
- Tries.
- Disjoint Set Union.
- Hash maps.
- Probabilistic data structures.
Practice:

1. [Palindromic Substrings](https://leetcode.com/problems/palindromic-substrings/?utm_source=chatgpt.com)
2. [Huffman-style encoding](https://leetcode.com/problems/encode-and-decode-strings/?utm_source=chatgpt.com)
3. [Implement Trie](https://leetcode.com/problems/implement-trie-prefix-tree/?utm_source=chatgpt.com)
4. [Number of Islands](https://leetcode.com/problems/number-of-islands/?utm_source=chatgpt.com)
5. [Accounts Merge](https://leetcode.com/problems/accounts-merge/?utm_source=chatgpt.com)
6. [Course Schedule](https://leetcode.com/problems/course-schedule/?utm_source=chatgpt.com)
7. [Serialize and Deserialize Binary Tree](https://leetcode.com/problems/serialize-and-deserialize-binary-tree/?utm_source=chatgpt.com)
8. [Word Search II](https://leetcode.com/problems/word-search-ii/?utm_source=chatgpt.com)
9. [Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/?utm_source=chatgpt.com)
10. [LRU Cache](https://leetcode.com/problems/lru-cache/?utm_source=chatgpt.com)

<!-- COMPANY_TAB_LLD -->
### **LLD and machine coding**
**Problem 1: Scheduler service**

A reported LLD-style question involved designing a service that calls a given endpoint at a fixed interval.

Requirements:

- Register a job.
- Store endpoint and interval.
- Execute periodically.
- Handle failures.
- Retry according to policy.
- Pause and resume.
- Cancel a job.
- Track execution history.
Important design considerations:

- Job state.
- Scheduler thread.
- Worker pool.
- Retry policy.
- Backoff.
- Duplicate execution prevention.
- Job persistence.
- Graceful shutdown.
**Problem 2: Parking lot**

Practice:

- Vehicle types.
- Parking-space types.
- Entry and exit.
- Ticket generation.
- Pricing.
- Availability.
- Multiple floors.
**Problem 3: Log management system**

Requirements:

- Ingest logs.
- Store logs.
- Search by service and time.
- Filter by severity.
- Support retention.
- Handle high write throughput.

<!-- COMPANY_TAB_BEHAVIORAL -->
### **Project and manager discussion**
Prepare to explain:

- Technical decisions.
- Load balancing.
- Concurrency.
- In-process caching.
- Scaling bottlenecks.
- Why you selected a particular database.
- How you debugged production issues.

<!-- COMPANY_TAB_OTHER -->
> Interview details and candidate reports are illustrative, not guarantees. Verify the current role-specific process with official recruiting materials and your recruiter.

Primary preparation emphasis: machine coding, LLD, DSA, distributed systems, fintech fundamentals, and project depth.

### **Interview structure and reported questions**
A November 2026 researched guide, compiled from public candidate reports, describes a possible sequence:

1. Recruiter screen.
2. Machine coding.
3. DSA + LLD.
4. HLD.
5. Hiring-manager discussion.
The same guide reports a mix of backend, Android, and SDET interview experiences. Reported design prompts include suggested connections, log management, referral leaderboards, flight booking, and ride platforms. 

Ankit Kanojiya+1

### **HLD and distributed systems**
Reported design prompts include:

- Suggested-connections service.
- Splunk-like log manager.
- Referral-contest leaderboard.
- Flight-booking platform.
- Ride-hailing platform.

Ankit Kanojiya
**Important distributed-systems concepts**

- LSM trees.
- SSTables.
- Write-ahead logs.
- Compaction.
- Bloom filters.
- Consistent hashing.
- Partitioning.
- Replication.
- Caching.
- Event streaming.
- Idempotency.
- Rate limiting.
If you say "use Cassandra" or "use an LSM-based database," you should be able to explain the underlying storage model.

### **Fintech and payment systems**
Prepare:

- Payment lifecycle.
- Ledger design.
- Double-entry accounting.
- Transaction consistency.
- Idempotency keys.
- Duplicate payment prevention.
- Reconciliation.
- Refunds and reversals.
- Payment gateway integration.
- Fraud detection.
- Auditability.

### **Example: Design a referral leaderboard**
Requirements:

- Users refer other users.
- Successful referrals earn points.
- Rankings update frequently.
- Users can view their rank.
- Leaderboard supports time windows.
Discuss:

- Event ingestion.
- Duplicate referral prevention.
- Score calculation.
- Redis sorted sets or equivalent ranking structures.
- Periodic reconciliation.
- Abuse detection.
- Historical leaderboard snapshots.
- Pagination around a user's rank.

### **Preparation priority**

Area | Allocation

Machine coding/LLD | 30%

DSA | 20%

HLD/distributed systems | 25%

Databases/fintech | 15%

Project/behavioral | 10%

**Sources**

- [CRED 2026 researched interview guide](https://www.ankitkanojiya.com/interview-experience/cred-6aca?utm_source=chatgpt.com)
- [CRED interview experience and machine-coding reports](https://interviewquestions.app/cred/interview-experience/?utm_source=chatgpt.com)
