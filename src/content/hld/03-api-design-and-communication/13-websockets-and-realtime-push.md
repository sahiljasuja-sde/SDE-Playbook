---
title: "WebSockets, Long Polling & Real-Time Push"
order: 1113
subsection: "HLD Concepts - API Design and Communication"
tags: [hld, system-design, topic-13]
---

# WebSockets, Long Polling & Real-Time Push — Complete SDE2 Interview Guide

Real-time features—chat apps, collaborative docs, live order tracking, stock tickers, multiplayer games—require pushing updates from server to client with low latency. In SDE2 interviews, you must compare **Short Polling**, **Long Polling**, **Server-Sent Events (SSE)**, and **WebSockets**, and explain how to scale stateful connections across multiple servers.

You should be able to explain:
- Short Polling vs. Long Polling vs. Server-Sent Events (SSE) vs. WebSockets
- How the WebSocket HTTP `101 Switching Protocols` upgrade handshake and persistent framing work
- Scaling stateful WebSocket connections horizontally (Connection Registry in Redis/Pub-Sub, heartbeats/ping-pong, sticky/routed gateways)
- Backpressure and slow/disconnected client handling
- Follow-up questions an interviewer might ask

---

## 1. Comparing Real-Time Transport Mechanisms

```text
Short Polling:
  Client --GET /updates--> Server (immediate empty/data response every 3s)

Long Polling:
  Client --GET /updates--> Server (holds request open until new event or timeout -> reconnects)

SSE (Server-Sent Events):
  Client --GET /stream (Accept: text/event-stream)--> Server (unidirectional server->client stream over HTTP)

WebSockets:
  Client --HTTP Upgrade: websocket--> Server
  Client <======== Bidirectional Full-Duplex Frames =========> Server
```

| Pattern | Direction | Protocol | Best For | Key Drawback |
| :--- | :--- | :--- | :--- | :--- |
| **Short Polling** | Client pulls periodically | Standard HTTP | Simple low-frequency status checks | Wasted requests & empty responses; delayed updates |
| **Long Polling** | Server holds until event/timeout | Standard HTTP | Legacy environments / fallback where WebSockets fail | Reconnect overhead on every event; server holds open sockets |
| **SSE** | **Server -> Client** (unidirectional) | HTTP (`text/event-stream`) | Live feeds, stock/order status streams, AI token streaming | Client cannot send upstream messages on same stream |
| **WebSockets** | **Bidirectional** (full-duplex) | TCP -> WS upgrade (`ws://`/`wss://`) | Chat, gaming, real-time collaboration, trading terminals | Stateful connections require connection registry & fan-out routing |

---

## 2. Scaling WebSockets Across Multiple Backend Servers

Unlike stateless REST APIs, a WebSocket connection stays pinned to the specific gateway/chat node where the TCP connection terminated. If `User A` is connected to `Gateway-1` and `User B` is connected to `Gateway-2`, how does `User B`'s message reach `User A`?

```text
[User A] <=== WebSocket ===> [Chat Gateway-1]
                                   ^
                                   | (Subscribed to channel user:A)
                             [Redis Pub/Sub / Kafka]
                                   ^
                                   | (Publishes message for user:A)
[User B] <=== WebSocket ===> [Chat Gateway-2]
```

1. Each gateway tracks active local sessions (`userId -> localSocketConn`).
2. A **Presence / Connection Registry** (in Redis) records which gateway node owns each connected user (with TTL heartbeats).
3. When a message targets `user:A`, the sender's node publishes the event to `user:A`'s pub/sub channel or routes via the registry to `Gateway-1`, which pushes the WebSocket frame to `User A`.

---

## 3. SDE2 Interview Follow-Up Questions & Answers

**Q1. How do you detect "half-open" / dead WebSocket connections when a mobile user loses cellular signal without sending a TCP `FIN`?**
Use application-level **Ping / Pong heartbeats** (e.g., server sends `PING` every 20–30s; if no `PONG` returns within `10s`, close the socket and remove the user from the active connection registry). Relying solely on OS TCP keepalive defaults (often 2 hours!) leaves ghost connections and stale online presence for far too long.

**Q2. What happens during a rolling deployment or node crash when 50,000 WebSocket connections are open on a gateway?**
If you kill the process abruptly, all 50,000 clients disconnect at once—and if all 50,000 reconnect simultaneously with zero jitter, they cause a **reconnection storm**. Mitigate via **graceful connection draining** (closing connections in small staggered batches with random backoff/jitter delays on the client, e.g., `reconnectDelay = base + random(0, jitter)`).

**Q3. When would you choose SSE (Server-Sent Events) over WebSockets?**
When communication is primarily **server-to-client** (such as LLM token streaming, live order/delivery tracking, or sports scoreboards) and clients send normal `POST` REST requests for mutations. SSE runs over plain HTTP/1.1 or HTTP/2, works seamlessly through HTTP proxies/CDNs, and has built-in browser automatic reconnection with `Last-Event-ID` replay!

**Q4. Why should you not do raw per-subscriber fan-out in memory on a single node for a 100,000-member chat room?**
If one message in a huge room loops synchronously over 100,000 sockets on one thread, slow/blocked sockets stall delivery to everyone else. Instead, push messages to an async per-connection outbound queue (with a bounded buffer and slow-consumer disconnect/drop policy) and partition fan-out across worker pools.

**Q5. How do you authenticate a WebSocket connection when browsers don't easily let you set custom `Authorization` headers on the native WebSocket API?**
Either authenticate during the initial HTTP upgrade request via a short-lived single-use **auth ticket** in the query/token (`wss://chat.example.com/ws?ticket=xyz`) or via an `HttpOnly` SameSite cookie sent during the handshake—never pass long-lived raw bearer tokens in URLs where access logs/referrers can leak them.

**Q6. What is "backpressure" on a WebSocket server when a client stops reading frames?**
If a client's TCP receive window fills up (`EAGAIN` / `EWOULDBLOCK` on socket write) while the server keeps producing high-frequency updates (e.g., market ticks), buffering infinitely in RAM will OOM the server. Maintain a bounded outbound ring buffer per connection; if exceeded, drop older non-critical frames or close/reset the stalled connection.

---

## 4. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Long Polling** | Holds HTTP request open until event occurs or timeout, then reconnects |
| **SSE** | Unidirectional server-to-client HTTP stream with automatic reconnect + `Last-Event-ID` |
| **WebSockets** | Full-duplex persistent connection upgraded from HTTP (`101 Switching Protocols`) |
| **Cross-Node Delivery** | Uses Pub/Sub or connection registry to route events to the gateway holding recipient |
| **Ping/Pong + Jitter** | Detects dead sockets fast; jitter prevents reconnection storms on restart |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 14 — WebSockets

* **Category:** API Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Full-Duplex Messaging, HTTP Upgrade Handshake, Heartbeats & Reconnection, Stateful Connection Routing

---

### [Topic 14] 1. Detailed Explanation

A **WebSocket** provides a **persistent, full-duplex, bidirectional communication channel** over a **single TCP connection**, allowing both client and server to push messages independently at any time without per-message HTTP request/response header overhead.

#### Lifecycle & Mechanics
1. **HTTP Upgrade Handshake:** Client sends an HTTP `GET` with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key`, and optional `Sec-WebSocket-Protocol` / auth headers; server replies `101 Switching Protocols` to upgrade the socket to WebSocket framing.
2. **Bidirectional Frames:** Once open, both sides exchange lightweight text or binary frames with minimal framing overhead (`2–14 bytes`).
3. **Keep-Alive / Heartbeats & Reconnection:** Idle connections can be silently dropped by NATs, firewalls, or load balancers—clients and servers send periodic `PING`/`PONG` heartbeats and reconnect with exponential backoff + jitter on disconnect.

---

### [Topic 14] 2. Example with Walkthrough

#### Scenario: Real-Time Chat / Live Order Book Ticker
1. User opens chat room `room_55` and upgrades connection to `wss://ws.chat.example.com/v1/stream`.
2. **Connection & Presence Registry:** Gateway node `GW-3` authenticates the user and records `user_101 -> GW-3` (plus subscribed `room_55`) in a distributed presence/routing store (e.g., Redis).
3. When `user_204` sends a message to `room_55`:
   * Chat service persists the message to the database/log and publishes an event to `room_55`'s pub/sub channel.
   * `GW-3` (which holds `user_101`'s open socket) receives the event and pushes a WebSocket frame to `user_101` in milliseconds—no polling required.

---

### [Topic 14] Interview Patterns & When to Apply
* **Use WebSockets** for **bi-directional real-time interactivity**: chat/messaging apps, collaborative cursors/editors, live multiplayer games, and two-way trading terminals.
* **Consider Simpler Alternatives First:** If only the **server pushes** updates to clients (e.g., live notifications, stock price streams, LLM token streaming), **Server-Sent Events (SSE)** over HTTP/2 is often simpler and works natively through standard HTTP proxies/retries; if updates are infrequent (`every 30–60s`), short polling may suffice.

---

### [Topic 14] Tradeoffs
| Aspect | WebSockets | HTTP Polling / SSE |
| :--- | :--- | :--- |
| **Directionality** | Full-duplex (client $\leftrightarrow$ server simultaneously) | Short/long polling is client-initiated; SSE is server $\to$ client |
| **Connection State** | **Stateful** long-lived TCP/TLS sockets per client | Stateless per request (polling) or unidirectional stream (SSE) |
| **Scaling & Rebalancing** | Reconnecting millions of sockets at once creates **reconnection storms**; rolling deploys need graceful draining | Easier load balancing across stateless workers |
| **Firewall / Proxy Compatibility** | Requires L4/L7 proxies supporting `Upgrade` & idle timeouts | SSE/HTTP uses standard HTTP headers/status codes |

---

### [Topic 14] Interview Follow-Ups & Q&A
1. **Q: What happens during a rolling deployment or spike restart when `500,000` clients hold open WebSockets to a gateway cluster?**
   * **A:** If all `500,000` clients reconnect simultaneously without jitter, auth services and connection registries can get overwhelmed; drain connections gradually, spread rollouts across batches, and enforce **jittered exponential backoff** on client reconnects.
2. **Q: How do you guarantee *no messages are lost* if a mobile client's WebSocket drops mid-conversation?**
   * **A:** Assign every message a monotonically increasing `seq_id` (or cursor/timestamp) per conversation/channel; when the client reconnects, it sends its `last_seen_seq_id` and fetches missed messages from history/log storage before resuming live frames.

## Supplemental Guide 53 — Long Polling vs. WebSockets (and Short Polling / SSE)

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** HTTP Request/Response, Persistent Full-Duplex Connections, Connection State & Load Balancing

---

### [Topic 53] 1. Detailed Explanation

* **Short Polling:** Client sends periodic HTTP requests at a fixed interval (`GET /updates` every `5s`) regardless of whether new data exists. Simple, stateless, but wastes bandwidth/QPS when idle and adds up to `interval` delay.
* **Long Polling:** Client sends an HTTP request and the **server holds the connection open** until new data is available or a timeout occurs; client immediately opens a new request once a response arrives. Reduces empty polls and lowers latency compared to short polling, while still using standard HTTP request/response cycles.
* **WebSockets:** Upgrades an HTTP connection once (`101 Switching Protocols`) into a **persistent, bidirectional, full-duplex TCP channel** where both client and server send frames freely with minimal overhead.

---

### [Topic 53] 2. Example with Walkthrough

#### Scenario: Live Order Status Tracker vs. Collaborative Chat
* **Order Status Updates (`Long Polling` or `SSE`):** Status changes only a few times (`PLACED -> PACKED -> OUT_FOR_DELIVERY -> DELIVERED`); long polling or SSE works easily through standard HTTP infrastructure without needing full bidirectional client-to-server push.
* **High-Frequency Chat / Live Trading:** Users send and receive messages continuously in real time $\to$ **WebSockets** avoid repeated HTTP header/handshake overhead and support instant bidirectional frames.

---

### [Topic 53] Interview Patterns & When to Apply
* **Choose WebSockets** when you need **low-latency bidirectional real-time communication** (chat, collaborative editing, multiplayer games, live streams).
* **Choose Long Polling or SSE** when updates are **infrequent/unidirectional** or when you want simpler stateless HTTP/CDN/proxy compatibility without managing stateful socket pools.

---

### [Topic 53] Tradeoffs
| Dimension | Long Polling | WebSockets |
| :--- | :--- | :--- |
| **Communication Direction** | Client-initiated request/response (server replies when ready) | Full-duplex bidirectional frames after initial upgrade |
| **Per-Update Overhead** | New HTTP request/headers & reconnect per event | Tiny WebSocket frame header over an already-open socket |
| **Server & Proxy State** | Short-lived request per event (easier LB rotation) | Long-lived stateful connections; requires graceful drain & reconnect jitter |

---

### [Topic 53] Interview Follow-Ups & Q&A
1. **Q: Why is *Server-Sent Events (SSE)* sometimes preferred over WebSockets for AI chat token streaming or live dashboards?**
   * **A:** Because streaming tokens/updates from server to client is **unidirectional**, and SSE runs over standard HTTP (`text/event-stream`) with automatic browser reconnection and simpler proxy/HTTP/2 support without requiring a WebSocket upgrade handshake.

## Supplemental Guide 58 — Push vs. Pull Architecture (Fan-Out on Write vs. Fan-Out on Read)

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Fan-Out on Write, Fan-Out on Read, Hybrid Feed Generation, Celebrity / Hot-Key Problem

---

### [Topic 58] 1. Detailed Explanation

* **Push Architecture (Fan-Out on Write):** When an event/update occurs (e.g., a user posts or a metric changes), the system **immediately pushes** copies/notifications/feed entries to all interested recipients/subscribers ahead of time so reads are fast.
* **Pull Architecture (Fan-Out on Read):** Producers simply store/publish the event/item; **consumers pull/query** updates or assemble feeds on demand when reading.

---

### [Topic 58] 2. Example with Walkthrough

#### Scenario: News Feed / Timeline Fan-Out (`Push` vs. `Pull` vs. `Hybrid`)
* **Push (Fan-Out on Write):** User `Alice` (`500` followers) posts a photo $\to$ async fan-out workers push `post_id` into `500` follower feed lists in Redis. Reading a timeline is an $O(1)$ slice read (`~5 ms`).
  * **Failure Mode:** If `Cristiano` (`100M` followers) posts once, pushing to `100M` lists triggers a massive write amplification storm!
* **Pull (Fan-Out on Read):** Reading a feed queries followed accounts' recent posts and merges/sorts them at read time—zero write fan-out storm on celebrity posts, but heavier read-time fan-out for users following many active accounts.
* **Hybrid (Best of Both):** **Push** on write for normal users (`< 10k` followers), and **Pull/merge on read** for high-follower / celebrity accounts into the reader's timeline.

---

### [Topic 58] Interview Patterns & When to Apply
* **News Feeds, Notification Fan-Out & Telemetry:** Whenever a producer has **many subscribers/followers**, explicitly analyze **push (fan-out on write)** vs. **pull (fan-out on read)** vs. **hybrid** using subscriber count and read/write ratios.

---

### [Topic 58] Tradeoffs
| Dimension | Push (Fan-Out on Write) | Pull (Fan-Out on Read) |
| :--- | :--- | :--- |
| **Read Latency** | Very fast (precomputed/delivered ahead of time) | Higher (assembles/queries on read) |
| **Write / Fan-Out Amplification** | High when a producer has many followers/subscribers | Low on write; avoids wasted work for inactive readers |
| **Celebrity / Spike Risk** | Can cause huge background fan-out storms | Shifts compute onto read path; can cause read fan-out spikes if uncached |

---

### [Topic 58] Interview Follow-Ups & Q&A
1. **Q: Why is a *hybrid* push/pull model standard in large social feeds?**
   * **A:** Because most users have a modest follower count (where pre-pushing makes timeline reads instantaneous), while a tiny fraction of celebrity accounts have millions of followers (where pre-pushing is prohibitively expensive and many followers may not even read immediately, so merging celebrity posts on read avoids write storms).

<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Real-Time Connection Hub, Heartbeat Monitor & Bounded Outbound Queue — SDE2 LLD Implementation

We'll implement a thread-safe **Real-Time WebSocket Session Hub** in C++17 demonstrating:
1. **Session Registration & Presence Tracking** (`connectSession`, `disconnectSession`, `recordPong`)
2. **Heartbeat Timeout Eviction** (`evictStaleSessions(nowMs, timeoutMs)` pruning connections that missed pongs)
3. **Bounded Per-Session Outbound Queue with Backpressure** (preventing slow/stalled clients from causing unbounded memory growth)
4. **Targeted & Broadcast Fan-Out** (`sendToUser`, `broadcast`)

---

## 1. Design

```text
RealtimeSessionHub (mutex)
 ├── sessionsByUser: userId -> ClientSession
 │     ├── sessionId, gatewayId, lastPongMs
 │     └── outboundQueue (capped at maxQueueDepth -> drops oldest / backpressure on overflow)
 ├── sendToUser(userId, frame, nowMs)
 └── evictTimedOutSessions(nowMs, heartbeatTimeoutMs)
```

---

## 2. Complete C++17 Code (`realtime_session_hub.cpp`)

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

struct OutboundFrame {
    string eventType;
    string payload;
    long long enqueuedAtMs;
};

struct ClientSession {
    string sessionId;
    string userId;
    string gatewayNodeId;
    long long connectedAtMs;
    long long lastPongMs;
    size_t maxQueueDepth;
    deque<OutboundFrame> outboundQueue;
    uint64_t droppedFrames = 0;
};

class RealtimeSessionHub {
private:
    mutable mutex mtx;
    unordered_map<string, ClientSession> sessionsByUser; // userId -> active session
    size_t defaultQueueDepth;

    static bool enqueueFrame(ClientSession& sess, const string& eventType,
                             const string& payload, long long nowMs) {
        if (sess.outboundQueue.size() >= sess.maxQueueDepth) {
            // Backpressure policy: drop oldest frame so memory stays bounded
            sess.outboundQueue.pop_front();
            ++sess.droppedFrames;
            return false;
        }
        sess.outboundQueue.push_back(OutboundFrame{eventType, payload, nowMs});
        return true;
    }

public:
    explicit RealtimeSessionHub(size_t queueDepth = 64)
        : defaultQueueDepth(max<size_t>(1, queueDepth)) {}

    void connectUser(const string& userId, const string& sessionId,
                     const string& gatewayId, long long nowMs,
                     size_t customQueueDepth = 0) {
        lock_guard<mutex> lk(mtx);
        size_t cap = (customQueueDepth > 0) ? customQueueDepth : defaultQueueDepth;
        sessionsByUser[userId] = ClientSession{
            sessionId, userId, gatewayId, nowMs, nowMs, cap, {}, 0
        };
        cout << "[CONNECT] user=" << userId << " session=" << sessionId
             << " gw=" << gatewayId << "\n";
    }

    bool recordPong(const string& userId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = sessionsByUser.find(userId);
        if (it == sessionsByUser.end()) return false;
        it->second.lastPongMs = nowMs;
        return true;
    }

    bool sendToUser(const string& userId, const string& eventType,
                    const string& payload, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto it = sessionsByUser.find(userId);
        if (it == sessionsByUser.end()) {
            cout << "[OFFLINE] user=" << userId << " not connected (route to push/queue)\n";
            return false;
        }
        bool ok = enqueueFrame(it->second, eventType, payload, nowMs);
        if (!ok) {
            cout << "[BACKPRESSURE] Slow consumer user=" << userId
                 << " dropped oldest frame (total dropped=" << it->second.droppedFrames << ")\n";
        }
        return true;
    }

    size_t broadcast(const string& eventType, const string& payload, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        size_t delivered = 0;
        for (auto& [_, sess] : sessionsByUser) {
            enqueueFrame(sess, eventType, payload, nowMs);
            ++delivered;
        }
        return delivered;
    }

    vector<string> evictStaleSessions(long long nowMs, long long heartbeatTimeoutMs) {
        lock_guard<mutex> lk(mtx);
        vector<string> evictedUsers;
        for (auto it = sessionsByUser.begin(); it != sessionsByUser.end();) {
            if ((nowMs - it->second.lastPongMs) > heartbeatTimeoutMs) {
                cout << "[HEARTBEAT TIMEOUT] Evicting user=" << it->first
                     << " (lastPong=" << it->second.lastPongMs << "ms, now=" << nowMs << "ms)\n";
                evictedUsers.push_back(it->first);
                it = sessionsByUser.erase(it);
            } else {
                ++it;
            }
        }
        return evictedUsers;
    }

    size_t drainOutbound(const string& userId, size_t maxBatch = 16) {
        lock_guard<mutex> lk(mtx);
        auto it = sessionsByUser.find(userId);
        if (it == sessionsByUser.end()) return 0;

        size_t sent = 0;
        while (!it->second.outboundQueue.empty() && sent < maxBatch) {
            const auto& f = it->second.outboundQueue.front();
            cout << "  -> [WS SEND -> " << userId << "] (" << f.eventType << ") " << f.payload << "\n";
            it->second.outboundQueue.pop_front();
            ++sent;
        }
        return sent;
    }
};

int main() {
    RealtimeSessionHub hub(/*queueDepth=*/2);

    hub.connectUser("U1", "S-101", "GW-1", 1000);
    hub.connectUser("U2", "S-102", "GW-2", 1000, /*customQueueDepth=*/2);

    // U2 receives 3 bursts without draining -> queue cap=2 triggers backpressure drop
    hub.sendToUser("U2", "msg", "hello-1", 1100);
    hub.sendToUser("U2", "msg", "hello-2", 1101);
    hub.sendToUser("U2", "msg", "hello-3", 1102); // drops oldest ("hello-1")
    hub.drainOutbound("U2");

    // U1 sends pong at t=4000ms; U2 does not -> at t=12000ms (timeout=8000ms), U2 is evicted
    hub.recordPong("U1", 4000);
    hub.evictStaleSessions(12000, 8000);

    hub.sendToUser("U2", "msg", "are you there?", 12005);
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 -pthread realtime_session_hub.cpp -o realtime_session_hub
./realtime_session_hub
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Bounded Outbound Queue (`maxQueueDepth`):** Prevents a stalled client from causing unbounded memory allocation inside `std::deque<OutboundFrame>`.
- **Heartbeat Timeout Eviction (`evictStaleSessions`):** Cleans up zombie sessions that lost network connectivity without sending a clean close frame.
Topic 14: Webhooks & Idempotency
