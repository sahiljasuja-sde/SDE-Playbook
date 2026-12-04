---
title: Operating Systems
order: 20
subsection: CS Core
tags: [cs-core, operating-systems]
---

# Operating Systems

Operating systems schedule execution, isolate memory, coordinate resources, and provide interfaces for communication and I/O. These topics connect: a process model affects isolation, a working set affects capacity, synchronization affects progress, and I/O readiness affects server scalability.

## Guides and subtopics

- [Operating Systems and Low-Level Architecture](./operating-systems-architecture) — source guide with scheduling, address translation, deadlocks, Banker's Algorithm, IPC, and interview questions.
- [Processes and Scheduling](./01-processes-and-scheduling/_overview)
- [Virtual Memory and Paging](./02-virtual-memory-and-paging/_overview)
- [Deadlocks and Synchronization](./03-deadlocks-and-synchronization/_overview)
- [I/O Multiplexing](./04-io-multiplexing/_overview)

## Interview distinctions

Distinguish process isolation from thread sharing, virtual address space from resident memory, a TLB miss from a page fault, and readiness notification from completion of an entire read or write. For concurrency, distinguish a data race from deadlock, starvation, and livelock.
