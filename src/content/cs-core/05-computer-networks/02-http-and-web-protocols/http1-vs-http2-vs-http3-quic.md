---
title: HTTP/1.1 vs. HTTP/2 vs. HTTP/3 (QUIC)
order: 55
subsection: "Computer Networks / HTTP and Web Protocols"
tags: [cs-core, networking, http, quic]
---

# HTTP/1.1 vs. HTTP/2 vs. HTTP/3 (QUIC)

HTTP semantics describe requests and responses; versions differ in framing, multiplexing, and transport. Applications should not depend on a particular connection layout unless their protocol contract explicitly requires it.

| Version | Transport | Multiplexing | Main head-of-line concern |
|---|---|---|---|
| HTTP/1.1 | Usually TCP | Commonly one active response per connection; multiple connections can be used | Request/response ordering and connection reuse constraints |
| HTTP/2 | TCP | Multiple framed streams on one connection | TCP loss stalls delivery of all streams on that connection |
| HTTP/3 | QUIC over UDP | Independent QUIC streams | Loss blocks affected stream data, though congestion still affects the connection |

HTTP/1.1 is text-based and widely interoperable. Persistent connections avoid repeated setup, while parallel connections can increase resource use and complicate fairness. Pipelining is limited in practice because response ordering can cause application-level blocking.

HTTP/2 uses binary framing, stream multiplexing, and HPACK header compression. It reduces connection count and avoids application-level serialization between independent streams, but TCP delivers one ordered byte stream: a lost segment delays bytes belonging to every HTTP/2 stream on that connection.

HTTP/3 maps HTTP streams onto QUIC streams. QUIC integrates TLS 1.3, loss recovery, congestion control, and connection migration. Independent stream delivery reduces transport-level cross-stream head-of-line blocking, but it does not eliminate congestion or loss effects. UDP-based QUIC may be blocked or rate-limited by some networks, and deployment needs suitable observability and load-balancing support.

## Practical choices and failure modes

HTTP/2 can be a strong default where intermediaries and tooling support it. HTTP/3 can improve behavior on mobile or lossy paths and can reuse connection identity across address changes, but benefits vary with workload and network. Measure end-to-end latency and failure rates rather than choosing by version number.

A common misconception is that HTTP/2 eliminates head-of-line blocking; it removes one application-level ordering constraint but not TCP’s transport ordering. Another is that HTTP/3 makes every request independent: streams share congestion and connection resources, and application dependencies remain. Header compression state, stream limits, and proxy behavior also matter operationally.

In interviews, compare setup round trips, multiplexing, loss behavior, connection reuse, and deployment constraints. DNS lookup, TCP or QUIC setup, and TLS negotiation all contribute to perceived latency; caching and connection reuse change the comparison.

