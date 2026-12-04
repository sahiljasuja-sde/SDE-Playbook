---
title: "Q24: Design a Distributed File Storage Service (Google Drive / Dropbox)"
order: 1324
subsection: "HLD Examples - Infrastructure and Platform Services"
tags: [hld, system-design, example, q24]
---

# Q24: Design a Distributed File Storage Service (Google Drive / Dropbox) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A distributed file storage and sync service lets users upload, organize (folders/sharing), version, download, and sync files across multiple devices reliably—using **chunking/block splitting, content-addressed deduplication (SHA-256), delta sync, and metadata/block-store separation** so editing a 10 MB section of a 2 GB file doesn't re-upload the entire 2 GB file.

In Tier-1 interviews (Google, Dropbox, Meta), Q24 tests **file chunking, content-based hashing & deduplication**, **metadata service vs. chunk/object block store separation**, **multi-device sync conflicts, file versioning & delta transfer**, and **strong consistency on metadata/versions vs. high durability/throughput on binary blocks**.

---

## 2. Clarifying Questions to Ask First
Before designing block storage and sync protocols, clarify file and sync semantics:
1. **File Sizes & Sync Scope:** What are typical and max file sizes (e.g., `KB` docs up to `multi-GB` videos/archives), and do we support folders, shared permissions, and file version history?
2. **Delta Sync & Deduplication:** Should we split files into chunks/blocks and hash them (e.g., SHA-256) to deduplicate identical blocks across users/versions and only transfer changed blocks?
3. **Conflict Resolution:** When two devices edit the same file offline and reconnect, how are conflicts resolved (e.g., last-writer-wins vs. creating a `"Conflicted Copy"` version)?
4. **Consistency & Scale:** How many users, files, daily sync/upload events, and what is target metadata vs. block read/write latency?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `100M` users, `20M` active daily sync users, and `50M` file uploads/updates/day averaging `2 MB` net new/changed data per operation (after deduplication):
- **Net Blob Ingestion:** `50M * 2 MB` $\approx 100\text{ TB/day}$ (`~1.15 GB/sec` average blob throughput; `~3–5 GB/sec` peak)—requiring chunked/multipart upload directly to scalable object/block storage + replication/erasure coding.
- **Metadata & Chunk Map Scale:** Suppose a file is split into `4 MB` chunks and has `10` versions over time: `50M` updates/day $\times \sim 2$ chunks average $\approx 100M$ chunk mappings/day. Storing `(file_version_id, chunk_order) -> chunk_hash` and `chunk_hash -> {blob_uri, ref_count/size}` in a sharded metadata store enables instant deduplication and version history without duplicating unchanged blocks.

---

## 4. API Design & Data Model

### Core REST / Sync APIs
- **Init / Commit File Version:** `POST /v1/files/{file_id}/versions` (`Idempotency-Key`, `{"parent_version_id": "v_4", "chunks": [{"order": 0, "sha256": "9f86d0..."}, ...]}`) $\rightarrow$ returns `upload_urls` only for **missing/new `sha256` chunks** (skipping already-uploaded chunks!).
- **Get File Metadata & Chunk Manifest:** `GET /v1/files/{file_id}?version={v}` $\rightarrow$ returns ordered list of `chunk_hash`es and pre-signed/CDN block download URLs.
- **Sync Changes / Delta Feed:** `GET /v1/sync/changes?cursor={sync_cursor}&limit=100` (returns changed/deleted files and folder metadata since `sync_cursor`).

### Core Data Models
- **Files & Versions (`files`, `file_versions`):** `file_id`, `owner_id`, `parent_folder_id`, `name`, `latest_version_id`, `is_deleted`, `version_num`, `content_hash`, `created_at`.
- **File-to-Chunk Manifest (`file_version_chunks`):** `(version_id, chunk_seq)` (`PK`), `chunk_hash` (`SHA-256`).
- **Chunk / Block Store Index (`chunks`):** `chunk_hash` (`PK` — content-addressed), `size_bytes`, `blob_uri` (in Object Storage).

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Desktop / Mobile Client]
   |-- (1) Split file into chunks + compute SHA-256 hashes locally
   |-- (2) Ask Metadata Service which chunk hashes are new -> upload ONLY missing chunks to Block/Object Store
   |-- (3) Commit new file_version manifest (atomic metadata commit)
   +-- (4) Poll / stream change feed -> pull only changed chunks for other devices

Control / Metadata Plane:  [Sync & Metadata Service] -> [Strongly Consistent DB / KV + Cache]
Data / Block Plane:      [Chunk / Object Store (S3 + CDN)] (Content-addressed by SHA-256)
```

### Real-World Examples & Industry Patterns
- **Content-Addressable Block Storage (Dropbox-style):** Naming or indexing blocks by their cryptographic hash (`SHA-256`) means identical blocks across users or revisions share storage naturally, and clients only upload blocks the server doesn't already have.
- **Metadata vs. Data Separation:** Metadata mutations (renames, moves, permissions, atomic version commits) require strong consistency and low latency, whereas multi-MB block transfers stream straight to object storage/CDN.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Metadata from Block Storage:** *"I'll separate the Metadata Service (files, folders, versions, chunk manifests) from Block/Object Storage (raw chunks), having clients chunk files and upload only missing SHA-256 blocks directly to storage."*
2. **Optimize Bandwidth & History:** *"Content-addressed chunks enable deduplication and delta sync—only modified chunks are transferred—while keeping immutable version manifests for rollback and history."*
3. **Handle Multi-Device Sync & Conflicts:** *"Clients sync via a monotonic change cursor, and concurrent offline edits on the same version are surfaced cleanly (e.g., conflict copy) rather than silently clobbering work."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle delta sync and deduplication efficiently?
The client splits the file into chunks (e.g., fixed `4 MB` or content-defined chunks) and computes each chunk's `SHA-256` hash locally. It sends the ordered hash manifest to the Metadata Service, which checks which hashes already exist in the chunk store: unchanged chunks across edits or across users don't need re-uploading, and only new/modified chunks are transferred.

### Follow-Up 2: What happens when User A and User B edit the same file offline and both sync?
Check `base_version_id` when committing a new version: if User A's client already advanced `file.latest_version_id` from `v3` to `v4`, User B's commit based on `v3` detects a version conflict. Instead of silently overwriting User A's changes, the service can either reject/prompt or save User B's changes as a **conflicted copy** (`"report (Conflicted Copy).docx"`) so no work is lost.

### Follow-Up 3: How do you garbage-collect unreferenced chunks safely when files or old versions are deleted?
Deleting a file or version only removes metadata pointers/manifests initially; because multiple versions or users can reference the same `chunk_hash`, background garbage collection uses reference counting or mark-and-sweep (after a grace period so in-flight uploads/reads don't race with deletion) before deleting underlying blobs.

<!-- HLD_CODE_TAB -->

# Q24: C++17 LLD Implementation & Interview Follow-Ups — Distributed File Storage

## 1. LLD Design Overview
This C++17 implementation models a core **Content-Addressed Chunk Store, File Versioning, Delta Upload Planner & Conflict-Aware Sync Engine** with:
- **Content-Addressed Chunk Deduplication** (`storeChunkIfAbsent` keyed by hash) tracking chunk data and reference counts.
- **Delta Upload Planning & Atomic Version Commit** (`planMissingChunks`, `commitVersion`) detecting stale `expectedBaseVersion` conflicts and recording monotonic sync change events.

---

## 2. Complete C++17 Code (`distributed_file_storage_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

// Simple deterministic FNV-1a hex hash stand-in for SHA-256 in LLD simulation
static string contentHash(const string& data) {
    uint64_t h = 14695981039346656037ULL;
    for (unsigned char c : data) {
        h ^= static_cast<uint64_t>(c);
        h *= 1099511628211ULL;
    }
    char buf[17];
    snprintf(buf, sizeof(buf), "%016llx", static_cast<unsigned long long>(h));
    return string("chk_") + buf;
}

struct FileVersion {
    uint64_t versionNum;
    vector<string> chunkHashes;
    string authorId;
    long long tsSec;
};

struct FileEntry {
    string fileId;
    string name;
    uint64_t latestVersion = 0;
    vector<FileVersion> versions;
    bool deleted = false;
};

struct SyncEvent {
    uint64_t cursor;
    string fileId;
    uint64_t versionNum;
    string action; // CREATED, UPDATED, CONFLICT_COPY, DELETED
};

class DistributedFileStore {
private:
    mutable mutex mtx;
    uint64_t fileSeq = 100;
    uint64_t syncCursor = 0;

    // chunkHash -> {blobData, refCount}
    unordered_map<string, pair<string, size_t>> chunkStore;
    unordered_map<string, FileEntry> files;
    vector<SyncEvent> changeLog;

public:
    string createFile(const string& name, const string& authorId,
                      const vector<string>& chunkBlobs, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        string fid = "file_" + to_string(++fileSeq);
        FileEntry entry;
        entry.fileId = fid;
        entry.name = name;

        vector<string> hashes;
        hashes.reserve(chunkBlobs.size());
        for (const auto& blob : chunkBlobs) {
            string h = contentHash(blob);
            auto& [storedBlob, refs] = chunkStore[h];
            if (refs == 0) storedBlob = blob;
            ++refs;
            hashes.push_back(h);
        }

        entry.latestVersion = 1;
        entry.versions.push_back(FileVersion{1, hashes, authorId, nowSec});
        files[fid] = move(entry);
        changeLog.push_back(SyncEvent{++syncCursor, fid, 1, "CREATED"});
        return fid;
    }

    // Returns which chunk hashes in the candidate list are NOT yet present in chunkStore
    vector<string> findMissingChunks(const vector<string>& candidateHashes) const {
        lock_guard<mutex> lk(mtx);
        vector<string> missing;
        unordered_set<string> seen;
        for (const auto& h : candidateHashes) {
            if (!chunkStore.count(h) && seen.insert(h).second) {
                missing.push_back(h);
            }
        }
        return missing;
    }

    void putChunk(const string& hash, const string& blob) {
        lock_guard<mutex> lk(mtx);
        if (contentHash(blob) != hash) return;
        auto& [storedBlob, refs] = chunkStore[hash];
        if (storedBlob.empty()) storedBlob = blob;
        (void)refs;
    }

    // Commits a new version if expectedBaseVersion matches latestVersion;
    // otherwise creates a conflict copy file so neither edit is lost.
    pair<string, uint64_t> commitVersion(const string& fileId,
                                         uint64_t expectedBaseVersion,
                                         const vector<string>& newChunkHashes,
                                         const string& authorId,
                                         long long nowSec) {
        lock_guard<mutex> lk(mtx);
        auto it = files.find(fileId);
        if (it == files.end() || it->second.deleted) {
            return {"", 0};
        }

        // Verify all chunks exist in store
        for (const auto& h : newChunkHashes) {
            if (!chunkStore.count(h)) {
                return {"", 0};
            }
        }

        FileEntry& f = it->second;
        if (f.latestVersion != expectedBaseVersion) {
            // Concurrent edit conflict -> save as conflict copy
            string conflictName = f.name + " (Conflicted Copy by " + authorId + ")";
            string cid = "file_" + to_string(++fileSeq);
            FileEntry centry;
            centry.fileId = cid;
            centry.name = conflictName;
            centry.latestVersion = 1;
            centry.versions.push_back(FileVersion{1, newChunkHashes, authorId, nowSec});
            for (const auto& h : newChunkHashes) {
                ++chunkStore[h].second;
            }
            files[cid] = move(centry);
            changeLog.push_back(SyncEvent{++syncCursor, cid, 1, "CONFLICT_COPY"});
            return {cid, 1};
        }

        uint64_t nextVer = ++f.latestVersion;
        f.versions.push_back(FileVersion{nextVer, newChunkHashes, authorId, nowSec});
        for (const auto& h : newChunkHashes) {
            ++chunkStore[h].second;
        }
        changeLog.push_back(SyncEvent{++syncCursor, fileId, nextVer, "UPDATED"});
        return {fileId, nextVer};
    }

    vector<SyncEvent> getChangesSince(uint64_t afterCursor) const {
        lock_guard<mutex> lk(mtx);
        vector<SyncEvent> out;
        for (const auto& ev : changeLog) {
            if (ev.cursor > afterCursor) out.push_back(ev);
        }
        return out;
    }

    size_t uniqueChunkCount() const {
        lock_guard<mutex> lk(mtx);
        return chunkStore.size();
    }
};

int main() {
    DistributedFileStore store;
    string b0 = "chunk_zero_unchanged";
    string b1_v1 = "chunk_one_v1";
    string b1_v2 = "chunk_one_v2_edited";

    string fid = store.createFile("spec.md", "dev_a", {b0, b1_v1}, 100);
    cout << "Created " << fid << " | uniqueChunks=" << store.uniqueChunkCount() << "\n";

    // Delta edit by dev_a based on v1: b0 is unchanged, b1_v2 is new
    string h0 = contentHash(b0);
    string h1_v2 = contentHash(b1_v2);
    auto missing = store.findMissingChunks({h0, h1_v2});
    cout << "Missing chunks to upload: " << missing.size() << " (" << missing.front() << ")\n";
    store.putChunk(h1_v2, b1_v2);
    auto [resFidA, verA] = store.commitVersion(fid, /*expectedBaseVersion=*/1, {h0, h1_v2}, "dev_a", 110);
    cout << "dev_a committed -> file=" << resFidA << " v=" << verA << "\n";

    // Concurrent stale edit by dev_b also based on v1 -> creates conflict copy instead of overwriting v2!
    string b1_b = "chunk_one_from_dev_b";
    string h1_b = contentHash(b1_b);
    store.putChunk(h1_b, b1_b);
    auto [resFidB, verB] = store.commitVersion(fid, /*expectedBaseVersion=*/1, {h0, h1_b}, "dev_b", 112);
    cout << "dev_b stale edit -> created conflict copy file=" << resFidB << " v=" << verB
         << " | total sync events=" << store.getChangesSince(0).size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread distributed_file_storage_lld.cpp -o distributed_file_storage_lld
./distributed_file_storage_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Delta Chunk Upload (`findMissingChunks` + `putChunk`):** Only chunk hashes absent from `chunkStore` need to be uploaded; identical chunks (`b0`) are reused immediately.
- **Conflict Copy on Stale `expectedBaseVersion`:** When `f.latestVersion != expectedBaseVersion`, `commitVersion` creates a new conflict-copy file entry rather than clobbering the newer version.

### Implementation-Focused Follow-Ups
1. **Why is `putChunk` verifying `contentHash(blob) == hash` important?**
   - Prevents a malicious or buggy client from claiming a blob matches a `SHA-256` hash when its contents differ, preserving content-addressed integrity.
2. **Why increment `refs` on `chunkStore[h]` for each version that references `h`?**
   - Tracks how many versions reference that chunk so garbage collection won't delete a chunk still needed by an older version or shared file.
3. **In `getChangesSince(afterCursor)`, how do clients handle syncing after being offline for weeks?**
   - Clients persist their last-seen `syncCursor` and pull incremental `SyncEvent`s in batches (or do a full metadata snapshot resync if the change log was compacted/trimmed past `afterCursor`).
