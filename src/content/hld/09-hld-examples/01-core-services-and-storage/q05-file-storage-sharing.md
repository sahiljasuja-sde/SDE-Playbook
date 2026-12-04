---
title: "Q5: Design a File Storage & Sharing Service (Dropbox / Google Drive)"
order: 1305
subsection: "HLD Examples - Core Services and Storage"
tags: [hld, system-design, example, q05]
---

# Q5: Design a File Storage & Sharing Service (Dropbox / Google Drive) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A cloud file storage and sync service lets users upload, organize, share, edit, and sync files across multiple devices—including very large files (up to `50 GB`)—while minimizing bandwidth via **chunking and delta sync**, avoiding redundant storage via **content-addressable deduplication**, and maintaining **multi-device consistency**.

In interviews (e.g., Google, Apple, Rubrik), Q5 tests **file chunking (fixed vs. content-defined rolling hash), Content-Addressable Storage (CAS) & deduplication, metadata vs. block storage split, sync conflicts/versioning, and real-time notifications (long polling / WebSockets)**.

---

## 2. Clarifying Questions to Ask First
1. **File Sizes & Delta Sync:** What are typical and maximum file sizes (e.g., `50 GB`), and do we need block-level delta sync so editing a `10 MB` section of a `10 GB` file only uploads changed chunks?
2. **Version History & Trash:** How many historical versions or retention days do we keep, and do we support soft-delete/restore?
3. **Collaboration Model:** Is this standard single/shared file sync with versioned snapshots or real-time simultaneous co-editing (like Google Docs operational transform / CRDTs)?
4. **Sharing & Permissions:** Do we need user/group ACLs, folder inheritance, and link sharing (`view` / `edit`)?
5. **Consistency & Latency:** How quickly must a change on Device A appear on Device B, and how should concurrent edits on two offline devices be handled?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `50M` DAU, each uploading/modifying `2` files/day on average (`100M` file updates/day), with average file size `2 MB` (and occasional multi-GB files):
- **Raw Daily Ingestion:** `100M * 2 MB` $\approx 200\text{ TB/day}$ before deduplication/compression (or if `10M` active file syncs/day at `1 MB`, `~10 TB/day`—always state your size assumption explicitly!).
- **Chunking Math (`4 MB` chunks):** A `400 MB` file splits into `100` chunks of `4 MB`. If a user modifies `8 MB` in place, only `2` chunks need to be uploaded and re-referenced in the file's chunk manifest.
- **Metadata Volume:** `100M` file/version events/day at `~500 bytes` per metadata/chunk-map record $\approx 50\text{ GB/day}$ of metadata growth (`~18 TB/year` before pruning).

---

## 4. API Design & Data Model

### Core APIs
- **Initiate Upload / Check Missing Chunks:** `POST /api/v1/files/commit-or-plan` (client sends `file_path`, `parent_folder_id`, `base_version_id`, and ordered list of `chunk_sha256` hashes; server returns which chunk hashes are not yet stored + pre-signed upload URLs or block endpoint).
- **Upload Chunk:** `PUT /api/v1/chunks/{chunk_hash}` (idempotent content-addressed upload; `4 MB` block).
- **Download / Sync Changes:** `GET /api/v1/changes?cursor={sync_cursor}` (returns incremental file/folder metadata deltas since `sync_cursor`).
- **Share File/Folder:** `POST /api/v1/shares` (`resource_id`, `principal_id` / `link_token`, `permission`).

### Data Model
- **Chunk Manifest / File Version (`file_versions`):** `file_id`, `version_id`, `ordered_chunk_hashes[]`, `size_bytes`, `created_at`, `author_id`.
- **Content-Addressable Chunk Registry (`chunks`):** `chunk_hash` (`SHA-256` primary key), `blob_uri` (in Object Storage), `size_bytes`, `ref_count` (or GC mark-and-sweep via manifest references).
- **Namespace / Hierarchy (`file_nodes`):** `node_id`, `parent_id`, `name`, `is_folder`, `current_version_id`, `acl_id`, `updated_seq`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Desktop/Mobile Client]
   |-- (1) Chunk file (4MB / rolling hash) + compute SHA-256 hashes
   |-- (2) Query Metadata/Sync Service -> get missing chunk hashes
   |-- (3) Upload ONLY missing chunks -----> [Block / Object Storage (S3)]
   |-- (4) Commit new FileVersion ---------> [Metadata DB (Transactional/KV)]
   +-- (5) Push/Poll delta to peers <----- [Notification / Sync Service]
```

### Real-World Examples & Industry Patterns
- **Dropbox (Magic Pocket & Block/Sync Architecture):** Splits files into blocks, addresses blocks by cryptographic hash (`SHA-256`), deduplicates identical blocks across users, stores immutable blocks in dedicated blob storage, and uses a dedicated metadata/sync tier for fast namespace operations and multi-device delta notifications.
- **Content-Defined Chunking (CDC / Rolling Hash, e.g., Rabin Fingerprints):** Instead of fixed byte offsets (where inserting `1 byte` at byte `0` shifts every subsequent `4 MB` boundary and invalidates all chunks!), rolling hashes pick chunk boundaries based on content patterns so local edits preserve downstream chunk boundaries.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Chunking + CAS Deduplication:** *"I'll split large files into chunks (around `4 MB`, using content-defined rolling hashes for better edit resilience) and identify chunks by `SHA-256`. Before uploading, the client checks which hashes already exist—saving bandwidth on edits and saving storage via deduplication."*
2. **Control/Metadata Plane vs. Data/Blob Plane:** *"Large binary chunks go to object storage, while small file trees, version manifests, and permissions live in a strongly consistent metadata store so renames, moves, and shares are fast and atomic."*
3. **Multi-Device Sync & Conflicts:** *"Each namespace change gets a monotonic revision/cursor; devices sync via cursor deltas + push notifications, and conflicting edits on the same file create a conflicted copy (`File (conflicted copy)`) rather than silently clobbering user work."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you upload only changed parts of a 10 GB file?
1. **Chunking:** Split the `10 GB` file into chunks (`~4 MB` target size). Using **Content-Defined Chunking (CDC / rolling hash)** ensures inserting/deleting bytes near the start doesn't shift all later chunk boundaries.
2. **Hash Comparison:** Compute `SHA-256` per chunk on the client and ask the server which chunk hashes are missing.
3. **Delta Upload:** Upload **only the new/changed chunks**, then commit a new `FileVersion` pointing to the unchanged existing chunk hashes + newly uploaded chunk hashes.

### Follow-Up 2: How do you achieve deduplication across millions of users—and what are its security/accounting caveats?
- **Deduplication:** Because chunk IDs are `SHA-256` digests of chunk content, two users uploading the exact same `4 MB` block share the same underlying blob in object storage.
- **Ref-Counting vs. GC:** Reference counting can suffer from race conditions or cycles if not handled carefully; a safer production pattern is **manifest-based reachability / mark-and-sweep garbage collection** (or transactional ref-count updates paired with background verification) so unreferenced chunks are reclaimed without deleting live files.
- **Cross-User Deduplication Privacy Note:** If an attacker can test whether a `SHA-256` hash already exists without uploading the file, they can probe whether a known file exists on the system—mitigated via per-user/per-org encryption or access-controlled chunk mapping when strict privacy is required.

### Follow-Up 3: How do you keep clients in sync and handle offline edits?
- Maintain a per-user/per-root monotonic `change_seq` / `cursor`. When a client comes online, it fetches changes `> last_seen_cursor` and receives real-time wake-up signals via WebSockets or long polling.
- If Device A and Device B both edit `notes.md` offline from `version = 5`, committing Device A at `version = 6` succeeds, and when Device B tries to commit against `base_version = 5`, the server detects the version conflict and saves Device B's version as a **conflict copy** so no user edit is lost.

<!-- HLD_CODE_TAB -->

# Q5: C++17 LLD Implementation & Interview Follow-Ups — File Storage & Sharing Service

## 1. LLD Design Overview
This C++17 implementation models a core **Chunked Content-Addressable File Storage & Sync Engine** with:
- `Chunker`: Splits byte streams into `chunkSize` blocks and computes deterministic `SHA-256`-style hex digests (`64-char` FNV-1a-expanded digest for self-contained C++17 compilation).
- `CasBlobStore`: Stores unique chunks by `chunkHash` (deduplication) and tracks active references.
- `DriveMetadataService`: Manages `file_id` versions (`versionId -> ordered chunkHashes`), detects stale `baseVersionId` conflicts, and records a monotonic `syncCursor` change log.

---

## 2. Complete C++17 Code (`file_storage_sync_lld.cpp`)

```cpp
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <mutex>
#include <optional>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

// Deterministic 256-bit (64-hex-char) content digest using 4 independent FNV-1a lanes
static string contentHash256Hex(const string& data) {
    uint64_t seeds[4] = {
        14695981039346656037ULL,
        12638153115695167455ULL,
        9482716450918273645ULL,
        17293847561029384751ULL
    };
    uint64_t primes[4] = {
        1099511628211ULL,
        1099511628277ULL,
        1099511628311ULL,
        1099511628333ULL
    };

    for (int lane = 0; lane < 4; ++lane) {
        for (unsigned char c : data) {
            seeds[lane] ^= static_cast<uint64_t>(c) + static_cast<uint64_t>(lane * 17);
            seeds[lane] *= primes[lane];
        }
    }

    ostringstream oss;
    oss << hex << setfill('0');
    for (int lane = 0; lane < 4; ++lane) {
        oss << setw(16) << seeds[lane];
    }
    return oss.str();
}

struct SyncEvent {
    uint64_t cursor;
    string fileId;
    uint64_t versionId;
    string eventType; // "CREATED", "UPDATED", "CONFLICT_COPY"
};

class CasBlobStore {
private:
    unordered_map<string, string> hashToData;

public:
    bool hasChunk(const string& hash) const {
        return hashToData.count(hash) > 0;
    }

    void putChunk(const string& hash, const string& data) {
        if (!hashToData.count(hash)) {
            hashToData[hash] = data;
        }
    }

    size_t uniqueChunkCount() const {
        return hashToData.size();
    }
};

class FileStorageSyncService {
private:
    mutable mutex mtx;
    size_t chunkSizeBytes;
    CasBlobStore blobStore;

    // fileId -> list of versions; each version is a vector of chunkHashes
    unordered_map<string, vector<vector<string>>> fileVersions;
    uint64_t nextCursor = 1;
    vector<SyncEvent> changeLog;

    vector<string> splitIntoChunks(const string& content) const {
        vector<string> chunks;
        for (size_t off = 0; off < content.size(); off += chunkSizeBytes) {
            chunks.push_back(content.substr(off, min(chunkSizeBytes, content.size() - off)));
        }
        if (chunks.empty()) chunks.push_back("");
        return chunks;
    }

public:
    explicit FileStorageSyncService(size_t chunkBytes = 4)
        : chunkSizeBytes(max<size_t>(1, chunkBytes)) {}

    // Returns list of chunk hashes not yet present in CAS store
    vector<string> findMissingChunks(const string& content) const {
        lock_guard<mutex> lk(mtx);
        auto chunks = splitIntoChunks(content);
        vector<string> missing;
        for (const auto& ch : chunks) {
            string h = contentHash256Hex(ch);
            if (!blobStore.hasChunk(h)) {
                missing.push_back(h);
            }
        }
        return missing;
    }

    void uploadChunk(const string& hash, const string& chunkData) {
        lock_guard<mutex> lk(mtx);
        if (contentHash256Hex(chunkData) == hash) {
            blobStore.putChunk(hash, chunkData);
        }
    }

    // Commits a new version; if expectedBaseVersion != currentVersion, creates a conflict copy
    pair<string, uint64_t> commitFile(const string& fileId, const string& content,
                                      uint64_t expectedBaseVersion) {
        lock_guard<mutex> lk(mtx);
        auto chunks = splitIntoChunks(content);
        vector<string> manifest;
        manifest.reserve(chunks.size());

        for (const auto& ch : chunks) {
            string h = contentHash256Hex(ch);
            blobStore.putChunk(h, ch);
            manifest.push_back(h);
        }

        auto& versions = fileVersions[fileId];
        uint64_t currentVer = static_cast<uint64_t>(versions.size());

        string targetFileId = fileId;
        string evType = (currentVer == 0) ? "CREATED" : "UPDATED";

        if (currentVer > 0 && expectedBaseVersion != currentVer) {
            // Concurrent edit conflict -> write conflicted copy
            targetFileId = fileId + "_conflict_v" + to_string(currentVer + 1);
            evType = "CONFLICT_COPY";
            auto& conflictVers = fileVersions[targetFileId];
            conflictVers.push_back(manifest);
            uint64_t cur = nextCursor++;
            changeLog.push_back(SyncEvent{cur, targetFileId, 1, evType});
            return {targetFileId, 1};
        }

        versions.push_back(manifest);
        uint64_t newVer = static_cast<uint64_t>(versions.size());
        uint64_t cur = nextCursor++;
        changeLog.push_back(SyncEvent{cur, targetFileId, newVer, evType});
        return {targetFileId, newVer};
    }

    vector<SyncEvent> getChangesSince(uint64_t afterCursor) const {
        lock_guard<mutex> lk(mtx);
        vector<SyncEvent> out;
        for (const auto& ev : changeLog) {
            if (ev.cursor > afterCursor) {
                out.push_back(ev);
            }
        }
        return out;
    }

    size_t uniqueStoredChunks() const {
        lock_guard<mutex> lk(mtx);
        return blobStore.uniqueChunkCount();
    }
};

int main() {
    FileStorageSyncService drive(/*chunkBytes=*/4);

    // 1. Upload initial file "AAAA_BBBB" (two 4-byte chunks) -> v1
    auto [f1, v1] = drive.commitFile("doc1", "AAAA_BBBB", 0);
    cout << "Committed " << f1 << " v" << v1 << "\n";

    // 2. Edit only second chunk to "AAAA_CCCC" -> first chunk is deduplicated!
    auto missing = drive.findMissingChunks("AAAA_CCCC");
    cout << "Missing chunks for 'AAAA_CCCC': " << missing.size() << " (only changed chunk!)\n";
    auto [f2, v2] = drive.commitFile("doc1", "AAAA_CCCC", 1);
    cout << "Committed " << f2 << " v" << v2
         << " | Total unique chunks in CAS: " << drive.uniqueStoredChunks() << "\n";

    // 3. Stale device tries to commit against baseVersion=1 when current is v2 -> conflict copy
    auto [conflictId, cVer] = drive.commitFile("doc1", "AAAA_ZZZZ", 1);
    cout << "Concurrent stale edit produced: " << conflictId << " (v" << cVer << ")\n";

    auto deltas = drive.getChangesSince(0);
    cout << "Total sync events since cursor 0: " << deltas.size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread file_storage_sync_lld.cpp -o file_storage_sync_lld
./file_storage_sync_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **`findMissingChunks` + `CasBlobStore`:** Breaks content into chunks and computes content hashes so unchanged chunks (`"AAAA"`) are never re-uploaded or duplicated in `hashToData`.
- **Optimistic Base-Version Conflict Check:** Compares `expectedBaseVersion` against `currentVer` on commit; mismatches create a dedicated `*_conflict_v*` entry and emit a `CONFLICT_COPY` sync event.

### Implementation-Focused Follow-Ups
1. **Why does `uploadChunk` recompute and verify `contentHash256Hex(chunkData) == hash` on the server?**
   - Prevents a buggy or malicious client from associating arbitrary or corrupted bytes with a content hash in `CasBlobStore`.
2. **In production, why would you avoid simple reference counting on chunks for garbage collection?**
   - Crash recovery between updating a `fileVersion` manifest and decrementing `ref_count` can leak or prematurely delete chunks; periodic mark-and-sweep from active manifests is safer and easier to audit.
3. **How does fixed-size chunking (`chunkSizeBytes`) differ from rolling-hash chunking when bytes are inserted in the middle of a large file?**
   - Fixed-size chunking shifts byte offsets after the insertion point, changing subsequent chunk hashes; rolling-hash chunking anchors boundaries to content patterns so unchanged tail blocks often keep identical hashes.
