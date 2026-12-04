---
title: "Bloom Filters"
order: 1120
subsection: "HLD Concepts - Databases and Storage"
tags: [hld, system-design, topic-20]
---

# Bloom Filters — Complete SDE2 Interview Guide

A **Bloom Filter** is a space-efficient probabilistic data structure used across storage engines (RocksDB, Cassandra, PostgreSQL), caches (preventing cache penetration), CDNs (one-hit-wonder filtering), and web crawlers to test set membership in $O(k)$ time using just a few bits per item.

You should be able to explain:
- Core guarantee: **No false negatives** (if it says *"not present"*, the item is 100% absent), **tunable false positives** (if it says *"possibly present"*, verify against storage)
- Why standard Bloom filters do **not** support deletion (and how **Counting Bloom Filters** or **Cuckoo Filters** solve deletion)
- Optimal sizing formulas for bit-array size $m$ and hash function count $k$ given expected items $n$ and target false-positive rate $p$
- Production use cases: LSM-Tree SSTable pruning, preventing Cache Penetration, CDN single-request filtering
- Follow-up questions an interviewer might ask

---

## 1. How a Bloom Filter Works

A Bloom Filter consists of an **$m$-bit array** (initialized to all `0`s) and **$k$ independent hash functions** $h_1, h_2, \dots, h_k \in [0, m - 1]$:

```text
Bit Array (m = 10): [ 0 | 1 | 0 | 0 | 1 | 0 | 0 | 1 | 0 | 0 ]
                      0   1   2   3   4   5   6   7   8   9

Insert("user:42"):
  h1("user:42") = 1, h2("user:42") = 4, h3("user:42") = 7  --> Set bits 1, 4, 7 to 1

Query("user:99"):
  h1("user:99") = 1 (1), h2("user:99") = 3 (0!) --> Bit 3 is 0 => DEFINITELY NOT IN SET!

Query("user:77"):
  h1("user:77") = 1 (1), h2("user:77") = 4 (1), h3("user:77") = 7 (1)
  --> All bits are 1 (collided with user:42) => PROBABLY IN SET (False Positive!)
```

---

## 2. Optimal Sizing Math for Interviews

Given expected number of inserted elements $n$ and desired false-positive probability $p$:

1. **Optimal Bit Array Size ($m$):**
   $$m = -\frac{n \ln p}{(\ln 2)^2} \approx -1.44 \cdot n \log_2 p$$
   - Rule of thumb: **~10 bits per element** yields a **~1% false-positive rate ($p = 0.01$)** regardless of whether each key is 16 bytes or 1 KB!
2. **Optimal Number of Hash Functions ($k$):**
   $$k = \frac{m}{n} \ln 2 \approx 0.693 \frac{m}{n}$$
   - At $p = 0.01$ ($m/n \approx 9.6$), $k \approx 7$ hash functions.

### Capacity Example
Storing **100 million** usernames at $p = 1\%$ false-positive rate:
$$m \approx 100 \times 10^6 \times 9.6\text{ bits} = 960\text{ Mbits} = \mathbf{120\text{ MB}}$$
All 100 million existence checks fit inside **120 MB of RAM**!

---

## 3. Production Use Cases in System Design

1. **LSM-Tree SSTable Skip (RocksDB / Cassandra):** Before reading an SSTable from SSD for a key lookup, check its in-memory Bloom filter. If the Bloom filter returns `false`, skip that SSTable completely—eliminating unnecessary disk I/O for non-existent keys.
2. **Preventing Cache Penetration:** Attackers query millions of random non-existent `user_id`s that miss Redis and hammer the SQL database. Checking a Bloom filter in front of Redis rejects non-existent keys in nanoseconds before touching the DB.
3. **CDN One-Hit-Wonder Filtering (Akamai/Cloudflare):** ~70% of web URLs are requested only once ("one-hit wonders"). A CDN only caches an object on SSD after its URL appears in a Bloom filter on a previous request—dramatically reducing SSD wear.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why can't you delete an element from a standard Bloom Filter by clearing its $k$ bits to `0`?**
Because multiple inserted elements share overlapping bit positions! Clearing bit `4` when deleting `"user:42"` would also clear a bit needed by `"user:77"`, introducing **false negatives** and violating the Bloom filter's core guarantee.

**Q2. How do you support deletions in a probabilistic membership filter?**
- **Counting Bloom Filter:** Replace each single bit with a 4-bit counter; increment on insert, decrement on delete (uses $4\times$ more memory; guard against counter overflow).
- **Cuckoo Filter:** Stores compact fingerprints in a cuckoo hash table; supports `delete()`, often uses *less* space than a Bloom filter at $p < 3\%$, and checks only 2 bucket locations.

**Q3. How do you compute $k$ hash functions fast in C++ without running SHA-256 $k$ times?**
Use **Kirsch-Mitzenmacher Double Hashing**: compute just *two* fast 64-bit hashes $h_1(x)$ and $h_2(x)$ (e.g., MurmurHash3 / xxHash), and derive all $k$ indices via:
$$g_i(x) = (h_1(x) + i \cdot h_2(x)) \bmod m \quad \text{for } i = 0, 1, \dots, k - 1$$
It achieves the exact same asymptotic false-positive rate at a fraction of the CPU cost.

**Q4. What happens if you insert $10\times$ more items into a Bloom Filter than the capacity $n$ it was sized for?**
The bit array saturates with `1`s, and the false-positive rate climbs rapidly toward `100%` (degrading into always returning *"possibly present"*—still safe with zero false negatives, but losing its pruning benefit). Use **Scalable Bloom Filters** (chaining new larger bit arrays as old ones fill) when $n$ is unbounded.

**Q5. How do you keep a Bloom Filter synchronized when items are added or removed in the backing database?**
On writes (`INSERT`), update the Bloom filter immediately (or via CDC stream). When items are deleted in the DB, either rebuild the Bloom filter periodically in the background (e.g., nightly snapshot) or use a **Cuckoo / Counting Bloom Filter**.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Core Guarantee** | 0% false negatives; tunable false positives ($p$) |
| **Rule-of-Thumb Sizing** | ~10 bits per item ($k \approx 7$) gives ~1% false-positive rate |
| **Why No Delete** | Bits are shared across keys; clearing a bit causes false negatives |
| **Double Hashing** | $g_i(x) = (h_1(x) + i \cdot h_2(x)) \bmod m$ generates $k$ hashes from 2 |
| **Top Use Cases** | LSM SSTable pruning, Cache Penetration shield, CDN one-hit-wonder filter |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 27 — Bloom Filters (Probabilistic Set Membership)

* **Category:** Database Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** LSM-Tree / SSTables, Cache Penetration, False Positives vs False Negatives, Bit Array & Hash Functions

---

### [Topic 27] 1. Detailed Explanation

A **Bloom filter** is a **space-efficient probabilistic data structure** that tests whether an element is a member of a set with two strict properties:
1. **No False Negatives:** If the Bloom filter says **"definitely not in set"** (`false`), the element is **100% guaranteed absent**.
2. **Possible False Positives:** If the Bloom filter says **"possibly in set"** (`true`), the element **might** be present—or might not (with configurable false-positive probability $p$).

#### How It Works
* Uses a **bit array of `m` bits** (initialized to `0`) and **`k` independent hash functions**, each mapping an item to an index in `[0, m - 1]`:
  * **Insert (`x`):** Set bits `h_1(x), h_2(x), ..., h_k(x)` to `1`.
  * **Query (`x`):** Check bits `h_1(x), h_2(x), ..., h_k(x)`:
    * If **any** bit is `0` $\to$ `x` was **never inserted** (`return false`).
    * If **all** bits are `1` $\to$ `x` is **probably present** (`return true`).
* **Standard Bloom Filter Limitation:** Supports **insert** and **query**, **not deletion** (clearing a bit to `0` could break another overlapping element; use a **Counting Bloom Filter** or **Cuckoo filter** if deletions are required).

---

### [Topic 27] 2. Example with Walkthrough

#### Scenario: Avoiding Expensive Disk Reads on Non-Existent Keys (LSM-Tree & Cache Penetration)
1. **LSM-Tree / SSTables:** Before reading disk-backed SSTable files for key `k`, the storage engine checks each SSTable's in-memory Bloom filter. If `bloom.mightContain(k)` is `false`, it **skips disk I/O for that SSTable completely**—dramatically speeding up point lookups for missing/cold keys.
2. **Preventing Cache Penetration:** Attackers or buggy clients query millions of non-existent IDs (`id = -999999`) that miss both cache and DB. A Bloom filter of valid IDs rejects non-existent IDs up front in $O(k)$ bit ops and $O(1)$ memory, protecting the database from useless queries.

---

### [Topic 27] 3. C++ Example: Bloom Filter Implementation

```cpp
#include <cmath>
#include <cstdint>
#include <functional>
#include <string>
#include <vector>
using namespace std;

class BloomFilter {
private:
    size_t numBits_;
    size_t numHashes_;
    vector<uint64_t> bits_;

    size_t hashAt(const string& item, size_t seed) const {
        // Combine two 64-bit hashes via double hashing: (h1 + seed * h2) mod m
        uint64_t h1 = hash<string>{}(item);
        uint64_t h2 = hash<string>{}(to_string(seed) + "#" + item) | 1ULL;
        uint64_t combined = h1 + static_cast<uint64_t>(seed) * h2;
        return static_cast<size_t>(combined % numBits_);
    }

    void setBit(size_t pos) {
        bits_[pos / 64] |= (1ULL << (pos % 64));
    }

    bool testBit(size_t pos) const {
        return (bits_[pos / 64] & (1ULL << (pos % 64))) != 0ULL;
    }

public:
    BloomFilter(size_t expectedItems, double falsePositiveRate) {
        double ln2 = log(2.0);
        double mDouble = -static_cast<double>(expectedItems) * log(falsePositiveRate) / (ln2 * ln2);
        numBits_ = max<size_t>(64, static_cast<size_t>(ceil(mDouble)));

        double kDouble = (static_cast<double>(numBits_) / static_cast<double>(expectedItems)) * ln2;
        numHashes_ = max<size_t>(1, static_cast<size_t>(llround(kDouble)));

        bits_.assign((numBits_ + 63) / 64, 0ULL);
    }

    void add(const string& item) {
        for (size_t i = 0; i < numHashes_; ++i) {
            setBit(hashAt(item, i));
        }
    }

    bool mightContain(const string& item) const {
        for (size_t i = 0; i < numHashes_; ++i) {
            if (!testBit(hashAt(item, i))) {
                return false; // Definitely not present
            }
        }
        return true; // Probably present
    }
};
```



### [Topic 27] Interview Patterns & When to Apply

Fast Negative Lookups at Massive Scale: Mention a Bloom filter whenever a system does frequent lookups for keys that are often absent—such as checking if a username/short-URL already exists, skipping SSTables in LSM storage engines, or stopping non-existent-key cache penetration.

### [Topic 27] Tradeoffs

AspectBloom FilterExact Hash Set / DB IndexMemory UsageTiny (~10 bits per item for ~1% false-positive rate)Stores full keys/values/pointers (10x–100x+ more memory)AccuracyZero false negatives; tunable non-zero false positivesExact (0% false positives and 0% false negatives)DeletionsNot supported directly in basic Bloom filterSupported directly6. Interview Follow-Ups & Q&AQ: How does increasing k (number of hash functions) affect a Bloom filter?A: Too few hashes increases false positives because fewer bits are set per element; too many hashes sets bits faster so the bit array fills up with 1s sooner, also increasing false positives—optimal $k \approx (m / n) \ln 2$.Q: Can you rebuild or resize a standard Bloom filter dynamically without keeping the original dataset?A: No—because original elements aren't stored and bits can collide, you cannot accurately re-hash existing bit positions into a differently sized array without storing items elsewhere or using a scalable/tiered set of filters.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Optimal Bloom Filter & Counting Bloom Filter (Kirsch-Mitzenmacher Double Hashing) — SDE2 LLD Implementation

We'll implement both a space-optimal **Standard Bloom Filter** and a deletion-capable **Counting Bloom Filter** in C++17 featuring:
1. Automatic optimal bit-size $m$ and hash-count $k$ derivation from `(expectedElements, falsePositiveRate)`
2. Fast **Kirsch-Mitzenmacher Double Hashing** ($h_1 + i \cdot h_2 \bmod m$)
3. Empirical false-positive rate verification harness

---

## 1. Design

```text
BloomFilter
 ├── Automatically computes m = -n * ln(p) / (ln 2)^2 and k = (m / n) * ln 2
 ├── bitArray: std::vector<uint64_t> (64-bit packed bitset)
 ├── add(key) -> sets k bit positions
 └── mightContain(key) -> returns false (100% absent) or true (probably present)

CountingBloomFilter
 ├── counters: std::vector<uint8_t> (saturating 8-bit counters)
 └── add(key), remove(key), mightContain(key)
```

---

## 2. Complete C++17 Code (`bloom_filter.cpp`)

```cpp
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

using namespace std;

// ============================================================
// 1. Space-Optimal Bit-Packed Bloom Filter
// ============================================================

class BloomFilter {
private:
    size_t numBits;
    size_t numHashes;
    vector<uint64_t> words;

    static pair<uint64_t, uint64_t> doubleHash(const string& key) {
        // Two independent 64-bit FNV-1a / Murmur-style mixers
        uint64_t h1 = 14695981039346656037ULL;
        uint64_t h2 = 0x9E3779B97F4A7C15ULL;
        for (unsigned char c : key) {
            h1 ^= static_cast<uint64_t>(c);
            h1 *= 1099511628211ULL;

            h2 ^= static_cast<uint64_t>(c) + 0x9e3779b9ULL + (h2 << 6) + (h2 >> 2);
        }
        // Ensure h2 is odd so step size is coprime to powers of 2
        return {h1, h2 | 1ULL};
    }

    void setBit(size_t pos) {
        words[pos >> 6] |= (1ULL << (pos & 63U));
    }

    bool getBit(size_t pos) const {
        return (words[pos >> 6] & (1ULL << (pos & 63U))) != 0;
    }

public:
    BloomFilter(size_t expectedElements, double falsePositiveRate) {
        if (expectedElements == 0 || falsePositiveRate <= 0.0 || falsePositiveRate >= 1.0) {
            throw invalid_argument("Invalid BloomFilter capacity or false positive rate.");
        }
        const double ln2 = log(2.0);
        double m = -static_cast<double>(expectedElements) * log(falsePositiveRate) / (ln2 * ln2);
        numBits = max<size_t>(64, static_cast<size_t>(ceil(m)));
        numHashes = max<size_t>(1, static_cast<size_t>(round((static_cast<double>(numBits) / expectedElements) * ln2)));
        words.assign((numBits + 63) / 64, 0ULL);
    }

    void add(const string& key) {
        auto [h1, h2] = doubleHash(key);
        for (size_t i = 0; i < numHashes; ++i) {
            size_t idx = static_cast<size_t>((h1 + i * h2) % numBits);
            setBit(idx);
        }
    }

    bool mightContain(const string& key) const {
        auto [h1, h2] = doubleHash(key);
        for (size_t i = 0; i < numHashes; ++i) {
            size_t idx = static_cast<size_t>((h1 + i * h2) % numBits);
            if (!getBit(idx)) {
                return false; // 100% guaranteed not present
            }
        }
        return true; // Probably present
    }

    size_t bitSize() const { return numBits; }
    size_t hashCount() const { return numHashes; }
};

// ============================================================
// 2. Counting Bloom Filter (Supports Safe Deletions)
// ============================================================

class CountingBloomFilter {
private:
    size_t numBuckets;
    size_t numHashes;
    vector<uint8_t> counters;

    static pair<uint64_t, uint64_t> doubleHash(const string& key) {
        uint64_t h1 = 14695981039346656037ULL;
        uint64_t h2 = 0x9E3779B97F4A7C15ULL;
        for (unsigned char c : key) {
            h1 ^= static_cast<uint64_t>(c);
            h1 *= 1099511628211ULL;
            h2 ^= static_cast<uint64_t>(c) + 0x9e3779b9ULL + (h2 << 6) + (h2 >> 2);
        }
        return {h1, h2 | 1ULL};
    }

public:
    CountingBloomFilter(size_t buckets, size_t hashes)
        : numBuckets(buckets), numHashes(hashes), counters(buckets, 0) {}

    void add(const string& key) {
        auto [h1, h2] = doubleHash(key);
        for (size_t i = 0; i < numHashes; ++i) {
            size_t idx = static_cast<size_t>((h1 + i * h2) % numBuckets);
            if (counters[idx] < 255) { // Saturating counter avoids wrap-around overflow
                ++counters[idx];
            }
        }
    }

    void remove(const string& key) {
        if (!mightContain(key)) return;
        auto [h1, h2] = doubleHash(key);
        for (size_t i = 0; i < numHashes; ++i) {
            size_t idx = static_cast<size_t>((h1 + i * h2) % numBuckets);
            if (counters[idx] > 0 && counters[idx] < 255) {
                --counters[idx];
            }
        }
    }

    bool mightContain(const string& key) const {
        auto [h1, h2] = doubleHash(key);
        for (size_t i = 0; i < numHashes; ++i) {
            size_t idx = static_cast<size_t>((h1 + i * h2) % numBuckets);
            if (counters[idx] == 0) return false;
        }
        return true;
    }
};

int main() {
    const size_t N = 10000;
    const double targetFp = 0.01; // 1% target false-positive rate
    BloomFilter bf(N, targetFp);

    cout << "Configured BloomFilter for N=" << N << ", targetFP=" << targetFp
         << " -> bits=" << bf.bitSize() << " (" << (bf.bitSize() / 8) << " bytes)"
         << ", k=" << bf.hashCount() << "\n";

    for (size_t i = 0; i < N; ++i) {
        bf.add("existing_user_" + to_string(i));
    }

    // Verify 0% false negatives
    size_t falseNegatives = 0;
    for (size_t i = 0; i < N; ++i) {
        if (!bf.mightContain("existing_user_" + to_string(i))) ++falseNegatives;
    }

    // Measure empirical false-positive rate on 10,000 absent keys
    size_t falsePositives = 0;
    for (size_t i = 0; i < N; ++i) {
        if (bf.mightContain("absent_user_" + to_string(i))) ++falsePositives;
    }

    cout << "False Negatives: " << falseNegatives << "\n";
    cout << "Empirical False Positive Rate: " << fixed << setprecision(2)
         << (100.0 * falsePositives / N) << "% (target ~1.00%)\n\n";

    // Counting Bloom Filter delete demo
    CountingBloomFilter cbf(1024, 5);
    cbf.add("session:alpha");
    cbf.add("session:beta");
    cbf.remove("session:alpha");
    cout << "CountingBloomFilter after removing session:alpha -> alpha="
         << cbf.mightContain("session:alpha")
         << ", beta=" << cbf.mightContain("session:beta") << "\n";
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -O2 bloom_filter.cpp -o bloom_filter
./bloom_filter
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Bit-Packed `vector<uint64_t>` Storage (`words[pos >> 6] |= (1ULL << (pos & 63U))`):** Avoids `std::vector<bool>` proxy pitfalls while achieving dense 1-bit-per-slot memory layout.
- **Saturating 8-Bit Counters (`counters[idx] < 255`):** Prevents counter wrap-around (`255 -> 0`) in `CountingBloomFilter` under heavy hash collisions, which would otherwise introduce false negatives.
