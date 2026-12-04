---
title: TLS 1.3 Handshake
order: 57
subsection: "Computer Networks / TLS and Security"
tags: [cs-core, networking, tls]
---

# TLS 1.3 Handshake

TLS 1.3 provides confidentiality, integrity, and authenticated peer identity when configured and validated correctly. It normally runs above a transport such as TCP; QUIC integrates TLS 1.3’s handshake and key schedule with its transport.

## Typical full handshake

The client sends supported protocol versions, cipher suites, key-share material, and often the intended server name. The server chooses parameters, sends its key share and certificate chain, proves possession of the certificate’s private key, and sends a finished message that authenticates the handshake transcript. The client validates the certificate chain and hostname against its trust configuration, derives traffic keys, and verifies the server’s finished message.

Ephemeral key exchange gives forward secrecy when session keys are erased appropriately: later compromise of the certificate key should not by itself reveal previously captured sessions. Certificate validation is essential; encryption to an unauthenticated peer is vulnerable to active interception.

## Latency and early data

TLS 1.3 can complete a normal handshake in one network round trip after the initial transport connection. Resumption can reduce setup work. 0-RTT early data may be replayed by an attacker or duplicated through network behavior, so it is unsuitable for non-idempotent operations unless the application has explicit replay defenses. “Encrypted” does not mean “safe to replay.”

## Failure modes and interview comparisons

Certificate errors can come from an expired certificate, missing intermediate, wrong hostname, untrusted root, or clock problems. Weak protocol configuration and disabled verification defeat authentication. Operationally, certificate rotation, trust-store differences, and name-indication behavior matter as much as the cryptographic handshake.

TLS protects data in transit between the TLS endpoints, not necessarily beyond a terminating proxy. It does not hide all metadata such as endpoint IP addresses, and it does not fix application authorization bugs. In an interview, separate certificate authentication, ephemeral key agreement, negotiated symmetric encryption, and replay properties.

This is a conceptual protocol overview, not a hand-written TLS implementation guide. Use a maintained TLS library and preserve certificate and hostname verification; low-level platform configuration and cipher policy are intentionally omitted.

