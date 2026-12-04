---
title: Processes vs. Threads
order: 23
subsection: "Operating Systems / Processes and Scheduling"
tags: [cs-core, operating-systems, processes, threads]
---

# Processes vs. Threads

A process is a protected execution environment: it has a virtual address space, credentials, file-descriptor table, signal state, and other kernel-managed resources. A thread is a schedulable execution stream within a process. Threads in one process share its address space and most resources, but each has its own registers, stack, thread-local storage, and scheduling state.

| Concern | Processes | Threads |
|---|---|---|
| Memory | Separate virtual address spaces by default | Shared heap and mappings |
| Communication | Pipes, sockets, shared memory, or other IPC | Shared data plus synchronization |
| Failure containment | A process crash is usually contained to that process | Memory corruption or an unhandled fatal signal can affect the whole process |
| Switching cost | May require changing address-space context | Often cheaper, but still has scheduling and cache costs |
| Best fit | Isolation, separate privileges, independent services | Shared-memory parallelism and low-latency coordination |

These are defaults, not absolutes: shared memory can connect processes, and process creation can use copy-on-write. A thread is not automatically “lightweight” under load; stacks, kernel scheduling, contention, and cache-line traffic all consume resources.

## Practical choice

Use separate processes when components need fault or privilege boundaries, independent restart, or separate runtime configurations. Use threads when work benefits from shared in-memory state and coordination is well-defined. A worker-process pool can isolate crashes while amortizing startup; a bounded thread pool can avoid unbounded thread creation in a server.

For CPU-bound work, adding workers helps only until cores or memory bandwidth saturate. For I/O-bound work, concurrency can hide wait time, but an unbounded thread-per-connection design can exhaust stacks and scheduler capacity. Measure queueing latency and throughput rather than assuming more workers are better.

## Failure modes and interview comparisons

Shared mutable state creates data races unless every access follows a synchronization rule. Locking too broadly serializes otherwise parallel work; locking too narrowly can leave invariants inconsistent. Process isolation reduces accidental memory corruption across components but does not remove shared-resource failures such as disk exhaustion or overload.

When diagnosing a hang, distinguish a blocked thread from a process-wide deadlock: inspect thread stacks, wait channels, CPU usage, and lock ownership. High CPU with poor throughput often indicates contention or cache misses; low CPU with stalled requests often indicates blocking I/O, lock waits, or queue starvation.

On Linux, `fork()` creates a child with a logically separate address space, commonly implemented with copy-on-write pages. `execve()` replaces the calling process image. POSIX threads share the process but have independent stacks and IDs. Actual resource-sharing details and APIs are platform-specific.

