---
title: "Latency vs. Throughput vs. Bandwidth"
order: 1103
subsection: "HLD Concepts - Core System Design Concepts"
tags: [hld, system-design, topic-03]
---

# Latency vs. Throughput vs. Bandwidth — Complete SDE2 Interview Guide

Understanding the relationship between **Latency**, **Throughput**, and **Bandwidth**—and why optimizing one frequently degrades the other—is essential for capacity planning, tail-latency debugging, and architectural tradeoffs in SDE2 interviews.

You should be able to explain:
- Precise definitions and units of Latency, Throughput, and Bandwidth
- The highway / pipe analogy and Little's Law ($L = \lambda \cdot W$)
- Why average latency lies and why SDE2s optimize **p95 / p99 / p99.9** tail latency
- The fundamental Latency vs. Throughput tradeoff (batching, Nagle's algorithm, queuing)
- Practical techniques to lower latency vs. maximize throughput
- Follow-up questions an interviewer might ask

---

## 1. Definitions & Core Differences

| Metric | Definition | Typical Units | What Hurts It |
| :--- | :--- | :--- | :--- |
| **Latency** | Time taken for a *single* request/packet to travel from source to destination and return (RTT) | `ms`, `µs`, `ns` | Speed-of-light distance, DNS/TLS handshakes, disk seeks, lock contention, queue wait time |
| **Throughput** | Actual rate of successfully completed operations or data transferred per unit time | `RPS`, `TPS`, `MB/s` | CPU saturation, small unbatched I/O syscalls, synchronous blocking, narrow network links |
| **Bandwidth** | Maximum theoretical data transfer capacity of a network link or bus | `Mbps`, `Gbps`, `GB/s` | Physical NIC/fiber limits, shared noisy-neighbor links |

### The Highway Analogy
- **Bandwidth:** Number of lanes on the highway (e.g., 8 lanes wide).
- **Latency:** Time it takes *one* sports car to drive from City A to City B.
- **Throughput:** Actual number of cars arriving at City B per hour.
  - A wide 8-lane highway (high bandwidth) still has high latency if City A and City B are 1,000 miles apart.
  - Adding lanes increases bandwidth, which increases throughput *until* the tollbooth (CPU/DB lock) becomes the bottleneck.

---

## 2. Little's Law: Connecting Concurrency, Throughput, and Latency

Little's Law is one of the most useful quantitative formulas in system design:

$$L = \lambda \times W$$

Where:
- $L$ = Average number of concurrent requests in the system
- $\lambda$ = Average arrival/completion rate (**Throughput**, in RPS)
- $W$ = Average time a request spends in the system (**Latency**, in seconds)

### Practical Interview Calculation
Suppose your service processes $\lambda = 2,000\text{ RPS}$ with an average latency of $W = 50\text{ ms} = 0.05\text{ s}$:
$$L = 2,000 \times 0.05 = 100 \text{ concurrent requests}$$

Now suppose a slow downstream database query causes latency $W$ to spike $10\times$ to $500\text{ ms}$ ($0.5\text{ s}$):
$$L = 2,000 \times 0.5 = 1,000 \text{ concurrent requests}$$
If your server's thread pool or connection limit is 256, the server immediately saturates and starts dropping requests—even though incoming RPS ($\lambda$) never increased!

---

## 3. Why Tail Latency (p95, p99, p99.9) Matters More Than Average

Suppose 99 requests complete in `10 ms` and 1 request takes `2,010 ms`:
- **Mean (Average) Latency:** $\frac{99 \times 10 + 2010}{100} = 30\text{ ms}$ (looks healthy!)
- **p99 Latency:** `2,010 ms` (1 in 100 requests waits over 2 seconds).

### Fan-Out Amplification ("The Tail at Scale")
In a microservices architecture, rendering a single product page fans out in parallel to **20 backend services**. Even if *each* service has a 99% chance of responding within 50 ms ($p = 0.99$):

$$P(\text{all 20 respond within 50 ms}) = 0.99^{20} \approx 81.8\%$$

Nearly **1 in 5 user page loads** experiences the slow p99 tail latency!

---

## 4. The Latency vs. Throughput Tradeoff

```text
Low Latency Mode (Immediate Flush):
Req 1 -> [Send immediately] (1 ms wait, 1 syscall)
Req 2 -> [Send immediately] (1 ms wait, 1 syscall)
Result: Lowest single-request latency, lower max throughput due to syscall/network overhead.

High Throughput Mode (Micro-Batching):
Req 1 ─┐
Req 2 ─┼─► [Batch Buffer: wait up to 10 ms or 64 items] -> [Single bulk write]
Req 3 ─┘
Result: Much higher total RPS/MBps, but Req 1 pays up to 10 ms batching latency.
```

---

## 5. How to Improve Latency vs. Throughput

| Goal | Proven Engineering Techniques |
| :--- | :--- |
| **Reduce Latency** | CDN edge caching, geographic multi-region placement, in-memory caching (Redis), HTTP/2 or HTTP/3 connection reuse (avoid TCP/TLS handshakes), zero-copy serialization (Protobuf/FlatBuffers), hedged requests |
| **Increase Throughput** | Micro-batching writes (Kafka linger.ms, DB bulk inserts), asynchronous non-blocking I/O (`epoll`/`io_uring`), horizontal scaling, partitioning/sharding, compression (zstd/lz4) |

---

## 6. SDE2 Interview Follow-Up Questions & Answers

**Q1. Can a system have high bandwidth, low throughput, and high latency simultaneously?**
Yes. Example: transferring tiny 100-byte records synchronously one-by-one over a transoceanic 100 Gbps fiber link (`RTT = 150 ms`). Because each request waits 150 ms for an ACK before sending the next 100 bytes, throughput is capped at $\frac{100\text{ B}}{0.15\text{ s}} \approx 667\text{ B/s}$ despite 100 Gbps bandwidth. Fix: pipelining, larger TCP windows, and batching.

**Q2. What are "hedged requests," and when should you use them?**
A hedged request sends the same idempotent read request to a secondary replica if the primary replica has not responded within the p95 latency threshold (e.g., 15 ms), taking whichever response arrives first and canceling the slower one. It cuts p99.9 tail latency dramatically while adding only ~5% extra load.

**Q3. What is the "hockey-stick" latency curve under high utilization?**
Per queuing theory ($M/M/1$ queue), wait time scales as $\frac{\rho}{1 - \rho}$ where $\rho$ is utilization. Below 70% utilization, latency rises gently; above 80–85% utilization, tiny arrival bursts cause queue lengths and latency to shoot vertically toward infinity.

**Q4. Why do systems disable Nagle's algorithm (`TCP_NODELAY`) for low-latency RPCs?**
Nagle's algorithm buffers small outgoing TCP packets waiting for an ACK or a full MSS segment to improve bandwidth efficiency, adding up to 40–200 ms of artificial delay when combined with TCP Delayed ACKs. Setting `TCP_NODELAY` sends packets immediately.

**Q5. How does compression affect latency vs. throughput?**
Over slow or bandwidth-constrained networks, fast compression (`LZ4`, `Snappy`, `Zstd`) reduces payload bytes, *both* increasing throughput and lowering network transit latency. Over ultra-fast local networks (`100 Gbps`), heavy compression (`gzip -9`) can burn CPU and *increase* latency.

**Q6. Why are percentiles non-aggregatable across servers?**
You cannot average the p99 of Server A (`50 ms`) and Server B (`200 ms`) to get the cluster's true p99—especially if Server B handled $10\times$ more traffic. You must merge **HDR Histograms** or **t-digests** across nodes.

**Q7. What causes sudden p99 latency spikes in an otherwise healthy C++/Java/Go service?**
Stop-the-world GC pauses (Java/Go), page faults / swap usage, mutex lock contention on hot shared maps, synchronous disk `fsync` stalls, and noisy-neighbor CPU throttling in containers.

**Q8. How does asynchronous I/O improve throughput without magic hardware?**
Instead of blocking one OS thread per waiting network/disk call (wasting RAM on stacks and CPU on context switches), an event loop (`epoll` / `io_uring`) multiplexes tens of thousands of concurrent sockets on a small pool of worker threads matched to CPU cores.

---

## 7. Quick Revision Sheet

| Concept | One-Line Summary |
| :--- | :--- |
| **Latency** | Time for one request round-trip (`ms`) |
| **Throughput** | Completed work per unit time (`RPS`, `MB/s`) |
| **Bandwidth** | Maximum theoretical channel capacity (`Gbps`) |
| **Little's Law** | $L = \lambda \times W$ (Concurrency = Throughput $\times$ Latency) |
| **Tail Amplification** | Fan-out across $N$ services turns rare p99 stalls into frequent user delays |
| **Micro-Batching** | Trades small upfront wait time for large throughput gains |
Topic 4: Consistent Hashing

<!-- HLD_SUPPLEMENTAL_GUIDES_START -->

## Supplemental Deep Dives

## Supplemental Guide 02 — Latency vs. Throughput vs. Bandwidth

* **Category:** Core Concepts
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Tail Latency (`p95`/`p99`), Little's Law, Batching, Compression, Backpressure

---

### [Topic 02] 1. Detailed Explanation

These three metrics describe **how fast** and **how much** work a system or network can perform, and optimizing one often degrades another:

1. **Latency (Time per Operation):**
   * The elapsed time from when a request is sent until the response is received (measured in `ms`, `µs`, or `ns`).
   * **Tail Latency (`p95`, `p99`, `p99.9`):** Average latency hides outliers. In microservice fan-out architectures where one page load triggers `20` backend RPCs, the probability that at least one RPC hits its `p99` latency is $1 - 0.99^{20} \approx 18.2\%$.
2. **Throughput (Operations or Data per Unit Time):**
   * The actual rate of completed work achieved by the system—measured in **Requests Per Second (RPS / QPS)**, **Transactions Per Second (TPS)**, or **MB/s** actual transfer rate.
3. **Bandwidth (Maximum Theoretical Capacity):**
   * The **maximum theoretical data transfer capacity** of a communication channel or pipeline (e.g., a `10 Gbps` NIC or `100 MB/s` disk bus). Throughput can never exceed bandwidth (`Throughput <= Bandwidth`).

#### Little's Law (Connecting Concurrency, Throughput, and Latency)
$$L = \lambda \times W$$
* $L$: Average number of concurrent requests in the system (concurrency).
* $\lambda$: Average arrival/completion rate (**Throughput**).
* $W$: Average time a request spends in the system (**Latency**).

---

### [Topic 02] 2. Example with Walkthrough

#### Scenario: Network Pipe & API Server Capacity Calculation
* **Highway Analogy:**
  * **Bandwidth** = Number of lanes on the highway (`4` lanes).
  * **Latency** = Time for one car to drive from City A to City B (`60` minutes).
  * **Throughput** = Number of cars arriving at City B per hour (`4,000` cars/hour).
* **Concrete Backend Calculation:**
  * Suppose a server has `50` worker threads ($L = 50$) and each database-backed API request takes $W = 25\text{ ms} = 0.025\text{ s}$ (**Latency**).
  * By Little's Law, maximum **Throughput** is:
    $$\lambda = \frac{L}{W} = \frac{50}{0.025\text{ s}} = 2,000\text{ RPS}$$
  * If each response payload is `100 KB`, the required network **Bandwidth** is:
    $$2,000\text{ req/s} \times 100\text{ KB} = 200\text{ MB/s} = 1.6\text{ Gbps}$$
  * On a `1 Gbps` NIC (`125 MB/s` bandwidth ceiling), the NIC saturates at `1,250 RPS`—queuing delays spike and **latency** skyrockets!

---

### [Topic 02] 3. C++ Example: Measuring Tail Latency (`p50`, `p95`, `p99`) & Throughput

```cpp
#include <algorithm>
#include <chrono>
#include <iostream>
#include <vector>
using namespace std;

struct MetricsReport {
    double throughputRps;
    double p50Us;
    double p95Us;
    double p99Us;
};

MetricsReport computeMetrics(vector<double>& latenciesUs, double totalWallSeconds) {
    sort(latenciesUs.begin(), latenciesUs.end());
    size_t n = latenciesUs.size();

    auto percentile = [&](double p) -> double {
        if (n == 0) return 0.0;
        size_t idx = static_cast<size_t>(p * (n - 1));
        return latenciesUs[idx];
    };

    return MetricsReport{
        static_cast<double>(n) / totalWallSeconds,
        percentile(0.50),
        percentile(0.95),
        percentile(0.99)
    };
}
```



### [Topic 02] Interview Patterns & When to Apply

Back-of-the-Envelope Estimation: Always convert QPS * payload_size into Mbps/Gbps to verify you don't exceed a single NIC (1–10 Gbps) or cross-region link.Tail-Latency Mitigation: Use hedged requests (send a duplicate request if primary exceeds p95 timeout), request coalescing, and circuit breakers so slow downstream dependencies don't exhaust worker pools.

### [Topic 02] Tradeoffs

Optimization TechniqueImpact on LatencyImpact on ThroughputImpact on BandwidthBatching (linger.ms in Kafka)Increases individual request wait timeDramatically increases ops/sec by amortizing syscalls & disk fsyncsBetter payload-to-header ratioPayload Compression (zstd / gzip)Adds CPU compression/decompression time (can hurt small payloads)Increases effective throughput over slow networksReduces bytes transmitted over the wireLarger Thread/Connection PoolsIncreases context switching & lock contention if over-provisionedIncreases throughput up to CPU/IO saturationHigher peak concurrent transfer6. Interview Follow-Ups & Q&AQ: Why can a system have low latency yet low throughput?A: Processing one request sequentially in 1 ms gives 1 ms latency, but with a single thread and no pipelining/concurrency, throughput is capped at 1,000 RPS even if CPU/network resources sit mostly idle.Q: Why should you measure p99 instead of mean latency?A: Because latency distributions are heavily right-skewed (GC pauses, cache misses, disk compaction, TCP retransmits), so 99% of users may see 5 ms while the 1% highest-value users (who often have the largest shopping carts or timelines) experience 2,000 ms.

## Supplemental Guide 61 — Latency vs. Throughput (Deep-Dive Tradeoff Analysis)

* **Category:** System Design Tradeoffs
* **Interview Priority:** **P1 – Foundational**
* **Related Concepts:** Batching, Concurrency & Queueing Theory, Tail Latency (`p99`), Backpressure

---

### [Topic 61] 1. Detailed Explanation

**Latency** is the time taken for **one request/item** to travel through the system (`ms` / `µs`), while **Throughput** is the **total rate of work completed** per unit time (`RPS`, `TPS`, `events/sec`, or `MB/s`).

They often pull in **opposite directions** when you tune systems for efficiency:
* **Batching & Buffering** group multiple items together to amortize network round trips, syscalls, and disk `fsync`s—**boosting throughput** dramatically, while **increasing latency** for individual items waiting for the batch to fill or flush (`linger.ms`).
* **Unbounded Concurrency / Over-Queueing** can push throughput to a wall while causing **queue buildup and severe latency spikes** (as queues fill up, every arriving request waits longer).

---

### [Topic 61] 2. Example with Walkthrough

#### Scenario: Tuning Log / Event Ingestion Pipeline (`100,000` Events/Sec)
* **Low-Latency / No-Batch Mode:** Every single event triggers a separate network flush and disk write $\to$ low per-event serialization wait when load is tiny, but high syscall/network overhead caps max throughput and saturates under a `100k/sec` spike.
* **Batched Mode (`batch_size = 256` or `linger_ms = 10ms`):** Producer buffers events up to `256` items or `10 ms` (whichever comes first) and sends one compressed batch $\to$ **increases throughput by `10x–50x`** with at most `~10 ms` extra batching delay.

---

### [Topic 61] Interview Patterns & When to Apply
* **State Your Primary Objective Per Workload:** Interactive user APIs/search/auth usually prioritize **low tail latency (`p95`/`p99`)**; ingestion pipelines, log/clickstream collectors, and ETL/analytics jobs usually prioritize **high throughput and cost efficiency** (with bounded batching delays).

---

### [Topic 61] Tradeoffs
| Tuning Lever | Effect on Latency | Effect on Throughput | When to Use |
| :--- | :--- | :--- | :--- |
| **Larger Batch Size / `linger.ms`** | Increases wait time per item | **Increases** throughput significantly | Event streams, logs, metrics, bulk DB writes |
| **Aggressive Flush (`batch_size = 1`)** | **Lowers** batching wait time | **Lowers** throughput due to per-item overhead | Real-time interactive RPCs / low-volume critical calls |
| **Payload Compression** | Adds CPU encode/decode time | Increases throughput over bandwidth-limited links | Large payloads over WAN/network links |

---

### [Topic 61] Interview Follow-Ups & Q&A
1. **Q: How does *queueing* affect latency when arrival rate approaches or briefly exceeds service capacity?**
   * **A:** Once utilization approaches `100%` of capacity, queue length grows non-linearly and wait time spikes sharply—using **rate limiting, load shedding, bounded queues, and autoscaling** keeps queues short and latency predictable.
<!-- HLD_SUPPLEMENTAL_GUIDES_END -->

<!-- HLD_CODE_TAB -->

# C++17 Implementation — Latency, Throughput, and Bandwidth Metrics

This small thread-safe accumulator reports request rate, byte throughput, error rate, and average latency for a caller-supplied measurement interval. A production service would export histograms for percentile latency and aggregate these counters across instances.

## Implementation

```cpp
#include <chrono>
#include <cstdint>
#include <iostream>
#include <mutex>
#include <stdexcept>

class MetricsWindow {
public:
    struct Snapshot {
        std::uint64_t requests;
        std::uint64_t errors;
        std::uint64_t bytes;
        double requestsPerSecond;
        double bytesPerSecond;
        double errorRate;
        double averageLatencyMs;
    };

    void record(std::chrono::steady_clock::duration latency,
                std::uint64_t responseBytes,
                bool succeeded) {
        if (latency < std::chrono::steady_clock::duration::zero()) {
            throw std::invalid_argument("latency cannot be negative");
        }

        const auto latencyNs = std::chrono::duration_cast<std::chrono::nanoseconds>(latency);
        std::lock_guard<std::mutex> lock(mutex_);
        ++requests_;
        errors_ += succeeded ? 0U : 1U;
        bytes_ += responseBytes;
        totalLatency_ += latencyNs;
    }

    Snapshot takeSnapshotAndReset(std::chrono::duration<double> elapsed) {
        if (elapsed.count() <= 0.0) {
            throw std::invalid_argument("elapsed interval must be positive");
        }

        std::lock_guard<std::mutex> lock(mutex_);
        Snapshot result{requests_, errors_, bytes_, 0.0, 0.0, 0.0, 0.0};
        const double seconds = elapsed.count();
        if (requests_ != 0) {
            result.requestsPerSecond = static_cast<double>(requests_) / seconds;
            result.bytesPerSecond = static_cast<double>(bytes_) / seconds;
            result.errorRate = static_cast<double>(errors_) / static_cast<double>(requests_);
            result.averageLatencyMs =
                std::chrono::duration<double, std::milli>(totalLatency_).count()
                / static_cast<double>(requests_);
        }

        requests_ = 0;
        errors_ = 0;
        bytes_ = 0;
        totalLatency_ = std::chrono::nanoseconds::zero();
        return result;
    }

private:
    std::mutex mutex_;
    std::uint64_t requests_ = 0;
    std::uint64_t errors_ = 0;
    std::uint64_t bytes_ = 0;
    std::chrono::nanoseconds totalLatency_{0};
};

int main() {
    MetricsWindow metrics;
    metrics.record(std::chrono::milliseconds(42), 2048, true);
    metrics.record(std::chrono::milliseconds(80), 512, false);

    const auto sample = metrics.takeSnapshotAndReset(std::chrono::seconds(1));
    std::cout << "RPS=" << sample.requestsPerSecond
              << " bytes/s=" << sample.bytesPerSecond
              << " error-rate=" << sample.errorRate
              << " average-latency-ms=" << sample.averageLatencyMs << '\n';
}
```

Compile with `g++ -std=c++17 -O2 -pthread metrics.cpp -o metrics`. The snapshot reports bytes per second; multiply by eight when the required bandwidth unit is bits per second.
