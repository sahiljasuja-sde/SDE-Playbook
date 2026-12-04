---
title: "Q37: Design a Cloud Object Storage Service (AWS S3)"
order: 1337
subsection: "HLD Examples - Global Systems and Resilience"
tags: [hld, system-design, example, q37]
---

# Q37: Design a Cloud Object Storage Service (AWS S3) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A cloud object storage service stores exabytes of unstructured objects (blobs, backups, media, data lakes) inside buckets with high durability (`99.999999999%` / "eleven nines"), multipart/streaming uploads, versioning/lifecycle policies, and background integrity verification—separating **immutable object/block storage nodes** from **distributed metadata & placement services**.

In Tier-1 interviews (Amazon, Rubrik), Q37 tests **Erasure Coding (e.g., Reed-Solomon `k + m` like `8 + 4`) vs. `3x` replication for storage efficiency & durability**, **background scrubbing & checksums to detect silent disk bitrot**, **multipart uploads & consistent partition indexing at exabyte scale**, and **read-after-write consistency & lifecycle tiering**.

---

## 2. Clarifying Questions to Ask First
Before designing erasure-coded storage nodes and metadata partitions, clarify durability and access patterns:
1. **Durability & Storage Efficiency:** What durability target (`11 nines`) and storage overhead budget are expected for large/cold blobs vs. small/hot objects (`Reed-Solomon erasure coding` vs. `3x replication`)?
2. **Object Sizes & Multipart:** Are objects mostly small (`< 1 MB`), large (`100 MB–multi-GB` via multipart upload), or mixed?
3. **Integrity & Lifecycle:** How do we detect silent disk bitrot, and do we support object versioning, lifecycle transitions (hot -> infrequent -> cold/glacier), and bucket/object ACLs?
4. **Throughput & Scale:** Total exabyte capacity, upload/download bandwidth (`GB/s`), and metadata ops/sec?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a cloud object store holds `10 EB` (`10,000 PB`) of logical data with `500,000` metadata requests/sec and `50 GB/sec` aggregate data streaming throughput:
- **Erasure Coding (`8 + 4` Reed-Solomon) Overhead vs. `3x` Replication:**
  - `3x` replication stores `3` full copies (`3.0x` raw storage = `30 EB` raw for `10 EB` logical data) and tolerates `2` simultaneous replica losses of a `3`-copy set.
  - **`8 + 4` erasure coding** splits a data stripe into `8` data fragments and computes `4` parity fragments (`12` total chunks across `12` failure domains/racks/nodes), using only `12 / 8 = 1.5x` raw storage (`15 EB` raw for `10 EB` logical data—cutting storage cost in half!) while tolerating **up to `4` missing/corrupt fragments** in a stripe and reconstructing lost fragments from any `8` healthy fragments.
- **Small Object Trade-Off:** Very tiny objects (`< a few KB`) can suffer internal fragmentation if each small object creates a full `8+4` stripe across `12` nodes—so small objects are often packed into larger segments/containers first or stored with replication before erasure-coding.

---

## 4. API Design & Data Model

### Object, Multipart & Lifecycle APIs
- **Put / Get Object:** `PUT /v1/buckets/{bucket}/objects/{key}` (with `Content-MD5` / `SHA-256` checksum) and `GET /v1/buckets/{bucket}/objects/{key}`.
- **Multipart Upload:** `POST /v1/buckets/{bucket}/objects/{key}/uploads` $\rightarrow$ `PUT` parts (`part_number=1..N`) $\rightarrow$ `POST .../complete` (assembles manifest atomically so partial/aborted uploads don't leave broken objects).

### Core Metadata & Block/Stripe Models
- **Object Metadata (`(bucket, object_key, version_id)`):** `size_bytes`, `checksum` (`SHA-256`), `storage_class` (`HOT`, `COLD`), `stripe_id` / `block_refs[]`, `created_at`.
- **Stripe / Block Placement Map:** `stripe_id` $\rightarrow$ `scheme` (`RS_8_4` or `REP_3`), `fragments[]` (`fragment_idx`, `storage_node_id`, `disk_id`, `checksum`).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Client] ---> [Front-End / Auth / Router]
                 |-- Metadata ops -> [Partitioned Metadata Store (KV / Raft)]
                 +-- Data stream  -> [Storage Nodes (Erasure Coded Stripes + Local Checksums)]
                                         ^
                    [Background Scrubber & Repair Workers]
                     - Periodically reads blocks & verifies checksums (detects bitrot)
                     - Reconstructs corrupt/lost fragments from surviving peers
```

### Real-World Examples & Industry Patterns
- **Reed-Solomon Erasure Coding (`8 + 4`):** Encodes `8` data blocks into `12` blocks placed across distinct failure domains; any `8` blocks can reconstruct the original data, achieving high durability at `1.5x` overhead vs. `3.0x` for triple replication (at the cost of higher CPU/network during decode/repair).
- **Background Storage Scrubbing:** Physical HDDs/SSDs can suffer silent **bitrot** (flipped bits) that go unnoticed until an object is read years later; continuous background scrubbers scan blocks, verify stored checksums, and trigger repair from parity/replicas before multiple failures compound.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Metadata Indexing from Data Blocks:** *"I'll separate the partitioned Metadata Service (bucket/key/version/stripe map) from Storage Nodes so control operations scale independently of high-bandwidth blob streaming."*
2. **Use Erasure Coding for Capacity Efficiency & Scrubbing for Bitrot:** *"I'll use Reed-Solomon erasure coding (`8+4`) for bulk/cold storage to get high durability at `1.5x` overhead, backed by background checksum scrubbing and auto-repair against bitrot."*
3. **Support Multipart Uploads & Lifecycle Tiering:** *"Large objects use multipart upload with atomic completion manifests, while lifecycle rules transition aging objects to cheaper storage tiers."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: Why choose Erasure Coding (`8+4`) over `3x` replication for multi-petabyte/exabyte storage?
`3x` replication consumes `3.0x` raw disk capacity, whereas an `8+4` Reed-Solomon erasure code needs only `1.5x` raw capacity (`12` fragments for `8` data blocks) while tolerating up to `4` fragment losses per stripe—saving massive hardware cost at exabyte scale, though reconstruction on reads/repairs uses extra CPU and cross-node network reads.

### Follow-Up 2: How do you detect and heal silent bitrot on physical disks?
Store a cryptographic/strong checksum (`SHA-256` / `CRC32C`) alongside each block/fragment and run **background scrubber workers** that continuously read stored blocks across disks, recompute checksums, and if a mismatch is found, reconstruct the bad fragment from healthy parity/data blocks and write a clean copy.

### Follow-Up 3: How do multipart uploads work and why are they needed?
Clients split large files into parts (e.g., `5–100 MB` each), upload parts in parallel (with per-part retries if a single part fails), and call `CompleteMultipartUpload` once all parts succeed—making the object visible atomically only on completion and cleaning up unreferenced parts on abort/timeout.

<!-- HLD_CODE_TAB -->

# Q37: C++17 LLD Implementation & Interview Follow-Ups — Cloud Object Storage Service

## 1. LLD Design Overview
This C++17 implementation models a core **Multipart Object Upload, Stripe/Replica Placement, Checksum Bitrot Scrubber & Self-Healing Repair Engine** with:
- **Multipart Staging & Atomic Commit** (`initiateMultipart`, `uploadPart`, `completeMultipart`) assembling parts into a versioned object only upon completion.
- **Checksum Verification & Bitrot Scrubber/Repair** (`scrubAndRepair`) detecting corrupted blocks (`injectBitrot`) and healing them from a clean reference copy.

---

## 2. Complete C++17 Code (`cloud_object_storage_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <map>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

static uint64_t computeChecksum64(const string& data) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : data) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    return h;
}

struct StoredBlock {
    string blockId;
    string nodeId;
    string data;
    uint64_t expectedChecksum;
};

struct ObjectMeta {
    string bucket;
    string key;
    uint64_t version;
    uint64_t objectChecksum;
    vector<string> blockIds;
};

struct MultipartSession {
    string uploadId;
    string bucket;
    string key;
    map<int, string> partsByNumber;
};

class CloudObjectStorageEngine {
private:
    mutable mutex mtx;
    uint64_t uploadSeq = 500;
    uint64_t blockSeq = 9000;

    // blockId -> StoredBlock across storage nodes
    unordered_map<string, StoredBlock> blocks;
    // (bucket + "/" + key) -> versioned ObjectMeta list
    unordered_map<string, vector<ObjectMeta>> objects;
    // uploadId -> MultipartSession
    unordered_map<string, MultipartSession> multipartSessions;

    string fullKey(const string& bucket, const string& key) const {
        return bucket + "/" + key;
    }

public:
    string initiateMultipart(const string& bucket, const string& key) {
        lock_guard<mutex> lk(mtx);
        string uid = "mpu_" + to_string(++uploadSeq);
        multipartSessions[uid] = MultipartSession{uid, bucket, key, {}};
        return uid;
    }

    bool uploadPart(const string& uploadId, int partNumber, const string& partData) {
        lock_guard<mutex> lk(mtx);
        auto it = multipartSessions.find(uploadId);
        if (it == multipartSessions.end() || partNumber <= 0) return false;
        it->second.partsByNumber[partNumber] = partData;
        return true;
    }

    optional<ObjectMeta> completeMultipart(const string& uploadId, const string& nodeId = "node_s1") {
        lock_guard<mutex> lk(mtx);
        auto it = multipartSessions.find(uploadId);
        if (it == multipartSessions.end() || it->second.partsByNumber.empty()) {
            return nullopt;
        }

        MultipartSession sess = move(it->second);
        multipartSessions.erase(it);

        string assembled;
        vector<string> blkIds;
        for (const auto& [partNum, partBytes] : sess.partsByNumber) {
            (void)partNum;
            assembled += partBytes;
            string bid = "blk_" + to_string(++blockSeq);
            uint64_t csum = computeChecksum64(partBytes);
            blocks[bid] = StoredBlock{bid, nodeId, partBytes, csum};
            blkIds.push_back(bid);
        }

        string fk = fullKey(sess.bucket, sess.key);
        auto& verList = objects[fk];
        uint64_t nextVer = verList.size() + 1;
        ObjectMeta meta{sess.bucket, sess.key, nextVer, computeChecksum64(assembled), blkIds};
        verList.push_back(meta);
        return meta;
    }

    // Simulates silent disk bitrot on a stored block
    void injectBitrot(const string& blockId, const string& corruptedData) {
        lock_guard<mutex> lk(mtx);
        auto it = blocks.find(blockId);
        if (it != blocks.end()) {
            it->second.data = corruptedData; // expectedChecksum stays unchanged -> mismatch!
        }
    }

    // Background scrubber: verifies block checksums and repairs corrupt blocks
    // (using a clean recovery payload supplied by parity/replica reconstruction in LLD)
    size_t scrubAndRepair(const string& blockId, const string& cleanReconstructedData) {
        lock_guard<mutex> lk(mtx);
        auto it = blocks.find(blockId);
        if (it == blocks.end()) return 0;

        StoredBlock& b = it->second;
        uint64_t actual = computeChecksum64(b.data);
        if (actual != b.expectedChecksum) {
            // Bitrot detected! Heal block from reconstructed clean data
            b.data = cleanReconstructedData;
            b.expectedChecksum = computeChecksum64(cleanReconstructedData);
            return 1;
        }
        return 0;
    }

    optional<string> getObject(const string& bucket, const string& key) const {
        lock_guard<mutex> lk(mtx);
        auto it = objects.find(fullKey(bucket, key));
        if (it == objects.end() || it->second.empty()) return nullopt;

        const ObjectMeta& latest = it->second.back();
        string out;
        for (const auto& bid : latest.blockIds) {
            const auto& b = blocks.at(bid);
            if (computeChecksum64(b.data) != b.expectedChecksum) {
                return nullopt; // Corrupt block detected on read
            }
            out += b.data;
        }
        return out;
    }
};

int main() {
    CloudObjectStorageEngine s3;
    string uid = s3.initiateMultipart("prod-backups", "snapshot_2026_12.tar");
    // Out-of-order part arrival (part 2 uploaded before part 1)
    s3.uploadPart(uid, 2, "_PART_TWO_");
    s3.uploadPart(uid, 1, "PART_ONE");

    auto meta = s3.completeMultipart(uid, "storage_node_04");
    cout << "Committed version=" << meta->version << " blocks=" << meta->blockIds.size()
         << " | content=" << s3.getObject("prod-backups", "snapshot_2026_12.tar").value_or("") << "\n";

    // Simulate silent bitrot on first block
    string b1 = meta->blockIds.front();
    s3.injectBitrot(b1, "CORRUPTED_BITS");
    cout << "After bitrot (before scrub) getObject -> "
         << s3.getObject("prod-backups", "snapshot_2026_12.tar").value_or("<CORRUPT_DETECTED>") << "\n";

    // Scrubber detects & repairs block using reconstructed clean data
    size_t repaired = s3.scrubAndRepair(b1, "PART_ONE");
    cout << "Scrubber repaired=" << repaired << " | after scrub getObject -> "
         << s3.getObject("prod-backups", "snapshot_2026_12.tar").value_or("") << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread cloud_object_storage_lld.cpp -o cloud_object_storage_lld
./cloud_object_storage_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Ordered Multipart Assembly (`completeMultipart`):** Uses `std::map<int, string> partsByNumber` so parts uploaded out of order or in parallel assemble in ascending `partNumber` order and become visible only on completion.
- **Checksum Verification & Scrubber (`scrubAndRepair` + `getObject`):** Compares `computeChecksum64(b.data)` against `b.expectedChecksum` to catch silent bitrot and heal corrupted blocks.

### Implementation-Focused Follow-Ups
1. **Why use `std::map<int, string>` keyed by `partNumber` during multipart upload?**
   - Parts can finish in any order over parallel network connections; sorting by `partNumber` guarantees deterministic reassembly of the object.
2. **Why is background scrubbing (`scrubAndRepair`) important even if `getObject` also checks checksums?**
   - Infrequently read/cold objects might not be fetched for months; proactive background scrubbing catches bitrot early while healthy parity/replicas still exist to reconstruct the lost data.
3. **In `completeMultipart`, why append a new `ObjectMeta` to `verList` rather than mutating existing blocks in place?**
   - Object storage treats stored object versions as immutable; versioning and block immutability simplify concurrency, replication, and rollback.
