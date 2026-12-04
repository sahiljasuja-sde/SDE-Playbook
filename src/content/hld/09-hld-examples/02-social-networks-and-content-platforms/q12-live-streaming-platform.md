---
title: "Q12: Design a Live-Streaming Platform (Twitch)"
order: 1312
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q12]
---

# Q12: Design a Live-Streaming Platform (Twitch) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A live-streaming platform ingests continuous real-time video/audio streams from broadcasters (via RTMP/SRT/WebRTC), transcodes/packages them into low-latency segments or real-time tracks, distributes them globally via CDNs/edge relays, and powers high-concurrency live chat and viewer telemetry for popular streams.

In Tier-1 interviews (Amazon, Meta, etc.), Q12 tests **live ingestion vs. VOD differences (glass-to-glass latency, HLS/LL-HLS/DASH/WebRTC trade-offs)**, **continuous real-time transcoding/packaging pipelines**, **CDN edge caching & hot-stream fan-out**, and **high-throughput live chat & viewer count aggregation**.

---

## 2. Clarifying Questions to Ask First
Before designing ingestion and distribution, clarify target latency and interactive features:
1. **Glass-to-Glass Latency Target:** Is standard live latency (`5–15s` via HLS/DASH), low-latency HLS/DASH (`2–4s`), or sub-second interactive streaming (`< 1s` via WebRTC) required?
2. **Stream Scale & Peak Viewership:** What are peak concurrent live channels and peak viewers on a single viral broadcast (e.g., `500k–1M+` viewers on one stream)?
3. **Interactive Features:** Is real-time live chat (with rate limiting, slow mode, moderation, and message drops/sampling under extreme chat floods) in scope?
4. **Recording / VOD Clipping:** Should live streams automatically archive into VODs or allow instant clip creation?
5. **Ingestion Protocols:** Do creators stream via RTMP/RTMPS/SRT (OBS/encoders) or browser WebRTC?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose `100,000` concurrent live channels and `5M` peak concurrent viewers (`1M` watching a single mega-stream):
- **Ingest Bandwidth:** `100,000` active streams $\times 4\text{ Mbps}$ average ingest bitrate $\approx 400\text{ Gbps}$ aggregate ingress into regional ingest/transcode nodes.
- **Egress / CDN Bandwidth:** `5M` concurrent viewers $\times 2.5\text{ Mbps}$ average playback bitrate $\approx 12.5\text{ Tbps}$ peak egress—handled predominantly by **CDN edge caches** rather than origin servers.
- **Live Chat Fan-Out:** On a `1M`-viewer stream, if `1%` (`10,000` users) send `1` chat message every `5s`, that is `2,000 msgs/sec` *into* the room, which if pushed individually to `1M` viewers would equal `2 billion` message deliveries/sec! This math forces **chat room sharding, batching/throttling, or sampling/slow-mode** on mega-rooms.

---

## 4. API Design & Data Model

### Control & Playback APIs
- **Create / Start Stream Session:** `POST /api/v1/streams` (`{"title": "...", "category": "gaming", "low_latency": true}`) $\rightarrow$ `201 Created` (`{"stream_id": "st_88", "ingest_url": "rtmps://ingest-eu.live.example/app", "stream_key": "sk_..."}`).
- **Stream Metadata & Playback Manifest:** `GET /api/v1/streams/{stream_id}` $\rightarrow$ returns live status, viewer count, chat endpoint, and `manifest_url` (`ll-hls.m3u8` / `mpd`).
- **Live Chat WebSocket / PubSub:** Connect to chat room `room:{stream_id}` with rate-limit/slow-mode enforcement.

### Core Data Models
- **Stream Session (`streams`):** `stream_id` (`PK`), `broadcaster_id`, `state` (`IDLE`, `LIVE`, `ENDED`), `ingest_node_id`, `started_at`, `ended_at`, `manifest_uri`.
- **Segment / Manifest State:** Short rolling window (`2–6s` segments) in object/edge storage with rolling playlist updates and automatic cleanup/archival of old segments.
- **Viewer Counter / Presence:** Sharded/approximated counter (Redis/streaming window) updated periodically rather than per-packet.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
Broadcaster (OBS) --(RTMP/SRT/WebRTC)--> [Regional Ingest Edge]
                                                 |
                                                 v
                                  [Live Transcoder & Packager]
                                   - Multi-bitrate renditions
                                   - 2-6s segments / LL-HLS / DASH
                                                 |
                                                 v
                                  [Origin Shield -> Global CDN]
                                                 |
                                                 v
                                          [Viewer Players]

Live Chat Path (Decoupled from Video):
  [Chatters] --(WSS)--> [Chat Gateways] <-> [Room Pub/Sub / Kafka Shards] -> [Batch/Sample Fanout]
```

### Real-World Examples & Industry Patterns
- **Twitch & Live Video Platforms:** Separate **video ingestion/transcoding/CDN delivery** from **real-time chat & interactive state** so chat spikes or moderation lag never stall video frames, and video CDN load never starves chat connections.
- **LL-HLS / Chunked Transfer & WebRTC:** Standard HLS buffers multi-second segments (`~6–10s`), adding latency; **Low-Latency HLS (LL-HLS)** uses partial segments (`~0.2–0.5s`) and playlist preloading to cut latency to `~2–4s` while keeping CDN cacheability, whereas **WebRTC** targets `< 1s` at higher infrastructure complexity.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Live Video Plane from Chat Plane:** *"I'll keep video ingest, live transcoding/packaging, and CDN segment delivery isolated from the real-time chat system so spikes in one don't degrade the other."*
2. **Design for Real-Time Constraints & CDN Efficiency:** *"Ingest streams hit regional edge nodes, transcode into multi-bitrate segments (`2–6s`, or partial segments for LL-HLS), and fan out via CDN edges so origin servers only serve cache misses."*
3. **Solve Mega-Stream Hotspots:** *"A single viral stream stresses ingest/CDN edges and turns chat into an `N x M` fan-out problem—so I'll use CDN shielding, chat room partitioning/batching, slow mode, and approximate viewer counts."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How does live streaming differ from VOD (Q11), and how do you keep latency low?
In VOD, the entire file exists upfront and is transcoded once into a static/growing archive. In live streaming, media arrives continuously in real time—requiring **low-latency ingest**, **streaming/rolling transcoding**, **short segment durations (`2–6s` or LL-HLS partial segments)**, and **fast manifest updates** so viewers don't fall far behind live action.

### Follow-Up 2: How do you handle live chat when 500,000 viewers are in one channel?
Pushing every single message individually to `500,000` sockets causes massive fan-out overhead and UI churn:
- **Batching / Coalescing:** Flush chat batches every `100–250 ms` on gateway/pub-sub edges rather than per-message syscalls.
- **Rate Limiting & Slow Mode:** Enforce per-user message rate limits and optional per-channel slow mode (`1 msg / Xs`).
- **Sampling / Drop Under Overload:** In extreme chat floods, drop/sample low-priority/non-privileged chat frames at the edge while keeping moderator/subscriber/highlighted messages intact.

### Follow-Up 3: How do you track live viewer counts accurately without hurting performance?
Exact per-viewer state across millions of concurrent connections is expensive. Instead, collect **periodic heartbeats/pings** from players (e.g., every `15–30s`), aggregate via **streaming windows / HyperLogLog / Redis counters** with TTLs, and push smoothed viewer count updates to clients every few seconds.

<!-- HLD_CODE_TAB -->

# Q12: C++17 LLD Implementation & Interview Follow-Ups — Live-Streaming Platform

## 1. LLD Design Overview
This C++17 implementation models a core **Live Stream Ingestion, Rolling Segment Window & Sharded Live Chat Engine** with:
- **Stream Lifecycle & Rolling Segment Window (`maxWindowSegments`)** maintaining latest live segments per rendition and expiring old segments.
- **Chat Room Rate Limiting, Slow Mode & Batched Broadcast Flush** (`flushBatch`) so chat messages are coalesced cleanly for active room listeners.
- **Heartbeat-Based Approximate Active Viewer Count** with TTL expiration.

---

## 2. Complete C++17 Code (`live_streaming_platform_lld.cpp`)

```cpp
#include <cstdint>
#include <deque>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct LiveSegment {
    uint64_t seq;
    string rendition;
    string url;
    long long publishedAtSec;
};

struct ChatEvent {
    string userId;
    string text;
    long long tsSec;
};

class LiveStreamingPlatform {
private:
    mutable mutex mtx;
    size_t maxWindowSegments;

    // streamId -> isLive
    unordered_map<string, bool> streamLive;
    // streamId -> (rendition -> deque of rolling segments)
    unordered_map<string, unordered_map<string, deque<LiveSegment>>> liveSegments;
    // streamId -> next segment seq
    unordered_map<string, uint64_t> nextSegSeq;

    // streamId -> (viewerId -> lastHeartbeatSec)
    unordered_map<string, unordered_map<string, long long>> viewerHeartbeats;
    long long viewerTtlSec = 30;

    // streamId -> pending chat events before batch flush
    unordered_map<string, vector<ChatEvent>> pendingChatBatch;
    // streamId -> (userId -> lastChatSec) for slow mode
    unordered_map<string, unordered_map<string, long long>> lastChatSecByUser;
    // streamId -> slowModeIntervalSec
    unordered_map<string, long long> slowModeSec;

public:
    explicit LiveStreamingPlatform(size_t windowSize = 5)
        : maxWindowSegments(max<size_t>(1, windowSize)) {}

    void startStream(const string& streamId, long long slowModeIntervalSec = 0) {
        lock_guard<mutex> lk(mtx);
        streamLive[streamId] = true;
        slowModeSec[streamId] = max<long long>(0, slowModeIntervalSec);
    }

    void endStream(const string& streamId) {
        lock_guard<mutex> lk(mtx);
        streamLive[streamId] = false;
    }

    void ingestSegment(const string& streamId, const string& rendition, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        if (!streamLive[streamId]) return;

        uint64_t seq = ++nextSegSeq[streamId];
        string url = "[https://cdn-edge.live.example/](https://cdn-edge.live.example/)" + streamId + "/" +
                     rendition + "/chunk_" + to_string(seq) + ".m4s";
        auto& q = liveSegments[streamId][rendition];
        q.push_back(LiveSegment{seq, rendition, url, nowSec});
        while (q.size() > maxWindowSegments) {
            q.pop_front(); // Drop segments outside rolling live window
        }
    }

    vector<LiveSegment> getLivePlaylistWindow(const string& streamId, const string& rendition) const {
        lock_guard<mutex> lk(mtx);
        vector<LiveSegment> out;
        auto sIt = liveSegments.find(streamId);
        if (sIt == liveSegments.end()) return out;
        auto rIt = sIt->second.find(rendition);
        if (rIt == sIt->second.end()) return out;
        for (const auto& seg : rIt->second) out.push_back(seg);
        return out;
    }

    void viewerPing(const string& streamId, const string& viewerId, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        viewerHeartbeats[streamId][viewerId] = nowSec;
    }

    size_t activeViewers(const string& streamId, long long nowSec) const {
        lock_guard<mutex> lk(mtx);
        size_t count = 0;
        auto it = viewerHeartbeats.find(streamId);
        if (it == viewerHeartbeats.end()) return 0;
        for (const auto& [_, lastTs] : it->second) {
            if ((nowSec - lastTs) <= viewerTtlSec) ++count;
        }
        return count;
    }

    bool postChatMessage(const string& streamId, const string& userId,
                         const string& text, long long nowSec) {
        lock_guard<mutex> lk(mtx);
        if (!streamLive[streamId]) return false;

        long long interval = slowModeSec[streamId];
        auto& userLast = lastChatSecByUser[streamId];
        auto uIt = userLast.find(userId);
        if (uIt != userLast.end() && (nowSec - uIt->second) < interval) {
            return false; // Rejected by slow mode
        }

        userLast[userId] = nowSec;
        pendingChatBatch[streamId].push_back(ChatEvent{userId, text, nowSec});
        return true;
    }

    vector<ChatEvent> flushChatBatch(const string& streamId) {
        lock_guard<mutex> lk(mtx);
        vector<ChatEvent> batch = move(pendingChatBatch[streamId]);
        pendingChatBatch[streamId].clear();
        return batch;
    }
};

int main() {
    LiveStreamingPlatform live(/*windowSize=*/3);
    live.startStream("st_101", /*slowModeIntervalSec=*/5);

    // Publish 4 live segments -> rolling window keeps latest 3 (seq 2, 3, 4)
    for (int i = 1; i <= 4; ++i) {
        live.ingestSegment("st_101", "720p", 100 + i * 2);
    }
    auto win = live.getLivePlaylistWindow("st_101", "720p");
    cout << "Rolling window segments (count=" << win.size() << "): first_seq="
         << win.front().seq << " last_seq=" << win.back().seq << "\n";

    live.viewerPing("st_101", "v1", 110);
    live.viewerPing("st_101", "v2", 112);
    live.viewerPing("st_101", "v3", 60); // Stale heartbeat at t=115 -> expired
    cout << "Active viewers at t=115: " << live.activeViewers("st_101", 115) << "\n";

    bool ok1 = live.postChatMessage("st_101", "u_fan", "GG!", 115);
    bool ok2 = live.postChatMessage("st_101", "u_fan", "Spam again", 117); // < 5s slow mode
    auto batch = live.flushChatBatch("st_101");
    cout << "Chat msg1 ok=" << ok1 << " | msg2 slow-mode blocked=" << (!ok2)
         << " | flushed batch size=" << batch.size() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread live_streaming_platform_lld.cpp -o live_streaming_platform_lld
./live_streaming_platform_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Rolling Live Segment Window (`std::deque`):** Keeps only the latest `maxWindowSegments` segments per rendition, matching live playlist behavior without unbounded memory growth.
- **Chat Batching (`flushChatBatch`) + Slow Mode:** Enforces minimum seconds between messages per user (`slowModeIntervalSec`) and collects messages into a batch for efficient broadcast.

### Implementation-Focused Follow-Ups
1. **Why prune `viewerHeartbeats` periodically in addition to checking `(nowSec - lastTs) <= viewerTtlSec` in `activeViewers`?**
   - If millions of viewers join and leave over hours, `viewerHeartbeats[streamId]` could accumulate stale map keys unless expired entries are cleaned up periodically.
2. **How does batching chat messages (`flushChatBatch`) help during a viral broadcast?**
   - Instead of waking network/UI paths per single message during bursts, gateways/brokers can coalesce messages over short intervals and deliver batches with bounded overhead.
3. **If a broadcaster disconnects unexpectedly without calling `endStream`, how should the platform handle it?**
   - Use an ingest heartbeat/stream-timeout detector so if no media frames/segments arrive for `N` seconds, the stream automatically transitions to `ENDED` or `RECONNECTING`.
