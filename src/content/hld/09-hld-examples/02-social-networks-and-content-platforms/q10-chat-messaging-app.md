---
title: "Q10: Design a Chat and Messaging Application (WhatsApp / Slack)"
order: 1310
subsection: "HLD Examples - Social Networks and Content Platforms"
tags: [hld, system-design, example, q10]
---

# Q10: Design a Chat and Messaging Application (WhatsApp / Slack) — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A real-time chat and messaging application supports 1-on-1 direct messages and group conversations (up to ~500 members) with low-latency delivery (`< 100 ms`), presence/read/delivery receipts, multi-device sync, and durable offline message queueing for `50M` concurrent connected users.

In Tier-1 interviews (Meta, Amazon, Google), Q10 tests **stateful WebSocket gateway routing & connection management**, **per-conversation monotonic message ordering & sequence numbers**, **wide-column message storage partitioned by conversation/channel ID**, **offline queuing + push notifications (APNs/FCM)**, and **end-to-end encryption (E2EE) vs. server-side search/indexing trade-offs**.

---

## 2. Clarifying Questions to Ask First
Before sketching gateways and storage, clarify core product and security requirements:
1. **Chat Scope & Group Size:** Are 1-on-1 chats, group chats (e.g., up to 500 members), and channels/threads in scope?
2. **Encryption & Search:** Is **End-to-End Encryption (E2EE)** required (meaning the server stores opaque ciphertext and cannot run full-text search on message bodies), or server-encrypted messages with search?
3. **Multi-Device & Offline Delivery:** How many devices can a single user have active simultaneously, and how long must undelivered messages be buffered for offline users?
4. **Receipts & Presence:** Do we need `SENT`, `DELIVERED`, and `READ` receipts plus real-time `ONLINE/LAST_SEEN` presence?
5. **Latency & Scale:** Target `< 100 ms` online message hop and `50M` concurrent connections.

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Given `50M` concurrent connected users:
- **Gateway Connections:** Suppose each WebSocket gateway node handles `~50,000–100,000` concurrent persistent TCP/TLS connections (tuned file descriptors, epoll/kqueue/event-loop threads). `50M` connections at `50k/node` $\approx 1,000$ gateway nodes (or `500` at `100k/node`).
- **Message Throughput:** Suppose `50M` concurrent users average `40` messages/day each $\approx 2\text{ billion}$ messages/day (`~23,148` avg msgs/sec; `~100,000+` peak msgs/sec during bursts).
- **Message Storage Growth:** At `~250 bytes` average record size (`conversation_id`, `seq_no`, `sender_id`, `timestamp`, `payload`, `type`), `2B` messages/day $\approx 500\text{ GB/day}$ (`~182 TB/year` raw before replication/compression).
- **Presence Heartbeats:** If `50M` clients send a lightweight heartbeat every `30s`, that is `~1.67M` heartbeats/sec—so presence updates should be coalesced/throttled (e.g., TTL keys in Redis + batching/debouncing state transitions) rather than hammering a relational DB on every ping.

---

## 4. API Design & Data Model

### WebSocket & REST APIs
- **Connect WebSocket:** `WSS /v1/chat/ws?token={jwt}&device_id={dev_1}` (authenticated upgrade + periodic `PING/PONG` heartbeats).
- **Send Message (WS frame or `POST /v1/conversations/{conv_id}/messages`):**
  - Client sends `{"client_msg_id": "uuid-1", "conversation_id": "c_99", "payload": "..."}` (`client_msg_id` provides idempotency on retry).
  - Server assigns monotonic `seq_no` + `server_ts`, persists message, ACKs `SENT`, and pushes to online recipients/devices.
- **Sync / History:** `GET /v1/conversations/{conv_id}/messages?after_seq={last_seq}&limit=50` (for catch-up on reconnect or multi-device sync).

### Data Model
- **Messages Table (Wide-Column — Cassandra / HBase / ScyllaDB):**
  - Partition Key: `conversation_id` (or `conversation_id` + time bucket for ultra-large chats so partitions don't grow unboundedly).
  - Clustering Key: `seq_no` (`BIGINT` monotonically increasing per conversation, descending for recent history).
  - Columns: `message_id`, `sender_id`, `created_at_ms`, `payload`, `status`.
- **User Device Sessions & Routing (`user_devices` in Redis/KV):** Maps `(user_id, device_id) -> {gateway_node_id, last_seen_seq, status}`.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[Sender Device] --(WSS)--> [WS Gateway A]
                               |
                 (1) Persist + Assign seq_no per conversation
                               v
                      [Chat / Sequencer Service] ---> [Messages DB (Wide-Column)]
                               |
                 +-------------+-------------+
                 | (Recipient online?)       | (Recipient offline?)
                 v                           v
      [Session Registry: user -> GW]    [Offline Queue + Push (APNs/FCM)]
                 |
                 v
     [WS Gateway B] --(WSS push)--> [Recipient Device(s)]
```

### Real-World Examples & Industry Patterns
- **WhatsApp & Slack Messaging Architectures:** Combine persistent stateful connection gateways (Erlang/Elixir/C++/Go/Netty edge nodes), a distributed session/routing map (`user -> gateway`), an append-ordered message store keyed by conversation, and APNs/FCM push fan-out when no active socket is connected.
- **Monotonic Per-Conversation Sequence Numbers:** Relying purely on client clocks causes out-of-order messages across devices; assigning a monotonic `seq_no` per conversation on the server (or per-room sequencer) gives an unambiguous total order per chat room.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Separate Connection Routing from Message Persistence:** *"With 50M concurrent WebSockets, I'll use a stateless/thin routing control plane backed by a session directory (`user_id -> gateway_id`) so any gateway can deliver incoming messages to the recipient's active gateway."*
2. **Guarantee Ordering & Idempotency:** *"Clients attach a `client_msg_id` for retry idempotency, and the server assigns a monotonic `seq_no` per conversation before persisting to a wide-column store partitioned by `conversation_id`."*
3. **Handle Offline Users & Presence Efficiently:** *"If a recipient has no active connection, we persist the message and trigger APNs/FCM push; for presence heartbeats, I'll use TTL keys with debounced status changes rather than synchronous DB writes per heartbeat."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you handle 50M concurrent active WebSocket connections across gateway servers?
- Scale out **WebSocket Gateway** nodes horizontally behind an L4/L7 load balancer, tuning OS limits (`ulimit -n`, TCP buffers) and event-driven non-blocking I/O.
- Maintain a **Session / Connection Registry** (in Redis Cluster / distributed KV) mapping `(user_id, device_id) -> gateway_instance_addr` (with TTL refreshed on heartbeats). When a message arrives for `user_id`, the router looks up `user_id`'s active gateway(s) and forwards the frame over an internal RPC/stream to that gateway.

### Follow-Up 2: How do you guarantee strict message sequence order in group chats across devices?
Assign a **monotonically increasing `seq_no` per `conversation_id`** at message commit time (e.g., via atomic counter/sequence per conversation or partitioned sequencer). Storing messages ordered by `(conversation_id, seq_no)` lets clients render in exact sequence order and detect gaps (`missing seq_no`) so a device can immediately fetch any missed messages.

### Follow-Up 3: What changes when End-to-End Encryption (E2EE, Signal Protocol) is required?
With E2EE, encryption/decryption keys live only on client devices—the server only routes and stores encrypted ciphertext blobs. Trade-off: server-side full-text message search and server-side content moderation/ML scanning on message bodies become impossible unless handled client-side.

<!-- HLD_CODE_TAB -->

# Q10: C++17 LLD Implementation & Interview Follow-Ups — Chat & Messaging Application

## 1. LLD Design Overview
This C++17 implementation models a core **Real-Time Chat Sequencer, Gateway Router & Offline Push Engine** with:
- **WebSocket Gateway Registration & Heartbeat TTL** (`connectSession`, `heartbeat`, `disconnectSession`) mapping `userId -> gatewayId`.
- **Per-Conversation Monotonic Sequencing (`seq_no`) & `client_msg_id` Deduplication** so retries never duplicate messages and group chats keep strict order.
- **Online WebSocket Push vs. Offline Push Queue** + `SENT` / `DELIVERED` / `READ` receipt tracking.

---

## 2. Complete C++17 Code (`chat_messaging_lld.cpp`)

```cpp
#include <cstdint>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class ReceiptState { SENT, DELIVERED, READ };

struct ChatMessage {
    string conversationId;
    uint64_t seqNo;
    string clientMsgId;
    string senderId;
    string body;
    long long serverTsMs;
    ReceiptState receipt = ReceiptState::SENT;
};

struct ActiveSession {
    string gatewayId;
    long long lastHeartbeatMs;
    long long ttlMs;
};

class ChatMessagingEngine {
private:
    mutable mutex mtx;
    // userId -> (deviceId -> ActiveSession)
    unordered_map<string, unordered_map<string, ActiveSession>> sessions;
    // conversationId -> next monotonic seqNo (starts at 1)
    unordered_map<string, uint64_t> nextSeqByConv;
    // conversationId -> ordered messages
    unordered_map<string, vector<ChatMessage>> storeByConv;
    // clientMsgId -> assigned seqNo (for idempotency)
    unordered_map<string, uint64_t> seenClientMsgSeq;
    // offline push notifications queued for users with no live session
    vector<pair<string, ChatMessage>> offlinePushQueue;

    bool hasLiveSessionLocked(const string& userId, long long nowMs) const {
        auto uIt = sessions.find(userId);
        if (uIt == sessions.end()) return false;
        for (const auto& [_, sess] : uIt->second) {
            if ((nowMs - sess.lastHeartbeatMs) <= sess.ttlMs) {
                return true;
            }
        }
        return false;
    }

public:
    void connectDevice(const string& userId, const string& deviceId,
                       const string& gatewayId, long long nowMs, long long ttlMs = 30000) {
        lock_guard<mutex> lk(mtx);
        sessions[userId][deviceId] = ActiveSession{gatewayId, nowMs, ttlMs};
    }

    void heartbeat(const string& userId, const string& deviceId, long long nowMs) {
        lock_guard<mutex> lk(mtx);
        auto uIt = sessions.find(userId);
        if (uIt != sessions.end() && uIt->second.count(deviceId)) {
            uIt->second[deviceId].lastHeartbeatMs = nowMs;
        }
    }

    void disconnectDevice(const string& userId, const string& deviceId) {
        lock_guard<mutex> lk(mtx);
        auto uIt = sessions.find(userId);
        if (uIt != sessions.end()) {
            uIt->second.erase(deviceId);
        }
    }

    ChatMessage sendMessage(const string& conversationId,
                            const string& clientMsgId,
                            const string& senderId,
                            const string& body,
                            const vector<string>& memberUserIds,
                            long long nowMs) {
        lock_guard<mutex> lk(mtx);
        string idemKey = conversationId + ":" + clientMsgId;
        auto dIt = seenClientMsgSeq.find(idemKey);
        if (dIt != seenClientMsgSeq.end()) {
            uint64_t existingSeq = dIt->second;
            return storeByConv[conversationId][static_cast<size_t>(existingSeq - 1)];
        }

        uint64_t seq = ++nextSeqByConv[conversationId];
        ChatMessage msg{conversationId, seq, clientMsgId, senderId, body, nowMs, ReceiptState::SENT};
        storeByConv[conversationId].push_back(msg);
        seenClientMsgSeq[idemKey] = seq;

        for (const auto& uid : memberUserIds) {
            if (uid == senderId) continue;
            if (hasLiveSessionLocked(uid, nowMs)) {
                const string& gw = sessions[uid].begin()->second.gatewayId;
                cout << "[WS PUSH -> " << gw << "] to user=" << uid
                     << " conv=" << conversationId << " seq=" << seq << "\n";
            } else {
                offlinePushQueue.emplace_back(uid, msg);
                cout << "[OFFLINE PUSH QUEUED] for user=" << uid
                     << " conv=" << conversationId << " seq=" << seq << "\n";
            }
        }
        return msg;
    }

    void markRead(const string& conversationId, uint64_t upToSeq) {
        lock_guard<mutex> lk(mtx);
        auto it = storeByConv.find(conversationId);
        if (it == storeByConv.end()) return;
        for (auto& m : it->second) {
            if (m.seqNo <= upToSeq && m.receipt != ReceiptState::READ) {
                m.receipt = ReceiptState::READ;
            }
        }
    }

    size_t offlinePushCount() const {
        lock_guard<mutex> lk(mtx);
        return offlinePushQueue.size();
    }
};

int main() {
    ChatMessagingEngine chat;
    vector<string> groupMembers{"u_alice", "u_bob", "u_charlie"};

    // Alice and Bob are connected; Charlie is offline
    chat.connectDevice("u_alice", "dev_1", "gw-1", 1000, 30000);
    chat.connectDevice("u_bob", "dev_2", "gw-3", 1000, 30000);

    auto m1 = chat.sendMessage("grp_101", "cmsg-1", "u_alice", "Hey team!", groupMembers, 1050);
    // Retry with same clientMsgId -> returns same seq=1 without creating seq=2
    auto m1Retry = chat.sendMessage("grp_101", "cmsg-1", "u_alice", "Hey team!", groupMembers, 1055);
    auto m2 = chat.sendMessage("grp_101", "cmsg-2", "u_bob", "On my way", groupMembers, 1060);

    chat.markRead("grp_101", m1.seqNo);
    cout << "m1 seq=" << m1.seqNo << " | m1Retry seq=" << m1Retry.seqNo
         << " | m2 seq=" << m2.seqNo << " | offlinePushCount=" << chat.offlinePushCount() << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread chat_messaging_lld.cpp -o chat_messaging_lld
./chat_messaging_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Per-Conversation Monotonic Sequence (`nextSeqByConv`):** Assigns `1, 2, ...` sequentially per `conversationId` and indexes `storeByConv[conversationId]` directly so messages stay ordered.
- **Idempotency via `clientMsgId`:** Looking up `conversationId + ":" + clientMsgId` before incrementing `nextSeqByConv` ensures client retries after timeouts return the original message without duplicating it in the chat history.

### Implementation-Focused Follow-Ups
1. **In `sendMessage`, if a group has `500` members and `450` are online, why might pushing synchronously inside `sendMessage` hurt p99 latency?**
   - Looping across hundreds of members synchronously on the hot write path adds tail latency; in production, enqueue a fan-out task/event right after persisting the message so write ACK is fast and fan-out scales asynchronously across workers.
2. **How does `hasLiveSessionLocked` handle a gateway server crashing without sending `disconnectDevice`?**
   - Any session whose `(nowMs - lastHeartbeatMs) > ttlMs` is treated as expired/inactive and routed to offline push until a new heartbeat or reconnection arrives.
3. **Why track `receipt` per message or read-cursor per `(userId, conversationId)`?**
   - In large group chats, storing a per-user `last_read_seq` watermark per `(user_id, conversation_id)` avoids writing `500` row updates every time one member reads a batch of messages.
