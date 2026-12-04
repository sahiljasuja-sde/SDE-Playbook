---
title: I/O Multiplexing
order: 28
subsection: Operating Systems
tags: [cs-core, operating-systems, io]
---

# I/O Multiplexing

Compare `select`, `poll`, and `epoll` by interface, descriptor-set size, and workload. Edge-triggered handlers must drain nonblocking descriptors until `EAGAIN` and handle partial reads and writes.

## Guide

- [I/O Multiplexing: select, poll, and epoll](./io-multiplexing-select-poll-epoll)
