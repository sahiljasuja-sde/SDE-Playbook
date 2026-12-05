---
title: "Database Indexes & Table Partitioning"
order: 1118
subsection: "HLD Concepts - Databases and Storage"
tags: [hld, system-design, topic-18]
---

# Database Indexes & Table Partitioning — Complete SDE2 Interview Guide

Indexes and partitioning are the highest-leverage tools for turning multi-second full table scans into sub-millisecond lookups. At SDE2 level, you must compare **B+Trees vs. LSM-Trees**, explain **Clustered vs. Non-Clustered Indexes**, **Composite Index column order**, **Covering Indexes**, and **Table Partitioning** (Range, List, Hash).

You should be able to explain:
- How **B+Trees** (read-optimized, in-place page updates) differ from **LSM-Trees** (write-optimized MemTable + SSTables + Compaction)
- Clustered vs. Non-Clustered (Secondary) indexes and bookmark lookup overhead
- Composite index leftmost-prefix rule and Covering Indexes (`INCLUDE`)
- Why indexes slow down writes (`INSERT`/`UPDATE`/`DELETE`) and bloat storage
- Single-node **Table Partitioning** (Range by date, List, Hash) and partition pruning
- Follow-up questions an interviewer might ask

---

## 1. B+Tree vs. LSM-Tree Storage Engines

```text
B+Tree (PostgreSQL, MySQL InnoDB):
         [ 30 | 70 ]              <-- Internal routing keys (high fan-out, 3–4 levels)
        /     |     \
   [10..29]<->[30..69]<->[70..99] <-- Linked leaf pages for fast O(log N + K) range scans

LSM-Tree (RocksDB, Cassandra, ScyllaDB):
   Write -> [WAL] + [In-Memory MemTable (SkipList/RB-Tree)]
                          | (Flush when full)
                          v
            [L0 SSTable] [L0 SSTable]  <-- Immutable sorted disk files
                          | (Background Compaction merges & deduplicates)
                          v
            [L1 SSTables ............] (uses Bloom filters to skip missing keys!)
```

| Dimension | B+Tree | LSM-Tree (Log-Structured Merge-Tree) |
| :--- | :--- | :--- |
| **Write Pattern** | Random in-place 4KB–16KB page updates (higher write amplification on random keys) | Sequential append to WAL + memory insert (ultra-high write throughput) |
| **Read Pattern** | Fast, predictable $O(\log_B N)$ traversal (3–4 page reads) | May check MemTable + multiple SSTable levels (mitigated by Bloom filters & block cache) |
| **Space Amplification** | Internal page fragmentation (~30% free space overhead) | Compaction reclaims deleted/overwritten keys; temporary space spike during compaction |
| **Best Fit** | Read-heavy OLTP, point + range queries (PostgreSQL, MySQL) | Write-heavy ingestion, time-series, wide-column stores (Cassandra, RocksDB) |

---

## 2. Clustered vs. Non-Clustered & Composite Indexes

1. **Clustered Index (e.g., InnoDB Primary Key):** Table rows are physically stored inside the leaf nodes of the primary key B+Tree. Looking up by primary key requires zero extra heap fetches. (Only 1 clustered index per table.)
2. **Non-Clustered (Secondary) Index:** Leaf nodes store `(indexed_column, primary_key_or_tuple_pointer)`. Querying non-indexed columns requires a second lookup into the main table/clustered index ("bookmark/heap lookup").
3. **Covering Index:** Includes all columns needed by `SELECT` (`CREATE INDEX idx_orders_user_status ON orders(user_id, created_at) INCLUDE (total_amount)`), answering the query entirely from index leaves without touching the base table!
4. **Leftmost Prefix Rule:** A composite index on `(A, B, C)` accelerates queries filtering on `(A)`, `(A, B)`, or `(A, B, C)`, **but cannot use the B+Tree order for queries filtering only on `(B)` or `(C)`**.

---

## 3. Single-Node Table Partitioning

Partitioning splits a massive logical table (e.g., `events` with 5 billion rows) into smaller physical sub-tables on the same database server:
- **Range Partitioning:** Split by time (`events_2026_11`, `events_2026_12`). Queries with `WHERE created_at >= '2026-12-01'` skip older partitions (**Partition Pruning**), and dropping old data is an instant `DROP TABLE` instead of an expensive `DELETE` vacuum storm.
- **List Partitioning:** Split by discrete values (`region IN ('IN', 'SG')` vs. `'EU'`).
- **Hash Partitioning:** Split evenly across $K$ partitions (`hash(user_id) % 16`) to reduce B+Tree lock contention.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why are UUIDv4 primary keys bad for InnoDB / B+Tree clustered indexes compared to monotonic IDs (Snowflake / UUIDv7)?**
Random UUIDv4 keys insert into arbitrary leaf pages across the entire B+Tree, causing frequent **page splits**, poor buffer-pool cache locality, and severe random disk I/O. Time-ordered IDs (**UUIDv7** or **Twitter Snowflake**) append monotonically to the rightmost leaf page, keeping hot pages in RAM and avoiding page fragmentation.

**Q2. How do you order columns in a Composite Index `(col1, col2)`?**
Place **equality predicates (`=`) first** and **range/sort predicates (`>`, `<`, `BETWEEN`, `ORDER BY`) second**. For example, for `WHERE user_id = ? AND created_at > ? ORDER BY created_at`, index `(user_id, created_at)`: `user_id = ?` narrows directly to one user's contiguous slice, and `created_at` is already sorted within that slice. Putting `created_at` first prevents using the index efficiently for `user_id`.

**Q3. When will a query optimizer intentionally ignore an existing index and perform a Full Table Scan?**
When the predicate has **low selectivity** (e.g., `WHERE is_active = true` matching 85% of rows). Fetching 85% of rows via random secondary-index heap lookups is far slower than reading the table sequentially in large blocks.

**Q4. What is Read Amplification, Write Amplification, and Space Amplification (RUM Conjecture)?**
- **Read Amplification:** Bytes read from storage divided by logical bytes requested (e.g., checking 5 SSTables for 1 key).
- **Write Amplification:** Bytes written to SSD divided by logical bytes written (e.g., rewriting 16KB B+Tree pages or LSM compaction rewrites).
- **Space Amplification:** Physical disk footprint divided by logical dataset size.
No storage structure minimizes all three simultaneously—B+Trees optimize Read Amplification; LSM-Trees optimize Write Amplification.

**Q5. How do Hash Indexes compare to B+Tree Indexes?**
Hash indexes give $O(1)$ equality lookups (`WHERE email = ?`), **but cannot support range queries (`>`, `<`, `BETWEEN`), prefix `LIKE 'abc%'`, or `ORDER BY`**, and historically lacked WAL crash safety in older PostgreSQL versions. B+Trees handle both equality and ranges efficiently.

**Q6. What is a Partial / Filtered Index, and when is it useful?**
An index built only on rows matching a `WHERE` filter—for example, `CREATE INDEX idx_pending_jobs ON jobs(created_at) WHERE status = 'PENDING'`. If 99.9% of jobs are `'COMPLETED'`, the partial index is $1,000\times$ smaller, fits entirely in RAM, and adds zero overhead when rows transition to `'COMPLETED'`.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **B+Tree** | Balanced high-fanout tree with linked leaf pages; optimal for reads & range scans |
| **LSM-Tree** | Append-only WAL + MemTable + sorted SSTables + compaction; optimal for high writes |
| **Covering Index** | Contains all `SELECT` columns so the engine skips main table heap lookups |
| **Composite Index Rule** | Equality columns first, range/sort columns second (`(user_id, created_at)`) |
| **UUIDv7 / Snowflake** | Monotonic IDs prevent B+Tree random page splits and cache misses |
| **Range Partitioning** | Enables partition pruning on date queries and instant `DROP` retention cleanup |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 23 — Database Indexes (B-Tree, Hash, Composite, Covering & LSM/SSTable Indexes)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** B+ Tree, Index Selectivity & Cardinality, Left-Prefix Rule, Covering Index (Index-Only Scan), Write Amplification

---

### [Topic 23] 1. Detailed Explanation

A **database index** is a secondary data structure (separate from or alongside the base table) that maps indexed column values to row locations (`TID`/primary key) so queries can locate matching rows in **$O(\log N)$** instead of scanning every row ($O(N)$).

#### Common Index Structures & Patterns
1. **B+ Tree Index:** Default in most relational DBs (`PostgreSQL`, `MySQL InnoDB`). Keeps keys sorted in balanced tree nodes with linked leaf pages—supports **equality (`=`, `IN`)**, **range scans (`<`, `<=`, `>`, `>=`, `BETWEEN`)**, **prefix matching (`LIKE 'abc%'`)**, and **pre-sorted `ORDER BY`**.
2. **Hash Index:** $O(1)$ average lookup for **exact equality (`=`)** only; does **not** support range scans (`>`) or ordered `ORDER BY`.
3. **Composite Index `(a, b, c)` & Left-Prefix Rule:**
   * Can serve queries filtering on `(a)`, `(a, b)`, or `(a, b, c)` (and range on the first ranged column).
   * **Cannot** efficiently use `b` or `c` alone without leading column `a`.
   * **Equality-First Ordering Rule:** Place equality predicates (`status = 'PAID'`) before range predicates (`created_at >= ...`) in a composite index when possible.
4. **Covering Index / `INCLUDE`:** Contains all columns needed by a query so the DB can satisfy it directly from the index (**Index-Only Scan**) without fetching heap/table rows.

---

### [Topic 23] 2. Example with Walkthrough

#### Scenario: Indexing `orders(user_id, status, created_at)`
* **Query:**
  ```sql
  SELECT id, total_cents
  FROM orders
  WHERE user_id = 42 AND status = 'PAID'
  ORDER BY created_at DESC
  LIMIT 20;
```

Effective Composite Index: (user_id, status, created_at DESC) (with total_cents included if needed for a covering scan):Seeks directly to user_id = 42 in $O(\log N)$.Narrows to status = 'PAID'.Reads entries already sorted by created_at DESC and stops after 20 rows—no full-table scan and no external sort!

### [Topic 23] Interview Patterns & When to Apply

Write vs. Read Tradeoff: Every index speeds up SELECT (or UPDATE/DELETE WHERE lookups) at the cost of extra disk space and slower INSERT/UPDATE/DELETE because every mutation must also update affected indexes (and in LSM engines, increases write/compaction overhead).Avoid Indexing Low-Cardinality Columns Alone: An index on is_active (true/false — 50/50 split) rarely helps on its own because half the table matches; pair it with a high-selectivity column in a composite index or partial index (WHERE is_active = true).

### [Topic 23] Tradeoffs

AspectAdding More / Wider IndexesFewer / Narrower IndexesRead LatencyMuch faster point lookups, range scans, and sorted LIMIT queriesSlower reads if queries scan large tables or sort in memory/temp diskWrite ThroughputSlower writes; extra index page updates & WAL/compaction I/OFaster writes; lower write amplificationStorage & Memory FootprintConsumes extra disk & buffer-pool cache spaceSmaller index footprint; more buffer pool left for hot data/tables5. Interview Follow-Ups & Q&AQ: Why doesn't a B-tree index help WHERE LOWER(email) = 'a@b.com' or WHERE name LIKE '%smith'?A: A standard B-tree on email stores original casing ('A@B.com'), not LOWER(email)—use a functional/expression index on LOWER(email) instead; a leading wildcard '%smith' cannot seek to a sorted prefix in a B-tree (requires full scan or trigram/full-text index).Q: What is the difference between a clustered index and a secondary (non-clustered) index?A: A clustered index (e.g., primary key in MySQL InnoDB) stores the actual table row data sorted within the index leaf structure (only one per table); a secondary index is a separate structure whose leaf entries point to the primary key (InnoDB) or physical row pointer/TID (PostgreSQL), often requiring a second lookup to fetch non-indexed columns.

## Supplemental Guide 24 — Database Partitioning (Horizontal, Vertical, Range, List & Hash)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Partition Pruning, Archival & Retention, Sharding, Table Maintenance

---

### [Topic 24] 1. Detailed Explanation

**Database partitioning** splits a large logical table or dataset into smaller, more manageable physical **partitions**—either **within a single database instance** (logical/physical table partitions) or **across multiple nodes** (often called **sharding** in distributed systems).

#### Common Partitioning Strategies
1. **Range Partitioning:** Splits rows by contiguous ranges of a key (e.g., `created_at` by month/day, or `user_id` ranges `0–1M`, `1M–2M`). Great for **time-series data, retention/archival (dropping old month partitions instantly), and range queries**, but risks **hot partitions** on the latest active time/ID range.
2. **List Partitioning:** Maps discrete values/categories to partitions (e.g., `region IN ('us-east', 'eu-west')` or `tenant_tier`). Clear isolation by category, though uneven category sizes can create skew.
3. **Hash Partitioning:** Applies `hash(partition_key) % num_partitions` (or consistent hashing) to spread rows **uniformly** across partitions, avoiding single-hot-range writes—at the cost of turning range scans across keys into scatter-gather queries.
4. **Vertical Partitioning (Column Split):** Splits wide tables by columns—e.g., keeping hot metadata `(id, user_id, title, status)` in one table/store and large cold payloads `(description_html, audit_blob)` in another.

---

### [Topic 24] 2. Example with Walkthrough

#### Scenario: Partitioning `events(event_id, user_id, event_type, created_at)` by Month
* Suppose `events` grows by `500M` rows/month (`2 TB`/month).
* Partitioning by `RANGE (created_at)` into monthly child partitions (`events_2026_10`, `events_2026_11`, `events_2026_12`):
  1. **Query Pruning:** A query filtering `created_at >= '2026-12-01'` only scans `events_2026_12` instead of searching years of historical data.
  2. **Fast Retention / Archival:** Expiring 12-month-old data is a metadata `DROP TABLE` / `DETACH PARTITION` operation instead of a massive `DELETE` that bloats dead tuples and stalls I/O.

---

### [Topic 24] Interview Patterns & When to Apply
* **Time-Bounded Logs, Events, Audit Trails & Messages:** Range partitioning on time is a go-to pattern for **partition pruning** and **cheap lifecycle expiration/cold tiering**.
* **High-Write Uniform Distribution:** Hash partitioning on a high-cardinality ID (`user_id`, `order_id`) balances writes across partitions when avoiding hot spots is critical.

---

### [Topic 24] Tradeoffs
| Partitioning Scheme | Strengths | Weaknesses / Risks |
| :--- | :--- | :--- |
| **Range (e.g., by Date)** | Fast range scans, partition pruning, instant old-partition drop/archive | Latest partition gets all current writes (hot spot) |
| **Hash** | Even distribution across partitions; avoids hot ranges | Poor for ordered range queries; adding/removing partitions moves data unless using consistent/bucketed mapping |
| **List** | Clean isolation by region/tenant/status | Skew if one region/tenant dominates traffic |
| **Vertical** | Keeps hot rows compact in memory; isolates large columns | Joins or fetching full records requires stitching across splits |

---

### [Topic 24] Interview Follow-Ups & Q&A
1. **Q: How does *partitioning* differ from *sharding* in system design interviews?**
   * **A:** *Partitioning* is the general concept of dividing data into smaller subsets (often within one DB engine/host to improve index size, pruning, and maintenance); *sharding* specifically refers to **horizontal partitioning across separate database nodes/clusters** to scale write throughput and total storage beyond a single machine.
2. **Q: What happens if a query filters on `user_id = 123` when a table is range-partitioned only by `created_at`?**
   * **A:** Without `created_at` in the predicate, the database cannot prune partitions and must scan across **all** time partitions—so include the partition key in predicates whenever possible or align the partition key with your primary query pattern.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Mini LSM-Tree Storage Engine (WAL + MemTable + Immutable SSTables + Compaction) — SDE2 LLD Implementation

We'll implement a clean **LSM-Tree Key-Value Storage Engine** in C++17 demonstrating how modern write-optimized databases (RocksDB, Cassandra, ScyllaDB) work internally:
1. **Write-Ahead Log (WAL)** durability record tracking
2. **Sorted In-Memory MemTable** (`std::map<string, ValueEntry>`) supporting fast puts, tombstones (deletes), and range scans
3. **Immutable SSTable Flushing** when MemTable reaches `memtableByteLimit`
4. **Tiered/Leveled Compaction** merging multiple SSTables, keeping only the newest version per key, and purging tombstones

---

## 1. Design

```text
MiniLsmEngine
 ├── MemTable: std::map<string, Entry {value, tombstone, seqNo}>
 ├── SSTables: vector<SsTable> (newest -> oldest; each has minKey, maxKey, sorted entries)
 ├── put(k, v) / del(k) -> appends WAL -> inserts MemTable -> flushes to SSTable if full
 ├── get(k) -> checks MemTable -> searches SSTables newest-to-oldest (pruning via [minKey, maxKey])
 └── compact() -> merges all SSTables into 1 deduplicated SSTable & purges tombstones
```

---

## 2. Complete C++17 Code (`mini_lsm_engine.cpp`)

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <map>
#include <optional>
#include <string>
#include <vector>

using namespace std;

struct ValueRecord {
    string value;
    bool tombstone = false;
    uint64_t seqNo = 0;
};

struct SsTable {
    uint64_t id;
    string minKey;
    string maxKey;
    vector<pair<string, ValueRecord>> sortedEntries;

    optional<ValueRecord> get(const string& key) const {
        if (sortedEntries.empty() || key < minKey || key > maxKey) {
            return nullopt; // Zone-map / min-max range pruning
        }
        auto it = lower_bound(
            sortedEntries.begin(), sortedEntries.end(), key,
            [](const pair<string, ValueRecord>& item, const string& k) {
                return item.first < k;
            });
        if (it != sortedEntries.end() && it->first == key) {
            return it->second;
        }
        return nullopt;
    }
};

class MiniLsmEngine {
private:
    size_t memtableMaxEntries;
    uint64_t nextSeqNo = 1;
    uint64_t nextSstId = 1;
    size_t walAppendCount = 0;

    map<string, ValueRecord> memTable;
    vector<SsTable> ssTables; // Ordered oldest -> newest (search from back)

    void flushMemTable() {
        if (memTable.empty()) return;

        SsTable sst;
        sst.id = nextSstId++;
        sst.minKey = memTable.begin()->first;
        sst.maxKey = memTable.rbegin()->first;
        sst.sortedEntries.reserve(memTable.size());

        for (auto& [k, rec] : memTable) {
            sst.sortedEntries.emplace_back(k, move(rec));
        }
        memTable.clear();
        ssTables.push_back(move(sst));
        cout << "[FLUSH] Created SSTable #" << ssTables.back().id
             << " [" << ssTables.back().minKey << " .. " << ssTables.back().maxKey << "]\n";
    }

public:
    explicit MiniLsmEngine(size_t maxEntries = 3)
        : memtableMaxEntries(maxEntries) {}

    void put(const string& key, const string& value) {
        ++walAppendCount;
        memTable[key] = ValueRecord{value, false, nextSeqNo++};
        if (memTable.size() >= memtableMaxEntries) {
            flushMemTable();
        }
    }

    void remove(const string& key) {
        // LSM deletes write a Tombstone marker rather than seeking on disk!
        ++walAppendCount;
        memTable[key] = ValueRecord{"", true, nextSeqNo++};
        if (memTable.size() >= memtableMaxEntries) {
            flushMemTable();
        }
    }

    optional<string> get(const string& key) const {
        // 1. Check active MemTable first
        auto mIt = memTable.find(key);
        if (mIt != memTable.end()) {
            return mIt->second.tombstone ? nullopt : optional<string>(mIt->second.value);
        }

        // 2. Search immutable SSTables from newest to oldest
        for (auto sIt = ssTables.rbegin(); sIt != ssTables.rend(); ++sIt) {
            auto rec = sIt->get(key);
            if (rec.has_value()) {
                return rec->tombstone ? nullopt : optional<string>(rec->value);
            }
        }
        return nullopt;
    }

    // Merges all SSTables, retains highest seqNo per key, and purges tombstones
    void compact() {
        if (ssTables.size() < 2) return;

        map<string, ValueRecord> merged;
        for (const auto& sst : ssTables) {
            for (const auto& [k, rec] : sst.sortedEntries) {
                auto it = merged.find(k);
                if (it == merged.end() || rec.seqNo > it->second.seqNo) {
                    merged[k] = rec;
                }
            }
        }

        SsTable compacted;
        compacted.id = nextSstId++;
        for (auto& [k, rec] : merged) {
            if (!rec.tombstone) { // Safe to drop tombstones during full compaction
                compacted.sortedEntries.emplace_back(k, move(rec));
            }
        }
        if (!compacted.sortedEntries.empty()) {
            compacted.minKey = compacted.sortedEntries.front().first;
            compacted.maxKey = compacted.sortedEntries.back().first;
        }

        size_t oldCount = ssTables.size();
        ssTables.clear();
        if (!compacted.sortedEntries.empty()) {
            ssTables.push_back(move(compacted));
        }
        cout << "[COMPACTION] Merged " << oldCount << " SSTables into 1 (live keys="
             << (ssTables.empty() ? 0 : ssTables[0].sortedEntries.size()) << ")\n";
    }
};

int main() {
    MiniLsmEngine lsm(/*memtableMaxEntries=*/3);

    // Trigger SSTable #1 flush
    lsm.put("user:1", "v1");
    lsm.put("user:2", "v1");
    lsm.put("user:3", "v1");

    // Overwrite user:2 and delete user:1 -> triggers SSTable #2 flush
    lsm.put("user:2", "v2_updated");
    lsm.remove("user:1");
    lsm.put("user:4", "v1");

    cout << "GET user:1 (deleted): " << lsm.get("user:1").value_or("NOT_FOUND") << "\n";
    cout << "GET user:2 (updated): " << lsm.get("user:2").value_or("NOT_FOUND") << "\n";
    cout << "GET user:3 (from SST1): " << lsm.get("user:3").value_or("NOT_FOUND") << "\n\n";

    // Run compaction to reclaim overwritten & tombstoned entries
    lsm.compact();
    cout << "After compaction -> GET user:2: " << lsm.get("user:2").value_or("NOT_FOUND") << "\n";
    cout << "After compaction -> GET user:1: " << lsm.get("user:1").value_or("NOT_FOUND") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 mini_lsm_engine.cpp -o mini_lsm_engine
./mini_lsm_engine
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Append-Only Tombstone Deletes (`remove()`):** Instead of seeking on disk to erase `"user:1"` from SSTable #1, the engine appends a tombstone record with a newer `seqNo`, making deletes $O(\log M)$ in memory and cleaning up disk space lazily during `compact()`.
- **Zone-Map Pruning (`key < minKey || key > maxKey`):** Skips binary-searching SSTables whose key range cannot contain the target key.
Topic 19: Database Sharding & Replication
