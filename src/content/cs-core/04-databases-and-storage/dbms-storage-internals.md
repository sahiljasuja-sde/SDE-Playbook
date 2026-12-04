---
title: "Database Management Systems (DBMS) & Storage Internals"
order: 41
subsection: "Databases and Storage"
tags: [cs-core, databases, storage, transactions]
---

# Database Management Systems (DBMS) & Storage Internals

* **GeeksforGeeks Topic Hub:** [DBMS – GeeksforGeeks](https://www.geeksforgeeks.org/dbms/)
* **Priority:** **P1 – Must Do** *(Essential for Backend, Distributed Systems, and Full-Stack Interviews)*
* **Target Companies:** Amazon, Google, Microsoft, Snowflake, Databricks, Uber, Meta

---

## 1. ACID Properties & Write-Ahead Logging (WAL)

* **GeeksforGeeks Reference:** [ACID Properties in DBMS – GeeksforGeeks](https://www.geeksforgeeks.org/acid-properties-in-dbms/) | [Write-Ahead Logging – GeeksforGeeks](https://www.geeksforgeeks.org/write-ahead-logging-wal-in-dbms/)

### Definition
* **Atomicity:** Every transaction executes as an indivisible unit—either **all** operations commit or **none** take effect (implemented via **Undo Logs** / rollback segments).
* **Consistency:** A transaction transitions the database from one valid state to another, preserving all schema invariants (primary keys, foreign keys, `CHECK` constraints).
* **Isolation:** Concurrent transactions execute without interfering with one another, producing effects equivalent to some serial execution order.
* **Durability:** Once a transaction commits, its changes survive power loss or crashes—guaranteed by flushing **Write-Ahead Log (WAL / Redo Log)** records sequentially to non-volatile storage *before* acknowledging commit to the client.

---

## 2. Transaction Isolation Levels & Concurrency Anomalies

* **GeeksforGeeks Reference:** [Transaction Isolation Levels in DBMS – GeeksforGeeks](https://www.geeksforgeeks.org/transaction-isolation-levels-in-dbms/)

### Read Anomalies Defined
1. **Dirty Read:** Transaction `T2` reads uncommitted data written by `T1` (which might later roll back).
2. **Non-Repeatable Read:** `T1` reads a row twice and gets different values because `T2` updated or deleted that row and committed in between.
3. **Phantom Read:** `T1` executes a range query (`WHERE age > 25`) twice and gets a different set of rows because `T2` inserted/deleted matching rows and committed in between.

### Isolation Level Matrix (ANSI SQL Standard)
| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Typical Implementation Mechanism |
| :--- | :--- | :--- | :--- | :--- |
| **Read Uncommitted** | Occurs | Occurs | Occurs | No read locks; reads latest uncommitted page versions |
| **Read Committed** | **Prevented** | Occurs | Occurs | Fresh snapshot per statement (PostgreSQL/Oracle) or short read locks |
| **Repeatable Read** | **Prevented** | **Prevented** | Occurs *(Prevented in InnoDB via Next-Key Locks & PostgreSQL Snapshot Isolation)* | Transaction-level MVCC snapshot + row/gap locks |
| **Serializable** | **Prevented** | **Prevented** | **Prevented** | Two-Phase Locking (2PL) with range locks or Serializable Snapshot Isolation (SSI) |

---

## 3. B-Trees vs. B+ Trees & Indexing Internals

* **GeeksforGeeks Reference:** [Introduction of B+ Tree – GeeksforGeeks](https://www.geeksforgeeks.org/introduction-of-b-tree/) | [Difference between B-Tree and B+ Tree – GeeksforGeeks](https://www.geeksforgeeks.org/difference-between-b-tree-and-b-tree/)

### Structural Differences
* **B-Tree:** Stores both keys and data pointers/payloads inside **both internal and leaf nodes**. Fewer keys fit per disk page (lower fan-out), and range scans require expensive tree traversals.
* **B+ Tree (Industry Standard for Storage Engines):**
  * **Internal nodes** store **routing keys and child page pointers only**—maximizing branching factor (**fan-out**).
  * **Leaf nodes** store all keys and actual row data (Clustered Index) or primary key / row pointers (Secondary/Non-Clustered Index).
  * **Doubly-linked leaf chain:** All leaf pages are linked sequentially (`prev` / `next` pointers), enabling blazing-fast `BETWEEN`, `>`, and `ORDER BY` range scans without backtracking up the tree.

### Detailed Example: B+ Tree Fan-out & Disk I/O Math
Suppose a database uses **$8\text{ KB}$ ($8192\text{ bytes}$) pages**, **$8\text{-byte}$ search keys**, **$8\text{-byte}$ child page pointers**, and **$256\text{-byte}$ data records**:
1. **Internal Node Capacity (Fan-out $B$):** Each entry takes $8 + 8 = 16\text{ bytes}$.
   $$B = \lfloor 8192 / 16 \rfloor = \mathbf{512\text{ pointers per internal node}}$$
2. **Leaf Node Capacity:** Each record takes $256\text{ bytes}$.
   $$\text{Records per leaf} = \lfloor 8192 / 256 \rfloor = \mathbf{32\text{ records per leaf page}}$$
3. **Tree Height for $10,000,000$ ($10^7$) Records:**
   * Leaf pages needed $= \lceil 10^7 / 32 \rceil = 312,500\text{ leaf pages}$.
   * Level above leaves $= \lceil 312,500 / 512 \rceil = 611\text{ internal nodes}$.
   * Level above that $= \lceil 611 / 512 \rceil = 2\text{ internal nodes}$.
   * Root node $= \mathbf{1\text{ root node}}$.
   * **Total Height = $4$ levels**! Even with $10\text{ million}$ records, locating any record takes at most **$4$ page reads** (and the top 2–3 levels stay pinned in the RAM Buffer Pool, requiring **only $1$ disk I/O**).

---

## 4. Join Execution Algorithms & Normalization

* **GeeksforGeeks Reference:** [Join Algorithms in DBMS – GeeksforGeeks](https://www.geeksforgeeks.org/join-algorithms-in-dbms/) | [Normal Forms in DBMS – GeeksforGeeks](https://www.geeksforgeeks.org/normal-forms-in-dbms/)

### Join Execution Strategies ($M$ and $N$ rows)
* **Nested Loop Join:** $O(M \times N)$ (or $O(M \log N)$ with an index on the inner table). Ideal when the outer table is very small and the inner table has an index on the join key.
* **Hash Join:** $O(M + N)$ time, $O(\min(M, N))$ memory. Builds an in-memory hash table on the smaller relation and probes it while streaming the larger relation. Supports equi-joins (`=`) only.
* **Sort-Merge Join:** $O(M \log M + N \log N)$ to sort both relations on the join key, followed by a linear $O(M + N)$ two-pointer merge. Optimal when inputs are already pre-sorted by B+ tree indexes or output must be sorted.

### Normalization Quick Summary
* **1NF:** All columns hold atomic (indivisible) values; no repeating groups/arrays.
* **2NF:** In 1NF + **no partial dependency** (every non-prime attribute depends on the *entire* composite primary key).
* **3NF:** In 2NF + **no transitive dependency** (no non-prime attribute determines another non-prime attribute: $A \to B \to C$).
* **BCNF (Boyce-Codd Normal Form):** For every non-trivial functional dependency $X \to Y$, $X$ must be a **superkey**.

---

## 5. High-Yield Interview Questions & Follow-Ups

1. **How does MVCC (Multi-Version Concurrency Control) prevent readers from blocking writers?**
   * **Answer:** Instead of overwriting rows in place and holding read locks, MVCC retains older versions of modified rows (via Undo Logs in MySQL InnoDB or tuple `xmin`/`xmax` headers in PostgreSQL). Each transaction receives a **Read View / Snapshot timestamp** and reads only row versions committed before its snapshot began, so readers never block writers and writers never block readers.
2. **What is a Covering Index, and why does it speed up queries?**
   * **Answer:** A secondary B+ tree index that includes **all columns** referenced in a query's `SELECT`, `WHERE`, and `ORDER BY` clauses. The query engine satisfies the entire query directly from the secondary index leaf pages (**Index-Only Scan**), completely avoiding expensive random lookups into the primary clustered table.
3. **When can adding too many indexes hurt database performance?**
   * **Answer:** Every `INSERT`, `UPDATE`, and `DELETE` must update not only the clustered table but also **every secondary B+ tree index** on modified columns—amplifying write I/O, WAL size, lock contention, and buffer pool memory pressure.
