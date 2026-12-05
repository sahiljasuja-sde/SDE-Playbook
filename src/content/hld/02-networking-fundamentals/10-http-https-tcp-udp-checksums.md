---
title: "HTTP/HTTPS, TCP vs. UDP & Checksums"
order: 1110
subsection: "HLD Concepts - Networking Fundamentals"
tags: [hld, system-design, topic-10]
---

# HTTP/HTTPS, TCP vs. UDP & Checksums — Complete SDE2 Interview Guide

Transport and application protocols determine connection startup latency, head-of-line blocking, security, and data integrity across every service hop. At SDE2 level, you must compare HTTP/1.1, HTTP/2, and HTTP/3 (QUIC), explain TLS 1.3's 1-RTT handshake, articulate TCP vs. UDP congestion/reliability tradeoffs, and explain how checksums detect silent corruption.

You should be able to explain:
- Evolution from **HTTP/1.1 -> HTTP/2 -> HTTP/3 (QUIC)** and **Head-of-Line (HoL) blocking**
- **TLS 1.3 handshake** (1-RTT vs. TLS 1.2's 2-RTT, symmetric session keys, and certificate verification)
- **TCP vs. UDP** (3-way handshake, sliding window flow control, congestion control, vs. low-latency datagrams)
- **Checksums** (CRC32, SHA-256) for detecting silent network and disk corruption
- Follow-up questions an interviewer might ask

---

## 1. HTTP/1.1 vs. HTTP/2 vs. HTTP/3 (QUIC)

```text
HTTP/1.1: 1 request per TCP connection at a time (browsers open 6 parallel connections)
          [Req 1] ---> [Resp 1] ---> [Req 2] ---> [Resp 2]  (Application HoL blocking)

HTTP/2:   Multiplexed binary streams over 1 TCP connection
          [Stream 1 + Stream 2 + Stream 3] ---> 1 TCP socket
          *Limitation:* 1 dropped TCP packet stalls ALL streams (TCP HoL blocking)!

HTTP/3:   Multiplexed streams over QUIC (UDP)
          [Stream 1] (packet lost -> only Stream 1 waits)
          [Stream 2] (delivers immediately without waiting for Stream 1!)
```

| Protocol | Transport | Multiplexing | Head-of-Line Blocking | Handshake Latency |
| :--- | :--- | :--- | :--- | :--- |
| **HTTP/1.1** | TCP | None (pipelining broken in practice) | Application + TCP HoL | TCP (1 RTT) + TLS (1–2 RTT) |
| **HTTP/2** | TCP | Yes (binary frames + HPACK header compression) | Eliminates HTTP HoL; **still has TCP HoL** | TCP (1 RTT) + TLS 1.3 (1 RTT) |
| **HTTP/3** | **UDP (QUIC)** | Yes (independent QUIC streams + QPACK) | **Eliminates both HTTP & TCP HoL** | **1 RTT combined** (0-RTT on resume) |

---

## 2. How HTTPS & TLS 1.3 Work

HTTPS wraps HTTP inside **TLS (Transport Layer Security)**, combining **asymmetric cryptography** (to authenticate the server and exchange keys safely) with fast **symmetric cryptography** (`AES-GCM` / `ChaCha20-Poly1305`) for bulk payload encryption:

```text
Client                                          Server
  |-- ClientHello + KeyShare (ECDHE) ------------>| (1 RTT)
  |<-- ServerHello + KeyShare + Cert + Finished --|
  |-- Finished + Encrypted HTTP Request --------->| (Application data starts!)
```

- **TLS 1.2** required **2 RTTs** before sending HTTP data; **TLS 1.3** cuts this to **1 RTT** (and **0-RTT** for repeat connections via session resumption tickets, though 0-RTT is vulnerable to replay attacks and must only carry idempotent `GET` requests).
- **Forward Secrecy (ECDHE):** Ephemeral Diffie-Hellman keys ensure that even if a server's long-term private key is stolen years later, past recorded traffic cannot be decrypted.

---

## 3. TCP vs. UDP Deep Dive

| Feature | TCP | UDP |
| :--- | :--- | :--- |
| **Connection Setup** | Stateful 3-way handshake (`SYN -> SYN-ACK -> ACK`) | Connectionless (0 handshake overhead) |
| **Reliability** | Sequence numbers, cumulative/selective ACKs, retransmission | Unreliable best-effort (application handles loss if needed) |
| **Ordering** | Strict in-order byte stream delivery | Packets may arrive out of order |
| **Flow & Congestion Control** | Receiver sliding window (`rwnd`) + congestion window (`cwnd`: Slow Start, CUBIC, BBR) | None built-in |
| **Best Use Cases** | REST/gRPC APIs, databases, file transfers, web pages | Live video/VoIP, multiplayer gaming, DNS, QUIC/HTTP/3 |

---

## 4. Checksums & End-to-End Data Integrity

Hardware bugs, flaky NICs, and cosmic-ray bit flips ("silent data corruption") can alter bits even when TCP/disk writes appear to succeed:
- **Transport/Storage Checksums (`CRC32`, `xxHash`):** Ultra-fast hardware-accelerated polynomial checksums used in Ethernet frames, Kafka message batches, RocksDB SSTables, and ZFS blocks to detect accidental bit flips.
- **Cryptographic Hashes (`SHA-256`):** Collision-resistant hashes used in content-addressable storage (Git, Docker layers, S3/Dropbox chunks) and TLS MACs where malicious tampering must also be prevented.

---

## 5. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why is HTTP/3 (QUIC) particularly faster on mobile networks when switching from Wi-Fi to 5G?**
In TCP, a connection is bound to `(Client IP, Client Port, Server IP, Server Port)`. When a phone switches from Wi-Fi to cellular, its IP changes—breaking all existing TCP connections and forcing new TCP + TLS handshakes. QUIC identifies connections using a **64-bit Connection ID** inside the UDP payload, migrating seamlessly across IP changes without dropping streams.

**Q2. What is TCP Slow Start, and how does it hurt short-lived API calls?**
To avoid flooding an unknown network path, a new TCP connection starts with a small congestion window (`cwnd`, typically 10 segments $\approx 14.6\text{ KB}$) and doubles it each RTT. A newly opened connection sending a 200 KB JSON payload needs multiple extra round trips just to ramp up `cwnd`. Reusing persistent connection pools keeps `cwnd` warm.

**Q3. Why does TCP's 16-bit checksum fail to catch all corruption, requiring application-level CRC32?**
TCP uses a weak 16-bit ones'-complement sum that misses certain multi-bit errors (e.g., swapped bytes or errors introduced inside PCIe/RAM buffers before the NIC computes the TCP checksum). Therefore, storage engines (Kafka, PostgreSQL, S3) always compute their own `CRC32C` or `MD5/SHA-256` checksums.

**Q4. What is the difference between Flow Control and Congestion Control in TCP?**
- **Flow Control (`rwnd`):** Protects a **slow receiver** from being overwhelmed by a fast sender (advertised in the TCP header window size).
- **Congestion Control (`cwnd`):** Protects the **intermediate network routers** from queue overflow and packet loss (using algorithms like CUBIC or Google BBR).

**Q5. Why is TLS 1.3 0-RTT unsafe for non-idempotent requests like `POST /transfer`?**
An attacker on the network can capture the 0-RTT encrypted UDP/TCP packet and replay it to the server multiple times before the session ticket expires. Because 0-RTT lacks fresh server randomness, servers must reject 0-RTT data on state-mutating endpoints or require single-use anti-replay caches.

**Q6. What is mTLS (Mutual TLS), and where is it used?**
In standard TLS, only the server presents a certificate to prove its identity to the client. In **mTLS**, *both* client and server exchange and verify X.509 certificates—standard practice for zero-trust service-to-service authentication inside microservices meshes.

**Q7. Why do real-time gaming and VoIP prefer UDP over TCP even though packet loss happens?**
In a 60 FPS multiplayer game or live voice call, a packet from 300 ms ago is already obsolete. TCP would pause the entire stream for 300 ms to retransmit the lost packet, causing noticeable audio/video lag spikes. Over UDP, the application simply drops the late frame and renders the newest state immediately.

**Q8. How does HTTP/2 HPACK header compression improve mobile performance?**
HTTP/1.1 resends verbose ASCII headers (`Cookie`, `User-Agent`, `Authorization`) uncompressed on every single request (~800 bytes per call). HPACK maintains synchronized dynamic header tables on client and server and uses Huffman encoding, shrinking repeated headers down to a few bytes.

---

## 6. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **HTTP/2 vs. HTTP/3** | HTTP/2 fixes HTTP HoL over 1 TCP socket; HTTP/3 (QUIC/UDP) eliminates TCP HoL too |
| **TLS 1.3** | 1-RTT handshake with mandatory Forward Secrecy (ECDHE) |
| **QUIC Connection ID** | Survives Wi-Fi <-> cellular IP changes without re-handshaking |
| **Flow vs. Congestion** | `rwnd` protects receiver buffer; `cwnd` protects network routers |
| **CRC32 Checksum** | Detects silent disk/network bit flips that weak 16-bit TCP checksums miss |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 08 — HTTP/HTTPS (HTTP/1.1, HTTP/2, HTTP/3 & TLS)

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Keep-Alive & Connection Pooling, Multiplexing, Head-of-Line Blocking, TLS 1.3, mTLS, Status Codes

---

### [Topic 08] 1. Detailed Explanation

**HTTP (Hypertext Transfer Protocol)** is a stateless request/response application-layer protocol; **HTTPS** wraps HTTP inside **TLS (Transport Layer Security)** to provide **encryption** (confidentiality), **integrity** (tamper detection via MAC/AEAD), and **server/client authentication** (X.509 certificates).

#### Evolution Across HTTP Versions
1. **HTTP/1.1:** Text-based protocol; supports persistent connections (`Keep-Alive`), `Host` headers, chunked transfer, and caching directives (`Cache-Control`, `ETag`). Suffers from **HTTP head-of-line blocking** on a single connection (one slow response delays subsequent pipelined requests), leading browsers to open `6` TCP connections per origin.
2. **HTTP/2:** Binary framing layer over **a single TCP connection**; introduces **stream multiplexing** (concurrent interleaved requests/responses), **HPACK** header compression, and server push. Still experiences **TCP-level head-of-line blocking** when a single underlying TCP packet is dropped.
3. **HTTP/3:** Runs over **QUIC (UDP)** instead of TCP; integrates **TLS 1.3** into the handshake (`0-RTT` / `1-RTT` connection setup) and provides **per-stream flow control**, so a lost packet on one stream only stalls that stream—not unrelated streams.

#### Essential HTTP Semantics for System Design
* **Safe & Idempotent Methods:** `GET`, `HEAD`, `OPTIONS` are safe and idempotent; `PUT` and `DELETE` are idempotent; `POST` is neither safe nor idempotent by default (requires an **Idempotency-Key** header for safe retries).
* **Caching Headers:** `Cache-Control: public/private, max-age=..., s-maxage=..., no-store`, `ETag` / `If-None-Match` (`304 Not Modified`), `Last-Modified` / `If-Modified-Since`.

---

### [Topic 08] 2. Example with Walkthrough

#### Scenario: TLS Handshake + Conditional Cache Revalidation (`304 Not Modified`)
1. Client connects to `cdn.example.com:443` via **TLS 1.3** (`1-RTT` handshake: client sends `ClientHello` with key share + SNI; server replies with certificate, signature, key share, and encrypted HTTP request can follow immediately).
2. Client sends `GET /static/app.js` with `If-None-Match: "v42-abc"`.
3. Origin/CDN checks resource version: if still `"v42-abc"`, returns **`304 Not Modified`** with **empty body** and updated `Cache-Control`, saving bandwidth and serialization overhead.

---

### [Topic 08] Interview Patterns & When to Apply
* **Inter-Service vs. Browser Traffic:** Use **HTTP/2** or **gRPC** (over HTTP/2) for low-latency microservice-to-microservice RPCs with connection pooling; use **HTTPS (`HTTP/2` / `HTTP/3`)** at the public edge with strict `Cache-Control` headers.
* **Zero-Trust Internal Security:** Use **mTLS (Mutual TLS)** between internal services so both client and server cryptographically verify identities before exchanging data.

---

### [Topic 08] Tradeoffs
| Protocol / Choice | Strength | Tradeoff / Cost |
| :--- | :--- | :--- |
| **HTTP/1.1** | Simple text debugging, universally supported | Connection overhead or HTTP HOL blocking; verbose headers |
| **HTTP/2** | Multiplexing + header compression over one TCP connection | Single dropped TCP packet stalls all multiplexed streams on that connection |
| **HTTP/3 (QUIC)** | No cross-stream TCP HOL blocking; faster mobile/network handoffs | Some enterprise firewalls/middleboxes rate-limit or block UDP traffic; higher CPU in user space |
| **HTTPS (TLS)** | Prevents eavesdropping, tampering, and MITM spoofing | Handshake RTT cost (mitigated by session resumption / TLS 1.3) + certificate lifecycle management |

---

### [Topic 08] Interview Follow-Ups & Q&A
1. **Q: How do `ETag` and `Cache-Control: max-age` work together?**
   * **A:** `max-age` tells caches how long the response can be served fresh locally without contacting the server; once stale, the client can send `If-None-Match: <ETag>` so the server returns a lightweight `304 Not Modified` if unchanged instead of re-sending the full payload.
2. **Q: Why does HTTP/2 still suffer from head-of-line blocking despite multiplexing multiple streams?**
   * **A:** Because HTTP/2 streams are multiplexed over **one TCP byte stream**, and TCP guarantees in-order byte delivery—if packet #5 is lost, TCP holds back packets #6, #7, #8 for *all* streams until packet #5 is retransmitted.

## Supplemental Guide 09 — TCP vs. UDP

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** 3-Way Handshake, Flow & Congestion Control, Head-of-Line Blocking, QUIC / WebRTC

---

### [Topic 09] 1. Detailed Explanation

**TCP (Transmission Control Protocol)** and **UDP (User Datagram Protocol)** are Layer 4 transport protocols with fundamentally different guarantees:

#### TCP (Connection-Oriented, Reliable Byte Stream)
* **3-Way Handshake (`SYN -> SYN-ACK -> ACK`)** establishes stateful connection tracking and sequence numbers; `FIN`/`RST` tears it down.
* **Guarantees:** Reliable, ordered, duplicate-free delivery with error checking and retransmissions.
* **Flow & Congestion Control:** Uses sliding windows (`rwnd`) so a fast sender doesn't overwhelm a slow receiver's buffer, and congestion control (`cwnd` — slow start, AIMD/CUBIC/BBR) so senders back off when network queues drop packets.
* **Cost:** Handshake latency, per-connection memory/state, and **head-of-line blocking** on packet loss.

#### UDP (Connectionless, Best-Effort Datagrams)
* No connection setup or teardown; sends independent datagrams (`source port`, `dest port`, `length`, `checksum`).
* **No delivery, ordering, or retransmission guarantees**—packets can be dropped, reordered, or duplicated.
* **Advantages:** Minimal header overhead (`8 bytes` vs `20+ bytes` in TCP), **zero retransmission stalls/head-of-line blocking**, and full control for custom reliability or real-time media protocols.

---

### [Topic 09] 2. Example with Walkthrough

#### Scenario: Live Multiplayer Game State vs. Payment Checkout API
* **Payment Checkout API (`TCP`):** Sending a `$100` capture request requires guaranteed, non-duplicated, ordered delivery; losing a packet must trigger retransmission rather than silently dropping the transaction.
* **Live Multiplayer Shooter Position Updates (`UDP`):** A player broadcasts `pos(x, y, z, tick=1042)` every `33 ms` (`30 Hz`). If packet `tick=1042` is dropped in transit, **retransmitting `1042` late is useless** because `tick=1045` is already newer—dropping old packets and reading the latest state keeps gameplay responsive with minimal jitter.

---

### [Topic 09] Interview Patterns & When to Apply
* **Choose TCP** for APIs, databases, file transfers, RPCs, messaging brokers, and any workload where data integrity and ordering are non-negotiable.
* **Choose UDP** for live audio/video streaming, VoIP, online gaming, DNS queries, telemetry/metrics ingestion, and custom protocols like **QUIC (`HTTP/3`)**.

---

### [Topic 09] Tradeoffs
| Dimension | TCP | UDP |
| :--- | :--- | :--- |
| **Reliability & Ordering** | Guaranteed in-order, lossless delivery | Unreliable, unordered datagrams (app handles reliability if needed) |
| **Connection Setup** | `1 RTT` (`3-way handshake`) + optional TLS handshake | Connectionless (no handshake RTT at L4) |
| **Latency Under Packet Loss** | Higher spikes due to retransmissions & HOL blocking | Lower tail latency (no retransmit wait; stale packets dropped) |
| **Congestion Behavior** | Built-in congestion control protects shared networks | No built-in congestion control (custom protocols must pace/throttle safely) |

---

### [Topic 09] Interview Follow-Ups & Q&A
1. **Q: What is the C10K / C10M problem, and how do modern servers handle millions of concurrent TCP connections?**
   * **A:** Keeping millions of idle or active TCP sockets in kernel threads is expensive; modern servers use **non-blocking I/O + `epoll` (Linux) / `kqueue` (BSD)** with an event-driven / thread-per-core reactor model and tuned kernel socket buffers (`somaxconn`, `rmem`/`wmem`).
2. **Q: If UDP drops packets, how do real-time video/voice apps like WebRTC handle packet loss?**
   * **A:** They combine **adaptive bitrate** (dropping video resolution/framerate when bandwidth drops), **Forward Error Correction (FEC)** or selective retransmission for critical keyframes, and **jitter buffers** to smooth arrival timing.

## Supplemental Guide 10 — Checksums & Data Integrity (CRC32, SHA-256, End-to-End Integrity)

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Bit-Rot Detection, Network Framing, WAL & SSTable Corruption, Content-Addressable Storage

---

### [Topic 10] 1. Detailed Explanation

A **checksum** is a compact value computed from a block of data so the receiver can **detect accidental corruption** (bit flips, burst noise, storage bit-rot, partial writes) introduced during transmission or storage.

#### Common Checksum & Hash Families
1. **Internet Checksum (`RFC 1071`):** `16`-bit one's complement sum used in IPv4, TCP, and UDP headers—very fast in hardware/software, catches common bit errors, but weak against structured/transposition errors.
2. **CRC32 / CRC32C (`Castagnoli`):** `32`-bit cyclic redundancy check based on polynomial division over $\text{GF}(2)$. **CRC32C** has hardware acceleration on modern CPUs (`SSE4.2` / ARMv8 CRC instructions) and is widely used in **Kafka messages, RocksDB/LSM blocks, S3/storage engines, and network frames** to catch burst errors and bit flips.
3. **Cryptographic Hashes (`SHA-256`):** `256`-bit collision-resistant hash. Slower than `CRC32C`, so used for **content-addressable deduplication, integrity verification across untrusted boundaries, and signatures** rather than per-packet fast checksums.

#### Critical Distinction: Checksums Detect Corruption, Not Malicious Tampering
An attacker can modify payload bytes *and* recompute a non-cryptographic checksum (`CRC32`). Use **HMAC** or **digital signatures** when authenticity/tamper-resistance against adversaries is required.

---

### [Topic 10] 2. Example with Walkthrough

#### Scenario: Detecting Disk Bit-Rot & Torn Writes in a Storage Block
1. When writing a `4 KB` data block (or WAL record) to disk or sending it over RPC, the producer computes `uint32_t crc = crc32c(payload)` and stores `(crc, payload)`.
2. Later, during read or replication, the consumer reads `(storedCrc, payload)` and computes `actualCrc = crc32c(payload)`.
3. If `actualCrc != storedCrc`:
   * **Silent data corruption detected!**
   * Do **not** serve corrupted data silently; fetch a clean copy from a healthy replica/checksum-verified backup, quarantine/repair the bad block, and emit an alert.

---

### [Topic 10] 3. C++ Example: Fast Software `CRC32` Table Implementation

```cpp
#include <array>
#include <cstddef>
#include <cstdint>
using namespace std;

class Crc32 {
private:
    array<uint32_t, 256> table_{};

public:
    Crc32() {
        for (uint32_t i = 0; i < 256U; ++i) {
            uint32_t crc = i;
            for (int bit = 0; bit < 8; ++bit) {
                if ((crc & 1U) != 0U) {
                    crc = (crc >> 1) ^ 0xEDB88320U; // IEEE 802.3 reflected polynomial
                } else {
                    crc >>= 1;
                }
            }
            table_[i] = crc;
        }
    }

    uint32_t compute(const uint8_t* data, size_t len) const {
        uint32_t crc = 0xFFFFFFFFU;
        for (size_t i = 0; i < len; ++i) {
            uint8_t idx = static_cast<uint8_t>((crc ^ data[i]) & 0xFFU);
            crc = (crc >> 8) ^ table_[idx];
        }
        return crc ^ 0xFFFFFFFFU;
    }
};
```



### [Topic 10] Interview Patterns & When to Apply

Storage & Messaging Durability: Whenever designing a message broker (like Kafka), distributed file system, or storage engine, mention storing checksums per record/block and verifying them on read/replication to prevent silent data corruption.Large File Uploads: Compute part/file checksums on the client and verify them on the server/object store so interrupted or bit-flipped uploads are rejected cleanly.

### [Topic 10] Tradeoffs

Integrity MechanismSpeedError-Detection StrengthMalicious Tamper ResistanceInternet 16-bit ChecksumVery fastModerate (weak on certain burst/swap patterns)NoneCRC32 / CRC32CVery fast (hardware-accelerated on modern CPUs)Strong against burst & multi-bit accidental errorsNone (can be recomputed by an attacker)SHA-256 / HMAC-SHA256Slower than CRC32Very strong (collision/preimage resistant)Strong (with secret key for HMAC or asymmetric signing)

### [Topic 10] Interview Follow-Ups & Q&A

Q: Why isn't TCP's built-in checksum alone enough for end-to-end data integrity in large distributed systems?A: Because data can be corrupted in application memory buffers, NIC DMA/driver buffers, OS page caches, or disk controllers/SSD firmware before TCP encapsulates it or after TCP delivers it—requiring application/storage-level checksums verified end-to-end.Q: Why is CRC32C often preferred over standard CRC32 in modern server workloads?A: CRC32C has slightly stronger burst-error detection properties and dedicated hardware instructions (_mm_crc32_u64 on x86_64 and __crc32cd on ARM64) that achieve multi-GB/s throughput per core.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ Framed Packet Framing, CRC32 Integrity Verifier & HTTP/2 Stream Multiplexer — SDE2 LLD Implementation

We'll implement a clean **Multiplexed Frame Protocol & CRC32 Integrity Engine** in C++17 demonstrating:
1. **Standard IEEE 802.3 CRC32 Checksum** computation and bit-corruption detection
2. **Length-Prefixed Binary Frame Codec** (`[StreamID: 4B][Flags: 1B][Length: 4B][Payload][CRC32: 4B]`) solving TCP stream boundary framing
3. **HTTP/2-Style Stream Multiplexer** interleaving multiple independent logical streams over a single transport byte pipe without Head-of-Line blocking between streams

---

## 1. Design

```text
BinaryFrameCodec
 ├── Serializes Frame {streamId, endStream, payload} -> byte buffer + CRC32 trailer
 └── Parses byte buffer -> verifies CRC32 checksum -> rejects corrupted frames

StreamMultiplexer
 ├── Accepts interleaved frames for Stream 1, Stream 2, Stream 3 on one connection
 └── Reassembles each stream independently as END_STREAM arrives
```

---

## 2. Complete C++17 Code (`multiplexed_frame_crc32.cpp`)

```cpp
#include <array>
#include <cstdint>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

// ============================================================
// 1. IEEE 802.3 CRC32 Checksum Engine
// ============================================================

class Crc32 {
private:
    static array<uint32_t, 256> buildTable() {
        array<uint32_t, 256> tbl{};
        for (uint32_t i = 0; i < 256; ++i) {
            uint32_t crc = i;
            for (int bit = 0; bit < 8; ++bit) {
                crc = (crc & 1U) ? ((crc >> 1) ^ 0xEDB88320U) : (crc >> 1);
            }
            tbl[i] = crc;
        }
        return tbl;
    }

public:
    static uint32_t compute(const vector<uint8_t>& data, size_t len) {
        static const array<uint32_t, 256> table = buildTable();
        uint32_t crc = 0xFFFFFFFFU;
        for (size_t i = 0; i < len; ++i) {
            uint8_t idx = static_cast<uint8_t>((crc ^ data[i]) & 0xFFU);
            crc = (crc >> 8) ^ table[idx];
        }
        return crc ^ 0xFFFFFFFFU;
    }
};

// ============================================================
// 2. Binary Frame Encoder / Decoder with Integrity Verification
// ============================================================

struct ProtocolFrame {
    uint32_t streamId;
    bool endStream;
    string payload;
};

class BinaryFrameCodec {
private:
    static void appendU32(vector<uint8_t>& buf, uint32_t v) {
        buf.push_back(static_cast<uint8_t>((v >> 24) & 0xFF));
        buf.push_back(static_cast<uint8_t>((v >> 16) & 0xFF));
        buf.push_back(static_cast<uint8_t>((v >> 8) & 0xFF));
        buf.push_back(static_cast<uint8_t>(v & 0xFF));
    }

    static uint32_t readU32(const vector<uint8_t>& buf, size_t offset) {
        return (static_cast<uint32_t>(buf[offset]) << 24) |
               (static_cast<uint32_t>(buf[offset + 1]) << 16) |
               (static_cast<uint32_t>(buf[offset + 2]) << 8) |
               static_cast<uint32_t>(buf[offset + 3]);
    }

public:
    // Wire format: [4B streamId][1B flags][4B payloadLen][N B payload][4B CRC32]
    static vector<uint8_t> encode(const ProtocolFrame& frame) {
        vector<uint8_t> wire;
        wire.reserve(13 + frame.payload.size());

        appendU32(wire, frame.streamId);
        wire.push_back(frame.endStream ? 0x01 : 0x00);
        appendU32(wire, static_cast<uint32_t>(frame.payload.size()));
        for (char c : frame.payload) {
            wire.push_back(static_cast<uint8_t>(c));
        }

        uint32_t crc = Crc32::compute(wire, wire.size());
        appendU32(wire, crc);
        return wire;
    }

    static optional<ProtocolFrame> decode(const vector<uint8_t>& wire) {
        if (wire.size() < 13) return nullopt;

        uint32_t streamId = readU32(wire, 0);
        bool endStream = (wire[4] & 0x01) != 0;
        uint32_t payloadLen = readU32(wire, 5);

        if (wire.size() != 13 + static_cast<size_t>(payloadLen)) {
            return nullopt;
        }

        uint32_t expectedCrc = readU32(wire, 9 + payloadLen);
        uint32_t actualCrc = Crc32::compute(wire, 9 + payloadLen);
        if (expectedCrc != actualCrc) {
            cout << "[CRC32 ERROR] Frame corrupted on stream " << streamId
                 << " (expected=0x" << hex << expectedCrc << ", actual=0x" << actualCrc << dec << ")\n";
            return nullopt;
        }

        string payload(wire.begin() + 9, wire.begin() + 9 + payloadLen);
        return ProtocolFrame{streamId, endStream, move(payload)};
    }
};

// ============================================================
// 3. Single-Connection Stream Multiplexer
// ============================================================

class StreamMultiplexer {
private:
    unordered_map<uint32_t, string> streamBuffers;
    vector<pair<uint32_t, string>> completedMessages;

public:
    bool ingestWireFrame(const vector<uint8_t>& wireBytes) {
        auto frameOpt = BinaryFrameCodec::decode(wireBytes);
        if (!frameOpt.has_value()) {
            return false;
        }

        const ProtocolFrame& f = *frameOpt;
        streamBuffers[f.streamId] += f.payload;

        if (f.endStream) {
            completedMessages.push_back({f.streamId, move(streamBuffers[f.streamId])});
            streamBuffers.erase(f.streamId);
        }
        return true;
    }

    vector<pair<uint32_t, string>> drainCompleted() {
        vector<pair<uint32_t, string>> out = move(completedMessages);
        completedMessages.clear();
        return out;
    }
};

int main() {
    StreamMultiplexer mux;

    // Interleave frames from Stream 1 (large payload) and Stream 3 (fast small RPC)
    auto s1_part1 = BinaryFrameCodec::encode(ProtocolFrame{1, false, "{\"items\":["});
    auto s3_full  = BinaryFrameCodec::encode(ProtocolFrame{3, true,  "{\"ping\":\"pong\"}"});
    auto s1_part2 = BinaryFrameCodec::encode(ProtocolFrame{1, true,  "\"laptop\"]}"});

    mux.ingestWireFrame(s1_part1);
    mux.ingestWireFrame(s3_full); // Stream 3 finishes immediately while Stream 1 is mid-transfer!

    for (const auto& [sid, msg] : mux.drainCompleted()) {
        cout << "[Stream " << sid << " Completed Early] " << msg << "\n";
    }

    // Corrupt 1 bit in s1_part2 -> CRC32 detects and rejects it
    vector<uint8_t> corrupted = s1_part2;
    corrupted[10] ^= 0x04;
    mux.ingestWireFrame(corrupted);

    // Retransmit clean frame -> Stream 1 completes cleanly
    mux.ingestWireFrame(s1_part2);
    for (const auto& [sid, msg] : mux.drainCompleted()) {
        cout << "[Stream " << sid << " Completed] " << msg << "\n";
    }
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 multiplexed_frame_crc32.cpp -o multiplexed_frame_crc32
./multiplexed_frame_crc32
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Explicit Length-Prefixed Framing (`[4B streamId][1B flags][4B len]`):** TCP is an unframed byte stream, not a message protocol; encoding explicit payload lengths tells receivers exact frame boundaries.
- **Stream Multiplexing:** Stream 3 completes without waiting for Stream 1's second chunk—demonstrating how HTTP/2 and gRPC eliminate application-layer Head-of-Line blocking over a single connection.
