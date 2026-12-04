---
title: Computer Networks
order: 50
subsection: CS Core
tags: [cs-core, networking, protocols]
---

# Computer Networks

Follow the layers from transport to TLS to HTTP, then connect them to DNS and browser request flow. Keep transport reliability, encryption, peer authentication, and application semantics distinct.

## Guides and subtopics

- [Computer Networks and Web Infrastructure](./computer-networks-infrastructure) — consolidated source guide with TCP/UDP, HTTP versions, TLS 1.3, DNS resolution, load balancing, and rendering flow.
- [Transport and TCP](./01-transport-and-tcp/_overview)
- [HTTP and Web Protocols](./02-http-and-web-protocols/_overview)
- [TLS and Security](./03-tls-and-security/_overview)

## Interview distinctions

Distinguish TCP flow control from congestion control, a reliable byte stream from application message boundaries, and encryption from certificate-based authentication. HTTP/2 multiplexes streams over TCP; HTTP/3 uses QUIC over UDP and has different loss behavior.
