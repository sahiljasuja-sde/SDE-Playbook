---
title: Virtual Memory and Paging
order: 25
subsection: "Operating Systems / Virtual Memory"
tags: [cs-core, operating-systems, virtual-memory]
---

# Virtual Memory and Paging

Virtual memory gives each process an address space that appears private and contiguous. The memory-management unit translates virtual addresses through page tables to physical frames; the translation lookaside buffer (TLB) caches recent translations. Page permissions support protection, while mapping the same physical page into multiple address spaces enables shared libraries and shared memory.

Memory is managed in pages. A page fault means the requested translation or permission is not currently usable; it is not necessarily an error. The kernel may map a zero-filled page, load file-backed data, resolve copy-on-write, or reject an invalid access with a signal. A major fault may require storage I/O and be much slower than a minor fault handled without disk access.

## Paging and working sets

Demand paging loads data when it is first touched. This avoids eagerly reading unused parts of a program, but a working set larger than available memory causes repeated eviction and reload—thrashing. Sequential access, locality, and bounded working sets help; random access over a huge dataset can cause severe tail latency even when average CPU utilization looks low.

Copy-on-write lets `fork()` initially share pages between parent and child. A write triggers a fault and a private copy of the affected page. It makes process creation cheaper, but a child that modifies a large fraction of memory still incurs copying and memory pressure.

## Interview comparisons and failure modes

Virtual address space size is not the same as resident memory: reserved or mapped address ranges need not all be resident. RSS counts resident pages but can double-count shared pages across processes; proportional set size apportions shared pages. A memory leak is retained memory that is no longer useful, while a page-cache-heavy process may be reclaimable.

A TLB miss requires a page-table walk; it is not automatically a disk access. Huge pages can reduce TLB pressure for large contiguous workloads but may increase fragmentation and waste for sparse access. Overcommit can allow allocations to succeed before physical memory is available; later pressure may trigger reclaim or the Linux OOM killer.

Diagnose memory trouble by correlating RSS and virtual size with page-fault rates, swap activity, reclaim, and allocation failures. Avoid touching a huge mapping eagerly without understanding startup and peak-memory costs. Memory-mapped files still need error handling for truncation and I/O failures.

Linux observation tools include `/proc/<pid>/maps` for mappings, `/proc/<pid>/smaps` for detailed accounting, and `vmstat` for system-level paging and swap signals. Their output is platform-specific and snapshots should be interpreted alongside workload behavior.

