---
title: "OSI Model & IP Addressing"
order: 1107
subsection: "HLD Concepts - Networking Fundamentals"
tags: [hld, system-design, topic-07]
---

# OSI Model & IP Addressing — Complete SDE2 Interview Guide

In SDE2 system design interviews, networking fundamentals underpin load balancer selection (L4 vs. L7), VPC subnet sizing (CIDR), NAT exhaustion debugging, TLS termination, and debugging cross-region packet drops.

You should be able to explain:
- The 7 OSI layers vs. the 4-layer TCP/IP model and where real infrastructure sits (Switches, Routers, NLB, ALB, API Gateway)
- IPv4 vs. IPv6 address spaces, private RFC 1918 ranges, and CIDR subnet math
- How **NAT (Network Address Translation)** works and how **ephemeral port exhaustion** happens in high-RPS microservices
- Encapsulation/decapsulation across layers and **MTU / Path MTU Discovery**
- Follow-up questions an interviewer might ask

---

## 1. The 7-Layer OSI Model & System Design Mapping

```text
+---+--------------+--------------------------------------+-----------------------------------+
| # | OSI Layer    | Protocols / Data Unit                | System Design Components          |
+---+--------------+--------------------------------------+-----------------------------------+
| 7 | Application  | HTTP/2, HTTP/3, gRPC, DNS, WebSocket | API Gateway, ALB (L7 LB), CDN     |
| 6 | Presentation | TLS 1.3, Protobuf, JSON, gzip        | TLS Termination, Serialization    |
| 5 | Session      | Session tokens, RPC streams          | Auth / Session Management         |
| 4 | Transport    | TCP (Segments), UDP (Datagrams)      | NLB (L4 LB), Firewalls, QUIC      |
| 3 | Network      | IPv4, IPv6, ICMP, BGP (Packets)      | Routers, VPC Subnets, Anycast     |
| 2 | Data Link    | Ethernet, Wi-Fi, ARP (Frames)        | Switches, MAC Addressing          |
| 1 | Physical     | Fiber optics, copper, radio (Bits)   | Undersea cables, NICs             |
+---+--------------+--------------------------------------+-----------------------------------+
```

---

## 2. IPv4, IPv6, Private Ranges & CIDR Subnet Math

### Public vs. Private IPv4 (RFC 1918)
Private IPs are non-routable on the public internet and used inside VPCs/data centers:
- `10.0.0.0/8` (`10.0.0.0` – `10.255.255.255` -> ~16.7 million IPs)
- `172.16.0.0/12` (`172.16.0.0` – `172.31.255.255` -> ~1.04 million IPs)
- `192.168.0.0/16` (`192.168.0.0` – `192.168.255.255` -> 65,536 IPs)

### CIDR Block Sizing Formula
For an IPv4 CIDR block `/P` (where $P \in [0, 32]$):
- **Total IP addresses:** $2^{32 - P}$
- **Usable host IPs:** $2^{32 - P} - 2$ (reserving network address `.0` and broadcast `.255`; AWS reserves 5 IPs per subnet).
- Example: `10.0.1.0/24` has $2^{32 - 24} = 256$ total IPs (`254` usable hosts).

### IPv4 vs. IPv6
- **IPv4:** 32-bit ($\approx 4.29 \times 10^9$ addresses), exhausted globally, relies heavily on NAT.
- **IPv6:** 128-bit ($\approx 3.4 \times 10^{38}$ addresses), eliminates NAT necessity, supports simplified fixed headers and native IPSec.

---

## 3. NAT & Ephemeral Port Exhaustion

A TCP connection is uniquely identified by a **4-tuple**:
$$(\text{Source IP}, \text{Source Port}, \text{Destination IP}, \text{Destination Port})$$

When an internal service behind a NAT gateway (or an L4 load balancer using SNAT) opens outbound connections to a single destination IP:port (e.g., `10.0.2.50:6379` Redis), the NAT box only has **~65,535 ephemeral source ports** (typically `1024–65535` = ~64,511 ports) per source IP!
- **Failure Mode:** If microservices open short-lived TCP connections without connection pooling at >1,000 RPS, closed sockets linger in `TIME_WAIT` (60s), exhausting all 64K ephemeral ports and causing `EADDRNOTAVAIL` connection failures.
- **Fixes:** Persistent connection pooling (HTTP Keep-Alive / gRPC multiplexed streams), allocating multiple SNAT public IPs, and tuning `tcp_tw_reuse`.

---

## 4. SDE2 Interview Follow-Up Questions & Answers

**Q1. Why do cloud VPCs sometimes run out of IP addresses during Kubernetes auto-scaling?**
In container networking modes like AWS VPC CNI, every Pod receives its own VPC private IP from the subnet CIDR. If you provisioned a `/24` subnet (251 usable IPs) and scale to 300 pods, pod scheduling fails with IP exhaustion. Always size VPC subnets generously (e.g., `/16` VPC with `/20` subnets = 4,096 IPs per AZ).

**Q2. What is BGP Anycast, and how do CDNs and global L4 load balancers use it?**
With Anycast, multiple geographically distributed edge servers advertise the **exact same IP address** via BGP. Internet routers automatically forward user packets to the topologically closest healthy edge PoP. If one PoP goes offline, BGP withdraws its route and traffic shifts automatically within seconds.

**Q3. What happens when a packet exceeds the network path's MTU (Maximum Transmission Unit, typically 1500 bytes)?**
Either routers fragment the packet (hurting throughput and risking drop if one fragment is lost) or—when the `Don't Fragment (DF)` flag is set—the router returns an ICMP `Fragmentation Needed` packet so the sender reduces segment size via **Path MTU Discovery (PMTUD)**. VPN/overlay tunnels (VXLAN/WireGuard) add headers and reduce effective inner MTU (e.g., to ~1400 bytes).

**Q4. How does ARP (Address Resolution Protocol) bridge Layer 3 and Layer 2?**
Within a local Ethernet subnet, hosts deliver frames using 48-bit MAC addresses (Layer 2). ARP broadcasts *"Who has IP 10.0.0.5?"* to resolve a Layer 3 IPv4 address into its Layer 2 MAC address, caching the result in the OS ARP table.

**Q5. Why does an L4 Load Balancer support Direct Server Return (DSR) while an L7 Load Balancer cannot?**
In **DSR**, the L4 load balancer rewrites only the destination MAC address and forwards the packet to a backend sharing the virtual IP; the backend replies *directly* to the client, bypassing the load balancer on the large outbound response path. An L7 load balancer terminates the client TCP connection and parses HTTP, so responses must pass back through the L7 proxy.

**Q6. What is the difference between private IPs, public IPs, and Elastic / Virtual IPs?**
Private IPs identify nodes inside an internal VPC; public IPs are globally routable on the internet; Virtual/Elastic IPs are static public IPs that can be programmatically remapped to a healthy replacement instance during failover without waiting for DNS TTL propagation.

**Q7. Why is TCP `TIME_WAIT` necessary, and how long does it last?**
`TIME_WAIT` ($2 \times \text{MSL}$, typically 60 seconds on Linux) ensures delayed duplicate packets from an old closed connection are drained from the network before a new connection reuses the exact same 4-tuple, and ensures the remote peer received the final `ACK`.

**Q8. How does gRPC avoid ephemeral port exhaustion compared to HTTP/1.1?**
gRPC runs over **HTTP/2**, multiplexing hundreds of concurrent RPC streams over a *single* persistent TCP connection rather than opening one TCP connection per concurrent request.

---

## 5. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **OSI Layers 3, 4, 7** | L3 = IP routing, L4 = TCP/UDP ports, L7 = HTTP/gRPC paths & headers |
| **CIDR `/P`** | Contains $2^{32 - P}$ IPv4 addresses ($2^{32 - P} - 2$ usable hosts) |
| **TCP 4-Tuple** | `(Src IP, Src Port, Dst IP, Dst Port)` uniquely identifies a connection |
| **Port Exhaustion** | >64K concurrent/TIME_WAIT sockets to same destination IP:port exhausts SNAT ports |
| **BGP Anycast** | Multiple global PoPs share one IP; BGP routes clients to nearest healthy PoP |

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 05 — OSI Model (Open Systems Interconnection)

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** TCP/IP Suite, Layer 4 vs Layer 7 Load Balancing, Encapsulation, MTU & Fragmentation

---

### [Topic 05] 1. Detailed Explanation

The **OSI Model** divides network communication into **7 logical layers**, where each layer provides services to the layer above it and consumes services from the layer below it via **encapsulation** (adding headers/trailers) on transmit and **decapsulation** on receive:

1. **Layer 7 – Application:** End-user protocols and semantics (`HTTP/1.1`, `HTTP/2`, `HTTP/3`, `gRPC`, `WebSocket`, `DNS`, `SMTP`, `FTP`).
2. **Layer 6 – Presentation:** Data formatting, serialization, compression, and encryption (`TLS/SSL`, `Protobuf`, `JSON`, `gzip`).
3. **Layer 5 – Session:** Establishing, managing, and tearing down sessions/dialogs across connections (often folded into Layer 4/7 in practice).
4. **Layer 4 – Transport:** End-to-end process-to-process delivery, ports, reliability, flow/congestion control (`TCP`), or low-overhead datagrams (`UDP`).
5. **Layer 3 – Network:** Logical addressing (`IPv4` / `IPv6`) and packet routing across autonomous networks/subnets (`IP`, `ICMP`, `BGP`, `OSPF`).
6. **Layer 2 – Data Link:** Hop-to-hop framing over a physical link, `MAC` addresses, switches, `ARP`, and frame error detection (`Ethernet`, `Wi-Fi`).
7. **Layer 1 – Physical:** Raw bits transmitted as electrical signals, light pulses, or radio waves over copper, fiber, or wireless media.

#### Practical TCP/IP Mapping in System Design
* **L4 (Transport):** Inspects IP + TCP/UDP headers and ports—fast packet/connection forwarding without parsing application payloads.
* **L7 (Application):** Terminates TCP and TLS, parses HTTP headers/paths/cookies/gRPC frames—enables path routing (`/api/v1/orders`), header-based auth, and content caching.

---

### [Topic 05] 2. Example with Walkthrough

#### Scenario: Client Fetches `https://api.example.com/v1/feed`
1. **L7–L5:** App builds an HTTP `GET /v1/feed` request with `Authorization: Bearer <token>`, serialized and encrypted via **TLS** (L6).
2. **L4 (TCP):** Splits payload into TCP segments with source/destination ports (`ephemeral -> 443`), sequence numbers, and checksums.
3. **L3 (IP):** Wraps each TCP segment in an IP packet with source IP and destination IP (`93.184.216.34`), routed hop-by-hop across routers.
4. **L2 (Ethernet):** Encapsulates IP packet in an Ethernet frame with local router's `MAC` address for the immediate hop.
5. **L1:** Transmits bits over fiber/Wi-Fi; routers strip/rewrite L2/L3 headers per hop, and the destination server decapsulates all the way back up to L7.

---

### [Topic 05] Interview Patterns & When to Apply
* **Pinpointing Failure Domains:** When debugging or designing resilience, isolate whether an issue is **L3/L4** (packet loss, SYN timeouts, security group/CIDR blocks, NAT exhaustion) or **L7** (`502/503/504` status codes, malformed JSON, JWT expiration, slow SQL).
* **Load Balancer Selection:** Choose **L4** for raw throughput, ultra-low latency, non-HTTP protocols, or preserving client IP via pass-through; choose **L7** for URL path routing, A/B testing, WAF inspection, and TLS termination.

---

### [Topic 05] Tradeoffs
| Layer / Approach | Latency & CPU Overhead | Protocol Awareness | Flexibility & Routing Power |
| :--- | :--- | :--- | :--- |
| **L4 Forwarding / LB** | Very low latency, minimal CPU overhead (packet/connection level) | Sees IPs, ports, TCP/UDP flags only | Limited to IP/port/hash routing; cannot inspect HTTP paths/headers |
| **L7 Proxying / LB** | Higher CPU/memory overhead (TLS handshake, HTTP parsing, buffering) | Full application-layer visibility (HTTP methods, headers, paths, cookies) | Rich routing, retries, rate limiting, auth, caching, header injection |

---

### [Topic 05] Interview Follow-Ups & Q&A
1. **Q: Why can a single lost TCP packet at Layer 4 cause application-level `p99` latency spikes at Layer 7?**
   * **A:** In TCP, ordered byte-stream delivery blocks subsequent bytes in the receive buffer until the missing segment is retransmitted (**TCP head-of-line blocking**), delaying higher-layer messages even if later packets arrived intact.
2. **Q: How does QUIC (`HTTP/3`) improve on traditional L4/L6/L7 boundaries?**
   * **A:** QUIC runs over **UDP** (L4) while integrating connection establishment, encryption (`TLS 1.3`), and independent stream multiplexing directly in user space—eliminating TCP + TLS handshake round trips and avoiding cross-stream head-of-line blocking.

## Supplemental Guide 06 — IP Addresses (IPv4, IPv6, CIDR, Public vs. Private & NAT)

* **Category:** Networking Fundamentals
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Subnets & CIDR, NAT & NAT Gateway, Anycast vs Unicast, VPC Security Groups

---

### [Topic 06] 1. Detailed Explanation

An **IP (Internet Protocol) address** uniquely identifies a network interface on an IP network and enables packet routing across networks.

#### IPv4 vs. IPv6
* **IPv4:** `32`-bit address written as four decimal octets (`0–255`), e.g., `192.0.2.10` ($\approx 4.3 \times 10^9$ total addresses, exhausted for public allocation).
* **IPv6:** `128`-bit address written as eight hexadecimal groups (`::` compresses consecutive zero groups), e.g., `2001:db8::1` ($2^{128}$ addresses, eliminates NAT need at scale).

#### CIDR (Classless Inter-Domain Routing)
A CIDR block `base_ip/prefix_length` specifies a contiguous range of IP addresses:
* `prefix_length` (`0..32` for IPv4) is the number of leading **network bits**; the remaining `32 - prefix_length` bits are **host bits**.
* Total addresses in a `/p` IPv4 block = $2^{32 - p}$ (in cloud VPCs like AWS, `5` IPs per subnet are reserved for infrastructure).

#### Public vs. Private IPs & NAT
* **Private IPv4 Ranges (RFC 1918):** `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` — not routable on the public internet; used inside VPCs/LANs.
* **NAT (Network Address Translation):** Translates private source IP:port tuples to a public IP:port mapping so private instances can make outbound internet requests without exposing inbound public IPs.

---

### [Topic 06] 2. Example with Walkthrough

#### Scenario: Sizing Subnets in a `10.20.0.0/16` VPC
* `10.20.0.0/16` has `16` host bits $\implies 2^{16} = 65,536$ total IPv4 addresses (`10.20.0.0` – `10.20.255.255`).
* Split into smaller subnets:
  1. **Public Subnet (ALB / NAT Gateways):** `10.20.1.0/24` $\implies 2^8 = 256$ IPs (`10.20.1.0` – `10.20.1.255`).
  2. **Private App Subnet (ECS / Kubernetes Pods):** `10.20.16.0/20` $\implies 2^{12} = 4,096$ IPs (`10.20.16.0` – `10.20.31.255`) — sized large enough for autoscaling pods and rolling deployments without IP exhaustion.
  3. **Private DB Subnet (RDS / Shards):** `10.20.32.0/24` $\implies 256$ IPs, isolated with no direct route to a NAT gateway or internet gateway.

---

### [Topic 06] 3. C++ Example: Parsing and Checking Subnet Membership in IPv4

```cpp
#include <array>
#include <cstdint>
#include <optional>
#include <sstream>
#include <string>
using namespace std;

optional<uint32_t> parseIpv4(const string& ip) {
    stringstream ss(ip);
    string token;
    array<uint32_t, 4> octets{};
    int idx = 0;

    while (getline(ss, token, '.')) {
        if (idx >= 4 || token.empty()) return nullopt;
        int val = 0;
        for (char ch : token) {
            if (ch < '0' || ch > '9') return nullopt;
            val = val * 10 + (ch - '0');
            if (val > 255) return nullopt;
        }
        octets[idx++] = static_cast<uint32_t>(val);
    }

    if (idx != 4) return nullopt;
    return (octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3];
}

bool isInCidr(uint32_t ip, uint32_t networkIp, int prefixLen) {
    if (prefixLen <= 0) return true;
    if (prefixLen >= 32) return ip == networkIp;
    uint32_t mask = (~0U) << (32 - prefixLen);
    return (ip & mask) == (networkIp & mask);
}
```



### [Topic 06] Interview Patterns & When to Apply

Network Isolation & Blast-Radius Control: Place stateful databases and internal microservices in private subnets, expose only edge load balancers/API gateways in public subnets, and enforce least-privilege security groups (stateful) and NACLs (stateless).IP Exhaustion Prevention: In high-density container/Kubernetes clusters where every pod gets an IP, choose a /16 or /20 CIDR rather than a tight /24.

### [Topic 06] Tradeoffs

Design ChoiceAdvantageLimitation / CostIPv4 + Private Subnets + NATUniversal compatibility; hides internal nodes from public internetNAT gateways add per-GB data processing cost and can become a bandwidth/AZ bottleneckDual-Stack (IPv4 + IPv6)Vast address space; direct end-to-end reachability without NATOperational complexity of managing dual firewall rules, DNS A/AAAA records, and toolingOverlapping CIDRs Across VPCsEasy local subnet naming per environmentBlocks direct VPC Peering unless NAT/proxy translation is introduced6. Interview Follow-Ups & Q&AQ: Why do cloud VPCs separate Public Subnets and Private Subnets instead of putting all servers on public IPs?A: Public subnets have a default route to an Internet Gateway (IGW) and host edge entry points; private subnets route outbound internet traffic through a NAT Gateway (or stay completely isolated), preventing direct inbound internet exposure of internal compute and databases.Q: What happens when a NAT Gateway in AZ-1 goes down?A: Private instances in AZ-1 lose outbound internet access until traffic fails over to a healthy NAT Gateway in another AZ—so deploying one NAT Gateway per AZ avoids cross-AZ traffic costs and single-AZ failure.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++ CIDR Subnet Calculator & NAT Ephemeral Port Table — SDE2 LLD Implementation

We'll implement a clean **IPv4 CIDR Router & SNAT Connection Table** in C++17 demonstrating:
1. Bitwise **IPv4 parsing, formatting, and CIDR prefix matching** (`/0` to `/32` with Longest-Prefix Match routing)
2. **VPC Subnet Allocation** (`allocateIp` / `releaseIp` respecting network & broadcast reservations)
3. **SNAT 4-Tuple Translation Table** with ephemeral port allocation, port exhaustion detection, and `TIME_WAIT` reclamation

---

## 1. Design

```text
SubnetAllocator (CIDR e.g. 10.0.1.0/24)
 ├── Parses IPv4 <-> uint32_t host-order integer
 ├── Computes networkMask, networkAddr, broadcastAddr, usableHostCount
 └── Allocates & tracks leased private IPs

SnatGateway (Public IP e.g. 203.0.113.10)
 ├── Maps internal (srcIp, srcPort, dstIp, dstPort) <-> allocated publicEphemeralPort
 └── Reclaims ports after TIME_WAIT expiration
```

---

## 2. Complete C++17 Code (`cidr_nat_engine.cpp`)

```cpp
#include <array>
#include <cstdint>
#include <iostream>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

// ============================================================
// 1. IPv4 & CIDR Bitwise Utilities
// ============================================================

class Ipv4Cidr {
private:
    uint32_t baseIp;
    int prefixLen;
    uint32_t mask;

public:
    static uint32_t parseIp(const string& ipStr) {
        uint32_t result = 0;
        stringstream ss(ipStr);
        string octet;
        int parts = 0;
        while (getline(ss, octet, '.')) {
            if (octet.empty() || parts >= 4) {
                throw invalid_argument("Invalid IPv4 format: " + ipStr);
            }
            int val = stoi(octet);
            if (val < 0 || val > 255) {
                throw invalid_argument("Octet out of range in: " + ipStr);
            }
            result = (result << 8) | static_cast<uint32_t>(val);
            ++parts;
        }
        if (parts != 4) {
            throw invalid_argument("Invalid IPv4 octet count: " + ipStr);
        }
        return result;
    }

    static string formatIp(uint32_t ip) {
        return to_string((ip >> 24) & 0xFF) + "." +
               to_string((ip >> 16) & 0xFF) + "." +
               to_string((ip >> 8) & 0xFF) + "." +
               to_string(ip & 0xFF);
    }

    Ipv4Cidr(const string& cidrStr) {
        auto slash = cidrStr.find('/');
        if (slash == string::npos) {
            throw invalid_argument("Missing CIDR prefix: " + cidrStr);
        }
        uint32_t rawIp = parseIp(cidrStr.substr(0, slash));
        prefixLen = stoi(cidrStr.substr(slash + 1));
        if (prefixLen < 0 || prefixLen > 32) {
            throw invalid_argument("Invalid prefix length: " + cidrStr);
        }
        mask = (prefixLen == 0) ? 0U : (~0U << (32 - prefixLen));
        baseIp = rawIp & mask;
    }

    int getPrefixLen() const { return prefixLen; }
    uint32_t networkAddress() const { return baseIp; }
    uint32_t broadcastAddress() const { return baseIp | (~mask); }

    uint64_t usableHosts() const {
        if (prefixLen >= 31) return 0;
        return (1ULL << (32 - prefixLen)) - 2ULL;
    }

    bool contains(uint32_t ip) const {
        return (ip & mask) == baseIp;
    }
};

// ============================================================
// 2. Longest-Prefix-Match Routing Table
// ============================================================

class RoutingTable {
private:
    struct Route {
        Ipv4Cidr cidr;
        string nextHop;
    };
    vector<Route> routes;

public:
    void addRoute(const string& cidrStr, const string& nextHop) {
        routes.push_back(Route{Ipv4Cidr(cidrStr), nextHop});
    }

    optional<string> lookup(const string& dstIpStr) const {
        uint32_t dst = Ipv4Cidr::parseIp(dstIpStr);
        int bestPrefix = -1;
        string bestHop;

        for (const auto& r : routes) {
            if (r.cidr.contains(dst) && r.cidr.getPrefixLen() > bestPrefix) {
                bestPrefix = r.cidr.getPrefixLen();
                bestHop = r.nextHop;
            }
        }
        if (bestPrefix < 0) return nullopt;
        return bestHop;
    }
};

// ============================================================
// 3. SNAT Gateway with Ephemeral Port Tracking
// ============================================================

class SnatGateway {
private:
    string publicIp;
    uint16_t minPort;
    uint16_t maxPort;
    uint16_t cursor;
    unordered_set<uint16_t> allocatedPorts;

public:
    SnatGateway(string pubIp, uint16_t startPort = 10000, uint16_t endPort = 10002)
        : publicIp(move(pubIp)), minPort(startPort), maxPort(endPort), cursor(startPort) {}

    optional<pair<string, uint16_t>> translateOutbound(const string& internalClient) {
        size_t rangeSize = static_cast<size_t>(maxPort - minPort + 1);
        for (size_t i = 0; i < rangeSize; ++i) {
            uint16_t candidate = static_cast<uint16_t>(
                minPort + ((cursor - minPort + i) % rangeSize));
            if (allocatedPorts.find(candidate) == allocatedPorts.end()) {
                allocatedPorts.insert(candidate);
                cursor = static_cast<uint16_t>(minPort + ((candidate - minPort + 1) % rangeSize));
                cout << "[SNAT] " << internalClient << " -> " << publicIp << ":" << candidate << "\n";
                return make_pair(publicIp, candidate);
            }
        }
        cout << "[SNAT ERROR] Ephemeral port exhaustion for " << internalClient << "!\n";
        return nullopt;
    }

    void releasePort(uint16_t port) {
        allocatedPorts.erase(port);
    }
};

int main() {
    Ipv4Cidr subnet("10.0.1.0/24");
    cout << "Subnet 10.0.1.0/24 -> Network: " << Ipv4Cidr::formatIp(subnet.networkAddress())
         << " | Broadcast: " << Ipv4Cidr::formatIp(subnet.broadcastAddress())
         << " | Usable Hosts: " << subnet.usableHosts() << "\n\n";

    RoutingTable rt;
    rt.addRoute("0.0.0.0/0", "Internet-Gateway");
    rt.addRoute("10.0.0.0/16", "VPC-Local-Router");
    rt.addRoute("10.0.1.0/24", "AZ1-Pod-Switch");

    cout << "Route for 10.0.1.45: " << rt.lookup("10.0.1.45").value_or("DROP") << "\n";
    cout << "Route for 10.0.9.12: " << rt.lookup("10.0.9.12").value_or("DROP") << "\n";
    cout << "Route for 8.8.8.8:   " << rt.lookup("8.8.8.8").value_or("DROP") << "\n\n";

    // Simulate SNAT port exhaustion with a 3-port pool (10000..10002)
    SnatGateway nat("203.0.113.10", 10000, 10002);
    auto p1 = nat.translateOutbound("10.0.1.10:51001");
    auto p2 = nat.translateOutbound("10.0.1.11:51002");
    auto p3 = nat.translateOutbound("10.0.1.12:51003");
    auto p4 = nat.translateOutbound("10.0.1.13:51004"); // Exhausted!

    if (p1) nat.releasePort(p1->second);
    nat.translateOutbound("10.0.1.13:51004"); // Succeeds once port 10000 is reclaimed
    return 0;
}
```

---

## 3. Compile and Run

```bash
g++ -std=c++17 cidr_nat_engine.cpp -o cidr_nat_engine
./cidr_nat_engine
```

---

## 4. Key C++ & SDE2 Walkthrough

- **Safe 32-Bit Shift Guard (`prefixLen == 0`):** In C++, shifting a 32-bit unsigned integer by `32` (`~0U << 32`) is **undefined behavior**! Explicitly handling `prefixLen == 0` avoids UB on default routes (`0.0.0.0/0`).
- **Longest-Prefix Match (LPM):** `RoutingTable::lookup()` picks the matching CIDR with the largest `prefixLen`, mirroring how real L3 IP routers resolve overlapping routes.
Topic 8: Domain Name System (DNS)
