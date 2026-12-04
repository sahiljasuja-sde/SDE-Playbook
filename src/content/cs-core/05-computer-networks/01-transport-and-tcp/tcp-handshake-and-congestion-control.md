---
title: TCP Handshake and Congestion Control
order: 53
subsection: "Computer Networks / Transport and TCP"
tags: [cs-core, networking, tcp]
---

# TCP Handshake and Congestion Control

TCP provides a reliable, ordered byte stream between endpoints. It does not preserve application message boundaries: one write can be received through multiple reads, and multiple writes can arrive together. Applications need framing, such as a length prefix or delimiter, and must handle partial reads and writes.

## Three-way handshake

The client sends a SYN with an initial sequence number; the server replies with SYN-ACK and its own sequence number; the client acknowledges it. This confirms bidirectional reachability and synchronizes sequence state. The handshake is not application authentication or encryption; TLS can add those properties above TCP.

Connection setup costs a round trip, and loss can trigger retransmission and timeout. SYN backlogs, firewall state, NAT behavior, and server accept queues can all affect connection establishment. A successful handshake also does not imply the server can process the request promptly.

## Flow control and congestion control

Flow control protects the receiver using its advertised receive window. Congestion control protects the network by adjusting the sender’s congestion window. Confusing these is a common interview error: a sender can be limited by either the receiver’s capacity or the path’s congestion estimate.

TCP typically begins with slow start, increases its sending allowance as acknowledgements arrive, and reduces its congestion window in response to congestion signals such as loss or ECN. Specific algorithms differ. Retransmission timers recover lost data; duplicate acknowledgements and selective acknowledgements can improve recovery. Throughput is affected by round-trip time, loss, window limits, and bottlenecks.

## Practical failure modes

Packet loss causes retransmissions and can inflate tail latency. A high bandwidth-delay product needs sufficiently large windows to keep the path full. Head-of-line blocking occurs because later bytes in a TCP stream cannot be delivered to the application before a missing earlier segment is recovered.

When debugging, compare connection establishment time with request processing time, inspect retransmits and RTT, and distinguish receiver-window limitation from congestion-window limitation. Adding application retries without jitter can amplify overload. TCP behavior is kernel- and network-dependent; packet captures and telemetry provide evidence rather than a universal diagnosis.

For interview comparisons, TCP offers mature congestion control and ordered delivery; UDP offers datagrams without TCP’s built-in reliability contract, but the application or a higher-level protocol must supply needed behavior. QUIC builds reliable streams and congestion control over UDP rather than making UDP itself reliable.

