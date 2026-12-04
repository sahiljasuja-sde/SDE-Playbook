---
title: "Q11: Design a Video Streaming Platform (YouTube / Netflix)"
order: 1311
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q11]
---

# Q11: Design a Video Streaming Platform (YouTube / Netflix) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A Video-on-Demand (VOD) streaming platform lets creators/publishers upload large video files, transcodes them into **multiple resolutions and bitrates (e.g., 4K, 1080p, 720p, 480p, 360p)**, generates **Adaptive Bitrate (ABR) manifests (HLS / DASH)**, and streams short video segments over a **global CDN** with minimal startup delay and zero buffering. The roadmap highlights a demanding ingestion rate such as **`500` hours of video uploaded per minute**.

In Tier-1 interviews (Google, Netflix, Apple), Q11 tests **resumable chunked uploads + parallel chunk-level transcoding DAGs**, **Adaptive Bitrate Streaming (HLS `.m3u8` / DASH `.mpd`)**, **multi-tier CDN caching & object storage**, and **fault tolerance so a failure at 90% of a multi-hour video doesn't restart from scratch**.

---

## 2. Clarifying Questions to Ask First
Before designing the transcoding DAG and CDN delivery path, clarify product scope:
1. **VOD vs. Live:** Is the focus **Video-on-Demand (VOD)** uploads/playback or low-latency live streaming?
2. **Resolutions, Codecs & DRM:** Which resolutions/bitrates (`480p` to `4K`, H.264/HEVC/AV1) are needed, and is DRM encryption (Widevine/FairPlay) required?
3. **Upload & Playback SLA:** What is the max video size/duration, and what are target time-to-first-frame (TTFF) and rebuffer rate?
4. **Search & Recommendations:** Are video metadata search and personalized recommendations in scope or separate downstream systems?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose **`500` hours of video are uploaded per minute**:
- **Video Minutes Ingested:** `500 * 60` $\approx 30,000\text{ minutes of video/min}$ (`1.8M` video minutes/hour; `43.2M` video minutes/day).
- **Raw & Transcoded Storage:**
  - Suppose `1` hour of raw camera/creator video averages `~2 GB` (varies widely by codec/bitrate): `500 hours/min * 2 GB` $\approx 1\text{ TB of raw video/min}$ (`60 TB/hour` or `~1.44 PB/day` raw—illustrating why massive object storage + tiered/cold storage + ABR ladders are critical!).
  - Across `4–5` ABR renditions (`1080p`, `720p`, `480p`, `360p`) split into `4–10s` segments, transcoded output is stored in object storage and served via **CDN edge caches** (`95%+` hit rate on popular videos).
- **Transcoding Compute:** Parallelizing independent `10s` GOP-aligned chunks across worker pools lets `500` video-hours/min be transcoded concurrently without single-machine bottlenecks.

---

## 4. API Design & Data Model

### REST APIs
- **Initiate Resumable Multipart Upload:** `POST /api/v1/videos/uploads` (`{"title": "...", "file_size_bytes": ..., "chunk_size_bytes": 5242880}`) $\rightarrow$ `201 Created` (`{"upload_id": "up_55", "part_urls": [...]}`).
- **Complete Upload & Trigger Transcode:** `POST /api/v1/videos/uploads/{upload_id}/complete` $\rightarrow$ `202 Accepted` (`{"video_id": "vid_901", "status": "TRANSCODING"}`).
- **Playback Manifest:** `GET /api/v1/videos/{video_id}/master.m3u8` (returns HLS master playlist pointing to bitrate variant playlists and `.ts`/`.m4s` segments).

### Data Model
- **Video Metadata (`videos`):** `video_id` (`PK`), `creator_id`, `title`, `duration_sec`, `status` (`UPLOADING`, `TRANSCODING`, `READY`, `FAILED`), `raw_blob_uri`, `manifest_uri`, `created_at`.
- **Transcode Job / Segment Tracking (`transcode_tasks`):** `video_id`, `chunk_idx`, `profile` (`720p_2500k`, `1080p_5000k`), `state` (`PENDING`, `RUNNING`, `DONE`, `FAILED`), `attempts`, `output_segment_uri`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Upload & Transcoding Pipeline:
  [Creator Client] --(Chunked / Resumable Upload)--> [Upload Service] -> [Raw Object Storage]
                                                                               |
                                                        (Split into ~10s chunks + DAG tasks)
                                                                               v
                                                                   [Transcoding Worker Pool]
                                                                    (720p, 1080p, 4K, AV1)
                                                                               |
                                                                               v
                                                        [Processed Segments + HLS/DASH Manifests]

Playback & CDN Delivery Path:
  [Viewer Player] --(1) Fetch master.m3u8 & variant playlist--> [CDN Edge PoP]
       |                                                            ^ (Miss)
       +------------(2) Measure bandwidth & fetch .m4s/.ts -------+---> [Origin / Object Store]
```

### Real-World Examples & Industry Patterns
- **YouTube & Netflix Streaming Pipelines:** Break media into small time-bounded segments (`2–10s`), encode multiple bitrate/resolution ladders, serve manifests and immutable segments over **CDNs**, and let the client **Adaptive Bitrate (ABR)** player switch bitrates dynamically based on measured throughput and buffer level.
- **Chunk-Level Transcoding DAG:** Splitting a long video into independent chunks (aligned at keyframes/GOP boundaries) turns a single fragile 2-hour job into hundreds of small parallel tasks—so if one chunk worker fails at `90%`, only that failed chunk task retries.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Resumable Chunked Upload + Parallel Transcoding:** *"I'll use chunked/resumable uploads into object storage, split raw video into ~10-second chunks for parallel transcoding across resolutions/bitrates, and persist per-chunk task state so retries only redo failed chunks."*
2. **ABR Streaming + CDN Edge:** *"I'll generate HLS/DASH manifests with multiple bitrate renditions and serve immutable segments through a CDN so the player adapts smoothly to changing bandwidth without rebuffering."*
3. **Decouple Readiness from Upload:** *"Videos transition from `TRANSCODING` to `READY` once required base renditions complete, while optional higher tiers (like 4K) can finish asynchronously."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you avoid re-transcoding an entire 2-hour video when transcoding fails at 90%?
Split the raw video into **independent chunks (e.g., 10-second segments)** (ideally aligned on clean closed GOP / keyframe boundaries) and model transcoding as a **DAG of small chunk-profile tasks** tracked in a job state store. If a worker crashes or times out on chunk `#480` at `90%` progress, chunks `#1..#479` are already durably saved in object storage and only chunk `#480` is retried on another worker.

### Follow-Up 2: How does the client player dynamically adapt video quality when network bandwidth drops?
In **HLS / DASH**, the video is split into small time segments across multiple bitrate tracks (`360p`, `720p`, `1080p`, `4K`). The client player continuously monitors **segment download duration / measured throughput** and **current playback buffer level**: if bandwidth drops or buffer runs low, the player requests the *next* segment from a lower-bitrate variant track; if bandwidth recovers and buffer is healthy, it steps up to a higher-bitrate track seamlessly.

### Follow-Up 3: Why are HLS/DASH video segments so CDN-friendly?
Each segment (`.m4s` / `.ts`) is small, immutable, and addressed by a unique URL—meaning CDN edge PoPs cache hot segments aggressively and serve most playback traffic close to viewers with high cache hit ratios.

<!-- HLD_CODE_TAB -->

# Q11: C++17 LLD Implementation & Interview Follow-Ups — Video Streaming Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Chunked Video Transcoding DAG & ABR Manifest Generator** with:
- **Chunk-Level Task Tracking (`(chunkIdx, profile)`)** so a simulated worker failure on one chunk only retries that failed task rather than restarting the whole video.
- **HLS Master & Variant Manifest Generation** (`master.m3u8` + bitrate rendition selection based on measured client bandwidth).

---

## 2. Complete C++17 Code (`video_streaming_abr_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class TaskState { PENDING, DONE, FAILED };

struct RenditionProfile {
    string name;         // e.g., "360p", "720p", "1080p"
    int bitrateKbps;     // e.g., 800, 2500, 5000
    string resolution;
};

struct ChunkTaskKey {
    int chunkIdx;
    string profileName;

    bool operator==(const ChunkTaskKey& o) const {
        return chunkIdx == o.chunkIdx && profileName == o.profileName;
    }
};

struct ChunkTaskKeyHash {
    size_t operator()(const ChunkTaskKey& k) const {
        return hash<int>()(k.chunkIdx) ^ (hash<string>()(k.profileName) << 1);
    }
};

class TranscodePipeline {
private:
    mutable mutex mtx;
    string videoId;
    int totalChunks;
    vector<RenditionProfile> profiles;
    unordered_map<ChunkTaskKey, TaskState, ChunkTaskKeyHash> taskStates;
    unordered_map<ChunkTaskKey, string, ChunkTaskKeyHash> segmentUrls;

public:
    TranscodePipeline(string vid, int numChunks, vector<RenditionProfile> ladder)
        : videoId(move(vid)), totalChunks(max(1, numChunks)), profiles(move(ladder)) {
        for (int c = 0; c < totalChunks; ++c) {
            for (const auto& p : profiles) {
                taskStates[ChunkTaskKey{c, p.name}] = TaskState::PENDING;
            }
        }
    }

    // Runs pending/failed tasks; workerFailFn(chunkIdx, profileName) simulates transient worker failure
    template <typename FailFn>
    void runPendingOrFailed(FailFn&& workerFailFn) {
        lock_guard<mutex> lk(mtx);
        for (auto& [key, state] : taskStates) {
            if (state == TaskState::DONE) continue; // Already transcoded chunk is preserved!

            if (workerFailFn(key.chunkIdx, key.profileName)) {
                state = TaskState::FAILED;
                cout << "[FAIL] video=" << videoId << " chunk=" << key.chunkIdx
                     << " profile=" << key.profileName << "\n";
            } else {
                state = TaskState::DONE;
                segmentUrls[key] = "https://cdn.vid.example/" + videoId + "/" +
                                   key.profileName + "/seg_" + to_string(key.chunkIdx) + ".m4s";
            }
        }
    }

    size_t completedCount() const {
        lock_guard<mutex> lk(mtx);
        size_t done = 0;
        for (const auto& [_, st] : taskStates) {
            if (st == TaskState::DONE) ++done;
        }
        return done;
    }

    // Selects highest rendition whose bitrate fits within 80% of measured bandwidth
    RenditionProfile selectAbrRendition(int measuredBandwidthKbps) const {
        lock_guard<mutex> lk(mtx);
        double safeBudget = 0.80 * static_cast<double>(measuredBandwidthKbps);
        RenditionProfile chosen = profiles.front();
        for (const auto& p : profiles) {
            if (static_cast<double>(p.bitrateKbps) <= safeBudget) {
                chosen = p;
            }
        }
        return chosen;
    }

    string generateMasterManifest() const {
        lock_guard<mutex> lk(mtx);
        string m3u8 = "#EXTM3U\n";
        for (const auto& p : profiles) {
            m3u8 += "#EXT-X-STREAM-INF:BANDWIDTH=" + to_string(p.bitrateKbps * 1000) +
                    ",RESOLUTION=" + p.resolution + "\n" +
                    videoId + "_" + p.name + "_playlist.m3u8\n";
        }
        return m3u8;
    }
};

int main() {
    vector<RenditionProfile> ladder = {
        {"360p", 800, "640x360"},
        {"720p", 2500, "1280x720"},
        {"1080p", 5000, "1920x1080"}
    };

    TranscodePipeline job("vid_777", /*numChunks=*/4, ladder); // 12 tasks total

    // Pass 1: Fail specifically on chunk 2, profile "1080p"
    job.runPendingOrFailed([](int chunkIdx, const string& prof) {
        return (chunkIdx == 2 && prof == "1080p");
    });
    cout << "After Pass 1 -> completed=" << job.completedCount() << "/12\n";

    // Pass 2: Retry only failed/pending tasks; previously DONE tasks are untouched
    job.runPendingOrFailed([](int, const string&) { return false; });
    cout << "After Pass 2 -> completed=" << job.completedCount() << "/12\n";

    cout << "ABR at 6500 kbps -> " << job.selectAbrRendition(6500).name << "\n";
    cout << "ABR at 1100 kbps (bandwidth drop) -> " << job.selectAbrRendition(1100).name << "\n";
    cout << "\nMaster Manifest:\n" << job.generateMasterManifest();
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread video_streaming_abr_lld.cpp -o video_streaming_abr_lld
./video_streaming_abr_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Independent `(chunkIdx, profileName)` Tasks:** Skips any task already marked `TaskState::DONE`, so a failure on `(chunk=2, "1080p")` does not waste compute re-encoding other chunks or profiles.
- **ABR Bitrate Selection (`selectAbrRendition`):** Applies an `80%` headroom factor against measured bandwidth so bitrate switches stay conservative and avoid rebuffering.

### Implementation-Focused Follow-Ups
1. **In a real video pipeline, why must chunk splits respect video GOP (Group of Pictures) / keyframe boundaries?**
   - Decoding a video chunk requires an intra-coded keyframe (I-frame) at the start of the segment; splitting mid-GOP without keyframe alignment can cause visual artifacts or decoding errors at segment boundaries.
2. **Why does `selectAbrRendition` use `0.80 * measuredBandwidthKbps` instead of picking `bitrateKbps <= measuredBandwidthKbps`?**
   - Network throughput fluctuates dynamically; leaving a safety margin reduces the chance of a segment download taking longer than its playback duration and stalling the player buffer.
3. **How can a video become viewable sooner before all renditions (`4K`, `1080p`) finish?**
   - Prioritize lower/standard renditions (`360p`/`720p`) first and publish the manifest incrementally as chunks/renditions complete rather than blocking playback until every single resolution is finished.
