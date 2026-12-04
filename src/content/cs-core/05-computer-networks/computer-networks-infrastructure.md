---
title: "Computer Networks & Web Infrastructure"
order: 51
subsection: "Computer Networks"
tags: [cs-core, networking, tcp, http, tls]
---

# Computer Networks & Web Infrastructure

* **GeeksforGeeks Topic Hub:** [Computer Network Tutorials – GeeksforGeeks](https://www.geeksforgeeks.org/computer-network-tutorials/)
* **Priority:** **P1 – Must Do** *(Core Systems & Full-Stack / Backend Pillar)*
* **Target Companies:** Google, Amazon, Microsoft, Cloudflare, Meta, Uber

---

## 1. TCP vs. UDP, 3-Way Handshake & Flow/Congestion Control

* **GeeksforGeeks Reference:** [Differences between TCP and UDP – GeeksforGeeks](https://www.geeksforgeeks.org/differences-between-tcp-and-udp/) | [TCP 3-Way Handshake – GeeksforGeeks](https://www.geeksforgeeks.org/tcp-3-way-handshake-process/)

### Core Comparison
* **TCP (Transmission Control Protocol):** Connection-oriented, reliable byte-stream protocol providing ordered delivery, error checking, retransmission of lost segments, **Flow Control** (receiver-advertised Sliding Window `rwnd` preventing fast senders from overwhelming slow receivers), and **Congestion Control** (`cwnd` governed by Slow Start, Congestion Avoidance, Fast Retransmit, and Fast Recovery).
* **UDP (User Datagram Protocol):** Connectionless, unreliable datagram protocol with an $8\text{-byte}$ header, zero handshake latency, and no head-of-line blocking—ideal for real-time gaming, VoIP/WebRTC, DNS lookups, and QUIC/HTTP/3.

### TCP 3-Way Handshake & 4-Way Teardown Walkthrough
* **Connection Establishment (3-Way Handshake):**
  1. **`SYN` (`seq = x`):** Client sends synchronize flag with random Initial Sequence Number `x`.
  2. **`SYN-ACK` (`seq = y, ack = x + 1`):** Server allocates buffers and acknowledges `x + 1` while sending its own ISN `y`.
  3. **`ACK` (`seq = x + 1, ack = y + 1`):** Client acknowledges `y + 1`; bidirectional data transfer begins.
* **Connection Termination & `TIME_WAIT` (2MSL):**
  * Active closer sends `FIN`, receives `ACK`, receives peer's `FIN`, sends final `ACK`, and enters **`TIME_WAIT` for $2 \times \text{MSL}$ (Maximum Segment Lifetime)** so (a) a lost final `ACK` can be retransmitted if the peer resends `FIN`, and (b) stale packets from the closed connection expire before a new socket reuses the same `(srcIP, srcPort, dstIP, dstPort)` 4-tuple.

---

## 2. HTTP Evolution (HTTP/1.1 vs. HTTP/2 vs. HTTP/3)

* **GeeksforGeeks Reference:** [Differences between HTTP/1.1, HTTP/2 and HTTP/3 – GeeksforGeeks](https://www.geeksforgeeks.org/difference-between-http-1-1-http-2-and-http-3/)

| Feature | HTTP/1.1 | HTTP/2 | HTTP/3 |
| :--- | :--- | :--- | :--- |
| **Transport Protocol** | TCP | TCP | **QUIC (over UDP)** |
| **Framing Format** | Plain-text lines | Binary framing layer | Binary frames over QUIC streams |
| **Multiplexing** | No (1 request per TCP connection at a time; browsers open ~6 TCP connections per domain) | **Yes** (multiple concurrent bidirectional streams over 1 TCP connection) | **Yes** (independent QUIC streams) |
| **Head-of-Line (HOL) Blocking** | Application-layer & TCP-layer HOL blocking | Eliminates HTTP HOL blocking, **but still suffers TCP-level HOL blocking** if 1 TCP packet drops | **Eliminates both HTTP & TCP HOL blocking** (packet loss affects only that stream) |
| **Header Compression** | None (verbose plain text) | **HPACK** | **QPACK** |
| **Connection Migration** | Breaks on IP change (Wi-Fi $\to$ Cellular) | Breaks on IP change | **Seamless** via 64-bit QUIC Connection ID |

---

## 3. TLS 1.3 Handshake (1-RTT Optimization)

* **GeeksforGeeks Reference:** [Transport Layer Security (TLS) – GeeksforGeeks](https://www.geeksforgeeks.org/transport-layer-security-tls/)

### Step-by-Step TLS 1.3 Flow (1-RTT vs. TLS 1.2's 2-RTT)
1. **Client $\to$ Server (`ClientHello`):** Sends supported TLS versions, symmetric cipher suites (e.g., `TLS_AES_128_GCM_SHA256`), and pre-guessed **ECDHE key shares** (eliminating the extra round-trip needed in TLS 1.2).
2. **Server $\to$ Client (`ServerHello` + `EncryptedExtensions` + `Certificate` + `CertificateVerify` + `Finished`):** Server selects the cipher suite, sends its matching ECDHE public key share, derives the shared secret, and immediately sends its X.509 certificate chain and `Finished` MAC encrypted under the newly derived handshake keys.
3. **Client $\to$ Server (`Finished` + Encrypted HTTP Request):** Client verifies the server's certificate against trusted Root CAs, derives the identical symmetric session keys (`AES-GCM` / `ChaCha20-Poly1305`), sends `Finished`, and **immediately transmits encrypted HTTP application data** in the same flight!

---

## 4. End-to-End Flow: *"What Happens When You Type `google.com`?"*

* **GeeksforGeeks Reference:** [What happens when you type a URL in the browser – GeeksforGeeks](https://www.geeksforgeeks.org/what-happens-when-we-type-a-url/)

1. **URL Parsing & HSTS Check:** Browser parses protocol (`https`), domain (`google.com`), and path, then checks its **HSTS (HTTP Strict Transport Security)** preload list to force HTTPS before sending any unencrypted request.
2. **DNS Resolution (Hierarchical Lookup):**
   * Checks **Browser DNS Cache** $\to$ **OS Cache / `/etc/hosts`** $\to$ queries configured **Recursive DNS Resolver** (ISP / `8.8.8.8`).
   * On cache miss, the Recursive Resolver performs iterative queries: **Root Name Server (`.`)** $\to$ **TLD Name Server (`.com`)** $\to$ **Authoritative Name Server (`ns1.google.com`)**, returning the `A` (IPv4) / `AAAA` (IPv6) record (respecting `TTL`).
3. **TCP 3-Way Handshake:** Browser opens a socket to the resolved Anycast IP on port `443` and completes `SYN` $\to$ `SYN-ACK` $\to$ `ACK`.
4. **TLS 1.3 Handshake:** Negotiates asymmetric ECDHE key exchange, validates the server's TLS certificate, and establishes symmetric `AES-GCM` encryption.
5. **HTTP Request & CDN / Load Balancer Routing:** Browser sends `GET / HTTP/2` (or HTTP/3). Edge **Anycast CDN / L4–L7 Load Balancer** routes the request to a healthy backend web server, which returns `200 OK` with compressed (`gzip`/`brotli`) HTML, CSS, and JS payloads.
6. **Browser Critical Rendering Path:** Parses HTML into **DOM Tree**, parses CSS into **CSSOM Tree**, merges them into the **Render Tree**, computes **Layout** (box geometry), **Paints** pixels into layers, and **Composites** layers onto the GPU screen buffer.

---

## 5. High-Yield Interview Questions & Follow-Ups

1. **Why does HTTPS use *both* asymmetric encryption (RSA/ECDSA/ECDHE) and symmetric encryption (AES-GCM)?**
   * **Answer:** Asymmetric cryptography solves **authentication** (verifying server identity via CA-signed certificates) and **key agreement** over an untrusted network without pre-shared secrets, but it is orders of magnitude slower than symmetric ciphers. Once a shared session key is derived, symmetric `AES-GCM` encrypts bulk traffic at multi-gigabit speeds with authenticated integrity.
2. **What is Forward Secrecy (PFS), and why did TLS 1.3 mandate Ephemeral Diffie-Hellman (ECDHE)?**
   * **Answer:** Forward Secrecy ensures that even if an attacker records encrypted traffic today and steals the server's long-term private certificate key years later, they **cannot decrypt** past sessions because each session generates ephemeral, single-use ECDHE key pairs that are discarded after the session ends.
3. **What is the difference between a Layer 4 (Transport) Load Balancer and a Layer 7 (Application) Load Balancer?**
   * **Answer:** An **L4 Load Balancer** routes packets based solely on IP addresses and TCP/UDP ports without inspecting payload contents (ultra-fast packet forwarding / NAT). An **L7 Load Balancer** (e.g., NGINX, Envoy, AWS ALB) terminates TCP/TLS, inspects HTTP headers, URL paths, and cookies, and makes content-aware routing decisions (e.g., `/api/*` vs `/static/*`).
