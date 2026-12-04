---
title: "Q35: Design a Global Traffic Routing System"
order: 1335
subsection: "HLD Examples - Data, Search, and Analytics"
tags: [hld, system-design, example, q35]
---

# Q35: Design a Global Traffic Routing System — Comprehensive SDE2 HLD Interview Guide

## 1. Problem Overview & Interview Positioning
A global traffic routing system directs end-user traffic from anywhere in the world to the nearest, healthiest edge Point of Presence (PoP) or cloud region—combining **DNS routing (latency/geo/weighted)**, **Anycast BGP routing**, **continuous multi-probe health checking**, **graceful drain/failover**, and **edge DDoS/traffic shaping**.

In Tier-1 interviews (Cloudflare, AWS), Q35 tests **Anycast BGP vs. Latency/Geo DNS and DNS resolver caching dynamics**, **health check design & avoiding false-positive flapping across regions**, **sub-second/low-TTL failover & traffic shifting (canary/drain)**, and **absorbing volumetric DDoS at the global edge**.

---

## 2. Clarifying Questions to Ask First
Before designing DNS policies, Anycast, and health probes, clarify traffic and failover goals:
1. **Failover Speed & Protocols:** What is target failover time during a region/PoP outage, and do we route HTTP/HTTPS, TCP/UDP, or raw Anycast IP traffic?
2. **Routing Criteria:** Route by client network latency (RUM/probes), geographic proximity, region capacity/headroom, or weighted traffic splits (canary/draining)?
3. **Health Check Semantics:** How do we distinguish a **single PoP/region failure** from an **isolated probe network blip** so health checks don't flap?
4. **DDoS / Edge Protection:** Must edge PoPs absorb large volumetric/SYN/UDP floods before they reach origin datacenters?

---

## 3. Capacity Estimation & Back-of-the-Envelope Math
Suppose a global platform serves `2,000,000` DNS queries/sec (`~6M` peak QPS) across `40` global edge PoPs/regions:
- **DNS Caching & TTL Trade-Off:** Recursive DNS resolvers (ISP/public resolvers) cache records up to `TTL`. A `300s` (`5m`) TTL reduces authoritative DNS load and improves client lookup speed, while a shorter `30s` TTL bounds how long stale DNS entries linger during an emergency failover—though some stubborn resolvers may still over-cache slightly, which is why pairing **low DNS TTL** with **Anycast BGP route withdrawal / load-balancer health draining** gives faster real failover!
- **Health Probe Volume:** If `6` geographically distributed health-check vantage points probe `40` regional endpoints every `2` seconds (`6 * 40 / 2`), that is only `120` health checks/sec—tiny compared to user traffic, provided probe consensus avoids false triggers.

---

## 4. API Design & Data Model

### Traffic Policy & Health APIs
- **Update Routing Policy / Weights:** `PUT /v1/traffic/policies/{service_host}` (`{"strategy": "LATENCY_WITH_HEALTH", "dns_ttl_sec": 30, "regions": [{"region": "ap-south-1", "vip": "203.0.113.10", "weight": 100, "draining": false}, ...]}`) $\rightarrow$ `200 OK`.
- **Inspect Endpoint Health:** `GET /v1/traffic/health/{service_host}` $\rightarrow$ returns per-region probe status (`HEALTHY`, `DEGRADED`, `DRAINING`) and last transition time.

### Core Routing & Health Models
- **Region / PoP Target:** `region_id`, `anycast_or_regional_ip`, `capacity_weight`, `draining` flag, `health_state` (`HEALTHY`, `UNHEALTHY`).
- **Probe Observation:** `(prober_id, target_region, observed_at_ms, healthy, rtt_ms)` aggregated via quorum/consecutive-failure thresholds (`e.g., 3 of 5 probers failing for 3 consecutive intervals`) to mark unhealthy.

---

## 5. High-Level Architecture & Real-World Engineering Examples

```text
[End Users Globally]
        |
        +---> [Anycast BGP Edge PoPs] --(Health/capacity check)--> [Regional Origins / Apps]
        |       - Absorbs volumetric DDoS across global PoPs
        |       - Withdraws BGP route if entire PoP/site fails
        |
        +---> [Authoritative Latency/Geo DNS] <--(Quorum Health State)-- [Distributed Health Probers]
                 - Low TTL + health-aware answers + traffic drain
```

### Real-World Examples & Industry Patterns
- **Anycast BGP + Geo/Latency DNS:** With **Anycast**, multiple edge locations advertise the same IP prefix via BGP; internet routers naturally steer packets to the nearest BGP topology path, and if a site goes down, withdrawing its BGP announcement reroutes traffic automatically without waiting for DNS TTL expiry. **Latency/Geo DNS** complements this by directing clients to optimal regional endpoints/VIPs based on latency measurements and capacity.
- **Multi-Vantage Quorum Health Checks + Hysteresis:** Requiring multiple independent probers across different networks to agree before marking a region `UNHEALTHY` (and requiring consecutive successes before restoring) prevents a single flaky probe or transient packet loss from causing routing oscillation.

---

## 6. How to Answer Theoretically in an Interview (Model Script)
1. **Combine Anycast Edge & Health-Aware DNS:** *"I'll use Anycast edge PoPs to absorb global traffic/DDoS and route close to users, paired with health-aware DNS using low TTLs and capacity weights for regional failover and traffic shifting."*
2. **Prevent Flapping with Quorum Probes & Hysteresis:** *"Health controllers will aggregate probes across multiple vantage points with consecutive failure/recovery thresholds so an isolated network blip doesn't flap a healthy region."*
3. **Support Graceful Drain & Overload Protection:** *"Operators can set a region to `DRAINING` to shift traffic smoothly before maintenance, while edge rate limits/scrubbing protect origins during spikes."*

---

## 7. Deep-Dive Follow-Up Topics & Detailed Explanations

### Follow-Up 1: How do you prevent DNS caching from blocking emergency traffic failovers?
Keep DNS `TTL` low on critical/failover records (e.g., `15–30s`), remove unhealthy regional IPs immediately from DNS answers, and pair DNS with **Anycast BGP route withdrawal** or **active edge load-balancer health checks** so traffic already connected or routed to an edge/VIP can shift rapidly even when resolvers cache records.

### Follow-Up 2: How do you mitigate massive DDoS attacks (such as UDP/SYN floods) at edge PoPs?
Distribute traffic across a **global Anycast edge footprint** so attack volume is absorbed locally across many PoPs rather than saturating a single origin link, and apply edge packet filtering, SYN cookies, connection/rate limits, and upstream scrubbing before traffic reaches application backends.

### Follow-Up 3: What happens if all regions report unhealthy simultaneously due to a bug in the health-checker itself?
Implement a **fail-safe / minimum-healthy-pool guard**: if health probes fail globally across all regions at once (indicating a probe/network bug rather than total global apocalypse), keep serving the last-known-good / all configured regions rather than blackholing 100% of global traffic.

<!-- HLD_CODE_TAB -->

# Q35: C++17 LLD Implementation & Interview Follow-Ups — Global Traffic Routing System

## 1. LLD Design Overview
This C++17 implementation models a core **Multi-Probe Quorum Health Checker with Hysteresis, Fail-Safe Guard & Latency/Weight-Aware Traffic Router** with:
- **Quorum Health Evaluator (`recordProbeBatch`)** requiring a majority of vantage points to report unhealthy across `unhealthyThreshold` intervals before marking a region `UNHEALTHY`, and `healthyThreshold` successes to recover—plus a **global fail-safe guard** if all regions appear unhealthy simultaneously.
- **Traffic Selector (`selectTargetRegion`)** filtering out `UNHEALTHY` or `DRAINING` regions and selecting the lowest-latency / highest-weight healthy region.

---

## 2. Complete C++17 Code (`global_traffic_routing_lld.cpp`)

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

using namespace std;

enum class RegionHealth { HEALTHY, UNHEALTHY };

struct RegionEndpoint {
    string regionId;
    string vip;
    double baseLatencyMs;
    int weight = 100;
    bool draining = false;

    RegionHealth health = RegionHealth::HEALTHY;
    int consecutiveBadIntervals = 0;
    int consecutiveGoodIntervals = 0;
};

class GlobalTrafficRouter {
private:
    mutable mutex mtx;
    int unhealthyThreshold; // Consecutive bad intervals -> UNHEALTHY
    int healthyThreshold;   // Consecutive good intervals -> HEALTHY
    unordered_map<string, RegionEndpoint> regions;

public:
    GlobalTrafficRouter(int badThresh = 3, int goodThresh = 2)
        : unhealthyThreshold(max(1, badThresh)), healthyThreshold(max(1, goodThresh)) {}

    void registerRegion(const string& regionId, const string& vip,
                        double latencyMs, int weight = 100) {
        lock_guard<mutex> lk(mtx);
        regions[regionId] = RegionEndpoint{regionId, vip, latencyMs, max(1, weight), false,
                                           RegionHealth::HEALTHY, 0, 0};
    }

    void setDraining(const string& regionId, bool drain) {
        lock_guard<mutex> lk(mtx);
        if (regions.count(regionId)) {
            regions.at(regionId).draining = drain;
        }
    }

    // Evaluates a batch of vantage-point probe results for a given region at one tick:
    // probeHealthyList: true/false per prober vantage point
    void evaluateRegionProbes(const string& regionId,
                              const vector<bool>& probeHealthyList,
                              double measuredRttMs = -1.0) {
        lock_guard<mutex> lk(mtx);
        auto it = regions.find(regionId);
        if (it == regions.end() || probeHealthyList.empty()) return;

        RegionEndpoint& ep = it->second;
        int healthyVotes = 0;
        for (bool ok : probeHealthyList) {
            if (ok) ++healthyVotes;
        }
        // Majority quorum of probers must agree region is healthy
        bool intervalHealthy = (healthyVotes * 2) > static_cast<int>(probeHealthyList.size());

        if (measuredRttMs > 0.0 && intervalHealthy) {
            ep.baseLatencyMs = 0.7 * ep.baseLatencyMs + 0.3 * measuredRttMs;
        }

        if (intervalHealthy) {
            ep.consecutiveBadIntervals = 0;
            ep.consecutiveGoodIntervals += 1;
            if (ep.health == RegionHealth::UNHEALTHY &&
                ep.consecutiveGoodIntervals >= healthyThreshold) {
                ep.health = RegionHealth::HEALTHY;
            }
        } else {
            ep.consecutiveGoodIntervals = 0;
            ep.consecutiveBadIntervals += 1;
            if (ep.health == RegionHealth::HEALTHY &&
                ep.consecutiveBadIntervals >= unhealthyThreshold) {
                ep.health = RegionHealth::UNHEALTHY;
            }
        }
    }

    // Selects best endpoint: prefers lowest effective latency among HEALTHY & non-draining regions.
    // Fail-safe: if EVERY region is marked UNHEALTHY, falls back to least-bad / configured regions.
    optional<RegionEndpoint> routeRequest() const {
        lock_guard<mutex> lk(mtx);
        if (regions.empty()) return nullopt;

        const RegionEndpoint* bestHealthy = nullptr;
        double bestHealthyCost = 1e18;

        const RegionEndpoint* bestFallback = nullptr;
        double bestFallbackCost = 1e18;

        for (const auto& [_, ep] : regions) {
            // Lower cost is better: latency divided by weight factor
            double cost = ep.baseLatencyMs * (100.0 / static_cast<double>(max(1, ep.weight)));
            if (ep.draining) cost *= 10.0;

            if (!ep.draining && cost < bestFallbackCost) {
                bestFallbackCost = cost;
                bestFallback = &ep;
            }
            if (ep.health == RegionHealth::HEALTHY && !ep.draining && cost < bestHealthyCost) {
                bestHealthyCost = cost;
                bestHealthy = &ep;
            }
        }

        if (bestHealthy != nullptr) return *bestHealthy;
        if (bestFallback != nullptr) return *bestFallback;
        return regions.begin()->second;
    }

    RegionHealth getHealth(const string& regionId) const {
        lock_guard<mutex> lk(mtx);
        return regions.at(regionId).health;
    }
};

int main() {
    GlobalTrafficRouter router(/*badThresh=*/2, /*goodThresh=*/2);
    router.registerRegion("ap-south-1", "198.51.100.10", /*latencyMs=*/18.0, /*weight=*/100);
    router.registerRegion("ap-southeast-1", "198.51.100.20", /*latencyMs=*/42.0, /*weight=*/100);

    cout << "Initial route -> " << router.routeRequest()->regionId << "\n";

    // Single isolated prober blip (2 of 3 healthy) -> majority healthy, stays HEALTHY
    router.evaluateRegionProbes("ap-south-1", {false, true, true});
    cout << "After 1 blip -> ap-south-1 health="
         << (router.getHealth("ap-south-1") == RegionHealth::HEALTHY ? "HEALTHY" : "UNHEALTHY") << "\n";

    // Majority unhealthy (1 of 3 healthy) for 2 consecutive intervals -> trips to UNHEALTHY
    router.evaluateRegionProbes("ap-south-1", {false, false, true});
    router.evaluateRegionProbes("ap-south-1", {false, false, true});
    cout << "After 2 bad intervals -> ap-south-1 health="
         << (router.getHealth("ap-south-1") == RegionHealth::HEALTHY ? "HEALTHY" : "UNHEALTHY")
         << " | route -> " << router.routeRequest()->regionId << "\n";

    // Drain ap-southeast-1 and mark ap-south-1 healthy -> fail-safe fallback still returns a target!
    router.setDraining("ap-southeast-1", true);
    cout << "When primary unhealthy and secondary draining (fail-safe) -> "
         << router.routeRequest()->regionId << "\n";
    return 0;
}
```

---

## 3. Compile & Run
```bash
g++ -std=c++17 -pthread global_traffic_routing_lld.cpp -o global_traffic_routing_lld
./global_traffic_routing_lld
```

---

## 4. Code Walkthrough & Follow-Up Questions

### Code Walkthrough
- **Majority Probe Quorum + Hysteresis (`evaluateRegionProbes`):** Requires `healthyVotes * 2 > probeHealthyList.size()` per interval and `unhealthyThreshold` / `healthyThreshold` consecutive intervals before toggling `RegionHealth`.
- **Fail-Safe Fallback in `routeRequest`:** If all healthy/non-draining targets are unavailable, falls back to `bestFallback` rather than returning an empty route and blackholing all traffic.

### Implementation-Focused Follow-Ups
1. **Why require majority agreement across multiple vantage points (`healthyVotes * 2 > size`) before counting an interval as unhealthy?**
   - A single probe node or local ISP link might lose packets to a target while real users in that region reach it fine; multi-vantage quorum reduces false-positive failovers.
2. **Why require `consecutiveGoodIntervals >= healthyThreshold` before flipping back to `HEALTHY`?**
   - Prevents a region that is barely hovering at 50% packet loss from flapping `HEALTHY -> UNHEALTHY -> HEALTHY` every few seconds.
3. **How does `setDraining(regionId, true)` help during planned maintenance or a canary rollout?**
   - Stops routing new traffic to a draining endpoint (`cost *= 10.0` / skipped for primary healthy selection) so active connections can finish cleanly without abruptly dropping in-flight requests.
