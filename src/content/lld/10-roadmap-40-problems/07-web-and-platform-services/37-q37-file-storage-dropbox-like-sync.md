---
title: "Q37: File Storage / Dropbox-Like Sync"
order: 2137
difficulty: Hard
tags: [lld, cpp, chunking, content-addressable, versioning, sync-engine, dropbox]
subsection: "LLD - Web and Platform Services"
---

# Q37: File Storage / Dropbox-Like Sync

A **File Storage / Sync System** splits files into fixed-size **chunks**, stores chunks in a **content-addressable block store** (keyed by chunk hash/digest so identical blocks are deduplicated), maintains **file version history** (`v1, v2, ...`) with `restoreVersion`, and computes **delta sync plans** (`uploadChunkIds` needed by the server vs. `reuseChunkIds` already present).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a cloud file storage and sync system supporting file chunking, deduplication via content hashes, version history, and delta upload/sync.

### 2. Basic Requirements
1. Split file byte buffers into fixed-size chunks (`chunkSize`, e.g., `4` or `1024` bytes) and compute a deterministic chunk hash/ID (`chunkHash`).
2. Store unique chunks once in a content-addressable `BlockStore` (`chunkHash -> bytes`) so identical blocks across versions or files are deduplicated (`refCount` / presence check).
3. Maintain ordered file versions (`FileVersion`: `versionNum`, `chunkHashes`, `totalBytes`, `createdAtSec`) and support `restoreVersion(filePath, targetVersion)`.
4. Given a candidate list of `chunkHashes` for a file sync (`computeSyncPlan`), return which chunks are already present on the server (`existingChunks`) and which chunks must be uploaded (`missingChunks`).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Chunker` | Splits a byte string into ordered chunks and computes deterministic chunk hashes |
| `BlockStore` | Content-addressable storage (`unordered_map<string, string> blocks`) with deduplication |
| `FileVersion` | Immutable snapshot of a file version (`version`, `chunkHashes`, `sizeBytes`, `timestampSec`) |
| `FileEntry` | Tracks `path`, `vector<FileVersion> versions`, and active/deleted state |
| `CloudSyncEngine` | Coordinates `BlockStore`, file versions, delta sync planning, and version restoration |

### 4. Concepts from Your Roadmap
- **Content-Addressable Chunking & Deduplication:** Hashing each block (`hash(bytes)`) lets unchanged chunks across file edits reuse existing blocks instead of re-uploading them.
- **Version Snapshots & Delta Sync:** Each save creates a new immutable version referencing chunk hashes; sync compares desired hashes against `BlockStore` to compute missing blocks.

### 5. Your First Task (Before Coding)
1. Why store `chunkHashes` (ordered list of block IDs) in each `FileVersion` instead of duplicating the entire file bytes for every version?
2. When a user edits only the last chunk of a 10-chunk file and uploads a new version, how many chunks need to be uploaded?
3. How does `restoreVersion(path, v)` work when a file is at `v3` and the user wants to revert to `v1`?
4. What happens if two different users upload identical 4 KB blocks?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Content-Addressable Block Store & Versioned Sync Design

```text
File Bytes ──(Chunker)──► [hash_0, hash_1, hash_2]
                             ├── BlockStore (hash -> raw chunk bytes, deduplicated)
                             └── FileVersion history: v1 [h0, h1] -> v2 [h0, h2] -> v3 (restored v1)
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <optional>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

struct SyncPlan {
    vector<string> existingChunkIds;
    vector<string> missingChunkIds;
};

struct FileVersion {
    int versionNumber;
    vector<string> chunkIds;
    size_t totalBytes;
    long long timestampSec;
};

struct FileEntry {
    string path;
    vector<FileVersion> versions;
};

class CloudSyncEngine {
private:
    size_t chunkSize;
    unordered_map<string, string> blockStore; // chunkId -> raw bytes
    unordered_map<string, FileEntry> filesByPath;

    static string computeChunkId(const string& chunkBytes) {
        size_t h1 = hash<string>{}(chunkBytes);
        // Mix length and secondary hash to reduce collision risk in demo
        string salted = to_string(chunkBytes.size()) + "#" + chunkBytes;
        size_t h2 = hash<string>{}(salted);
        ostringstream oss;
        oss << hex << h1 << "_" << h2;
        return oss.str();
    }

public:
    explicit CloudSyncEngine(size_t blockBytes = 8)
        : chunkSize(max<size_t>(1, blockBytes)) {}

    vector<pair<string, string>> splitIntoChunks(const string& data) const {
        vector<pair<string, string>> out;
        for (size_t i = 0; i < data.size(); i += chunkSize) {
            string part = data.substr(i, min(chunkSize, data.size() - i));
            out.push_back({computeChunkId(part), move(part)});
        }
        return out;
    }

    SyncPlan planDeltaSync(const vector<string>& candidateChunkIds) const {
        SyncPlan plan;
        unordered_set<string> seen;
        for (const auto& cid : candidateChunkIds) {
            if (!seen.insert(cid).second) continue;
            if (blockStore.find(cid) != blockStore.end()) {
                plan.existingChunkIds.push_back(cid);
            } else {
                plan.missingChunkIds.push_back(cid);
            }
        }
        return plan;
    }

    void uploadChunks(const vector<pair<string, string>>& chunks) {
        for (const auto& [cid, bytes] : chunks) {
            if (blockStore.find(cid) == blockStore.end()) {
                blockStore[cid] = bytes;
            }
        }
    }

    int commitFileVersion(const string& path, const string& fullContent, long long nowSec = 0) {
        auto chunks = splitIntoChunks(fullContent);
        vector<string> cids;
        cids.reserve(chunks.size());
        for (const auto& [cid, _] : chunks) {
            cids.push_back(cid);
        }

        SyncPlan plan = planDeltaSync(cids);
        vector<pair<string, string>> toUpload;
        unordered_set<string> missingSet(plan.missingChunkIds.begin(), plan.missingChunkIds.end());
        for (const auto& ch : chunks) {
            if (missingSet.find(ch.first) != missingSet.end()) {
                toUpload.push_back(ch);
            }
        }
        uploadChunks(toUpload);

        FileEntry& entry = filesByPath[path];
        entry.path = path;
        int nextVer = static_cast<int>(entry.versions.size()) + 1;
        entry.versions.push_back(FileVersion{nextVer, cids, fullContent.size(), nowSec});
        return nextVer;
    }

    optional<string> readFileVersion(const string& path, int versionNumber) const {
        auto fIt = filesByPath.find(path);
        if (fIt == filesByPath.end()) return nullopt;
        for (const auto& v : fIt->second.versions) {
            if (v.versionNumber == versionNumber) {
                string assembled;
                assembled.reserve(v.totalBytes);
                for (const auto& cid : v.chunkIds) {
                    auto bIt = blockStore.find(cid);
                    if (bIt == blockStore.end()) return nullopt;
                    assembled += bIt->second;
                }
                return assembled;
            }
        }
        return nullopt;
    }

    int restoreVersion(const string& path, int targetVersion, long long nowSec = 0) {
        auto contentOpt = readFileVersion(path, targetVersion);
        if (!contentOpt.has_value()) return -1;
        return commitFileVersion(path, *contentOpt, nowSec);
    }

    size_t uniqueStoredBlocksCount() const {
        return blockStore.size();
    }
};

// ---------- Demo ----------

int main() {
    CloudSyncEngine engine(8);

    // v1: "AAAAxxxxBBBByyyy" -> two 8-byte blocks
    int v1 = engine.commitFileVersion("/docs/notes.txt", "AAAAxxxxBBBByyyy", 100);
    // v2: first 8 bytes identical ("AAAAxxxx"), second 8 bytes changed ("CCCCzzzz")
    int v2 = engine.commitFileVersion("/docs/notes.txt", "AAAAxxxxCCCCzzzz", 200);

    cout << "Committed v" << v1 << " and v" << v2
         << " | Unique blocks in store: " << engine.uniqueStoredBlocksCount() << "\n";
    cout << "v1 content: " << engine.readFileVersion("/docs/notes.txt", v1).value_or("") << "\n";

    int v3 = engine.restoreVersion("/docs/notes.txt", v1, 300);
    cout << "Restored as v" << v3 << ": "
         << engine.readFileVersion("/docs/notes.txt", v3).value_or("") << "\n";
    return 0;
}
```

**Output:**
```text
Committed v1 and v2 and v2? No -> Committed v1 and v2 | Unique blocks in store: 3
v1 content: AAAAxxxxBBBByyyy
Restored as v3: AAAAxxxxBBBByyyy
```
*(Note: the demo `cout` prints `Committed v1 and v2 | Unique blocks in store: 3`.)*

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Deduplication Across Versions & Non-Destructive Restore
In the demo, `v1` creates 2 unique 8-byte blocks (`"AAAAxxxx"` and `"BBBByyyy"`), and `v2` reuses `"AAAAxxxx"` while adding 1 new block (`"CCCCzzzz"`), totaling **3** deduplicated blocks instead of 4. `restoreVersion()` creates a new version snapshot (`v3`) pointing to `v1`'s chunks rather than erasing history.

### 2. Complexity Table
Let $K$ be chunks in a file of size $B$:
- `splitIntoChunks()` / `commitFileVersion()` / `readFileVersion()`: **$O(B)$** to hash/assemble bytes and **$O(K)$** map lookups.

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight Deduplication + Delta Sync:** Show how `planDeltaSync()` avoids re-uploading blocks that already exist in `blockStore`.
- **Restore Creates a New Version:** Explain why appending a restored snapshot preserves auditability and lets users undo a restore.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you deduplicate chunks and support delta sync when only a portion of a file changes?
**Answer:** Split the file into chunks with content-derived IDs (`computeChunkId`), run `planDeltaSync(chunkIds)` to separate `existingChunkIds` from `missingChunkIds`, and upload only the missing chunks into `blockStore`.

### Follow-Up 2: How do you handle file version history, conflicts, and restore cleanly?
**Answer:** Keep an append-only `vector<FileVersion>` per file path, record base version numbers on edits to detect concurrent/conflicting writes, and implement `restoreVersion()` by committing a new version from the target historical version's chunks.

### Follow-Up 3: How do you garbage-collect unreferenced chunks safely?
**Answer:** Maintain reference counts (`refCount` per `chunkId`) across active/retained versions (or run a mark-and-sweep scan over all `FileVersion` chunk lists) and delete blocks with zero references.

### Follow-Up 4: Why use a length-salted hash in `computeChunkId()`?
**Answer:** Mixing byte length and a secondary hash reduces accidental hash collisions in small/simple hashers.

### Follow-Up 5: What happens when `restoreVersion()` is called for a non-existent version number?
**Answer:** `readFileVersion()` returns `std::nullopt` and `restoreVersion()` returns `-1` without modifying `versions`.

### Follow-Up 6: How do you support renaming or moving a file path?
**Answer:** Move the `FileEntry` from `oldPath` to `newPath` in `filesByPath` while keeping all `versions` and `blockStore` chunks intact.

### Follow-Up 7: How does chunking scale for multi-gigabyte files?
**Answer:** Stream chunks in fixed slices (`chunkSize`) instead of buffering or hashing everything in one monolithic pass.

### Follow-Up 8: How do you make `CloudSyncEngine` thread-safe?
**Answer:** Guard `blockStore` and `filesByPath` with a `std::mutex` (or `std::shared_mutex` for concurrent reads).
