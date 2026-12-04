---
title: I/O Multiplexing: select, poll, and epoll
order: 29
subsection: "Operating Systems / I/O Multiplexing"
tags: [cs-core, operating-systems, io]
---

# I/O Multiplexing: `select`, `poll`, and `epoll`

I/O multiplexing lets one thread wait for readiness on many file descriptors instead of dedicating one thread to each connection. Readiness means an operation is likely to make progress without blocking; it does not guarantee that a complete message is available or that a subsequent operation cannot still block.

| Interface | Interest representation | Typical cost pattern | Portability |
|---|---|---|---|
| `select` | Fixed-size descriptor sets | Rebuild and scan sets on each wait | Widely available |
| `poll` | Array of descriptors | Scan the supplied array on each wait | Widely available |
| `epoll` (Linux) | Persistent kernel interest list | Efficient notification for large, mostly idle sets | Linux-specific |

Both `select` and `poll` can be perfectly adequate for small descriptor sets. `select` has descriptor-set limits and modifies its sets; `poll` avoids that particular limit but still commonly scans the entire array. `epoll` avoids submitting and scanning the full set each time, but does not make application work, socket processing, or high event rates free.

## Readiness, edge triggering, and correctness

With level-triggered readiness, a descriptor remains reported while it remains ready. With edge-triggered readiness, an event indicates a state transition; the application must drain reads or writes until `EAGAIN`/`EWOULDBLOCK`, or it can miss further progress notifications. Nonblocking descriptors are essential to this event-loop pattern.

A robust Linux event loop handles partial writes, interrupted system calls, peer closure, and error/hangup events. It must also remove closed descriptors safely: descriptor numbers are reused, so stale registrations or delayed callbacks can act on a different resource. Apply backpressure when an output buffer grows; otherwise a slow client can consume unbounded memory.

## Interview trade-offs and failure modes

Multiplexing is useful for many concurrent connections with modest per-connection work. It does not suit long CPU-heavy callbacks; one slow handler can stall every connection in a single-threaded loop. Offload bounded CPU work to a pool while preserving per-connection ordering where required.

Choose `select` for simple portable examples, `poll` when descriptor-set limits matter at moderate scale, and `epoll` for Linux-specific high-connection workloads after measuring. A thread-per-connection design can be simpler and may perform well at moderate scale; the relevant comparison is resource cost and latency under the actual workload, not an absolute ranking.

Linux APIs referenced here are platform-specific; production code also needs socket setup, signal handling, lifecycle management, and error paths. Those details are intentionally omitted rather than presented as a complete server.

