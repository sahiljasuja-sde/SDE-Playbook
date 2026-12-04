---
title: "Operating Systems & Low-Level Architecture"
order: 21
subsection: "Operating Systems"
tags: [cs-core, operating-systems, memory-management]
---

# Operating Systems & Low-Level Architecture

* **GeeksforGeeks Topic Hub:** [Operating Systems – GeeksforGeeks](https://www.geeksforgeeks.org/operating-systems/)
* **Priority:** **P1 – Must Do** *(Core Systems & Backend Engineering Pillar)*
* **Target Companies:** Microsoft, NVIDIA, Google, Amazon, Qualcomm, VMware

---

## 1. Process vs. Thread & CPU Context Switching

* **GeeksforGeeks Reference:** [Difference between Process and Thread – GeeksforGeeks](https://www.geeksforgeeks.org/difference-between-process-and-thread/) | [Context Switch in Operating System – GeeksforGeeks](https://www.geeksforgeeks.org/context-switch-in-operating-system/)

### Definition
* **Process:** An isolated, heavy-weight program in execution possessing its own virtual address space (**Text/Code, Data, BSS, Heap, Stack**), Process Control Block (PCB), open file descriptor table, and security context.
* **Thread:** The smallest schedulable unit of CPU execution inside a process. Threads within the same process **share** the Code, Data, Heap, and open file descriptors, while each thread maintains its own **Stack, Register Set, Program Counter (PC), and Thread Control Block (TCB)**.

### Context Switch Walkthrough
When the OS scheduler preempts Process `P1` to run Process `P2`:
1. **Trap/Interrupt Entry:** Hardware timer or syscall transitions CPU from User Mode (`Ring 3`) to Kernel Mode (`Ring 0`).
2. **State Save:** Save `P1`'s CPU registers (PC, Stack Pointer `SP`, general-purpose registers) into `P1`'s PCB/kernel stack.
3. **Address Space Switch (Process switch only):** Load `P2`'s page table base address into the MMU register (e.g., `CR3` on x86-64). This **flushes non-tagged TLB entries** and causes cold CPU cache misses—making a **process context switch significantly more expensive** than switching threads within the same process.
4. **State Restore & Return:** Restore `P2`'s registers from `P2`'s PCB and return to User Mode (`iret` / `sysret`).

---

## 2. CPU Scheduling Algorithms

* **GeeksforGeeks Reference:** [CPU Scheduling in Operating Systems – GeeksforGeeks](https://www.geeksforgeeks.org/cpu-scheduling-in-operating-systems/)

### Comparison & Mechanics
| Algorithm | Preemptive? | Key Characteristic | Major Trade-off / Risk |
| :--- | :--- | :--- | :--- |
| **FCFS** (First-Come, First-Served) | No | Executes processes in arrival order | **Convoy Effect:** Short I/O-bound processes get stuck behind one long CPU-bound process |
| **SJF / SRTF** (Shortest Job / Remaining Time First) | SJF: No / SRTF: Yes | Provably minimizes average waiting time | **Starvation** of long jobs; requires predicting future CPU burst length |
| **Round Robin (RR)** | Yes | Fixed **time quantum** $q$ per process in circular queue | Large $q \to$ degenerates to FCFS; tiny $q \to$ excessive context-switch overhead |
| **MLFQ** (Multilevel Feedback Queue) | Yes | Multiple priority queues; demotes CPU-heavy jobs, boosts aging/I/O-bound jobs | Complex tuning parameters, but balances responsiveness and throughput in modern OSs |

---

## 3. Virtual Memory, Multi-Level Paging & TLB

* **GeeksforGeeks Reference:** [Virtual Memory in Operating System – GeeksforGeeks](https://www.geeksforgeeks.org/virtual-memory-in-operating-system/) | [Multilevel Paging in Operating System – GeeksforGeeks](https://www.geeksforgeeks.org/multilevel-paging-in-operating-system/)

### Definition
**Virtual Memory** abstracts physical RAM into a contiguous virtual address space per process, enabling process isolation, memory overcommitment via disk swap, and shared libraries.
* **Paging:** Divides virtual memory into fixed-size **Pages** (typically $4\text{ KB}$) and physical RAM into **Frames** of identical size.
* **TLB (Translation Lookaside Buffer):** A small, ultra-fast hardware associative cache inside the MMU caching recent `Virtual Page Number (VPN) -> Physical Frame Number (PFN)` mappings.
* **Page Fault:** Hardware interrupt raised when a process accesses a valid virtual page whose **Present/Valid bit is `0`** in the page table. The OS suspends the thread, allocates a physical frame (evicting an existing frame using **LRU** or **Clock/Second-Chance** if RAM is full), loads the page from disk/swap, updates the page table, and restarts the faulting instruction.

### Detailed Example & Address Translation Walkthrough
Suppose a **32-bit virtual address** system uses **$4\text{ KB}$ pages** and a **2-level page table** where each page table entry (PTE) is **$4\text{ bytes}$**:
1. **Offset bits:** Page size $= 4\text{ KB} = 2^{12}\text{ bytes} \implies \mathbf{12\text{ bits}}$ for page offset.
2. **Remaining VPN bits:** $32 - 12 = \mathbf{20\text{ bits}}$ split into two levels:
   * Number of PTEs fitting in one $4\text{ KB}$ page $= 4096 / 4 = 1024 = 2^{10} \implies \mathbf{10\text{ bits}}$ for Level-2 Page Table index (`PT2`), and $\mathbf{10\text{ bits}}$ for Level-1 Page Directory index (`PD1`).
3. **Translating Virtual Address `0x0040301A`:**
   * Binary split: `[PD1: 10 bits = 0x001]` | `[PT2: 10 bits = 0x003]` | `[Offset: 12 bits = 0x01A]`.
   * MMU checks **TLB** for VPN `0x00403`. On a **TLB Miss**, MMU reads `PD1[1]` (found via `CR3`) to locate the physical frame of the Level-2 table, then reads `PT2[3]` to obtain `PFN = 0x0008F`.
   * Physical Address $= (\text{0x0008F} \ll 12) \mid \text{0x01A} = \mathbf{\text{0x0008F01A}}$.

---

## 4. Deadlocks & Banker's Algorithm

* **GeeksforGeeks Reference:** [Deadlock in Operating System – GeeksforGeeks](https://www.geeksforgeeks.org/introduction-of-deadlock-in-operating-system/) | [Banker's Algorithm – GeeksforGeeks](https://www.geeksforgeeks.org/bankers-algorithm-in-operating-system-2/)

### Four Necessary Coffman Conditions
A deadlock can occur **if and only if** all four conditions hold simultaneously:
1. **Mutual Exclusion:** At least one resource is held in a non-shareable mode.
2. **Hold and Wait:** A process holding at least one resource is waiting to acquire additional resources held by others.
3. **No Preemption:** Resources cannot be forcibly taken from a process; they are released voluntarily.
4. **Circular Wait:** A closed chain of processes $\{P_0, P_1, \dots, P_n\}$ exists where $P_i$ waits for a resource held by $P_{(i+1)\bmod n}$.

### Handling Strategies
* **Prevention:** Break one Coffman condition—most practically **Circular Wait** by enforcing a **strict global resource acquisition order** (`lock(min(A, B))` then `lock(max(A, B))`).
* **Avoidance (Banker's Algorithm):** Before granting a resource request, simulate allocation and verify a **Safe Sequence** exists where every process $P_i$ can satisfy $\text{Need}[i] = \text{Max}[i] - \text{Allocation}[i] \le \text{Work}$, complete, and return $\text{Allocation}[i]$ to `Work`.
* **Detection & Recovery:** Periodically run cycle detection on the **Resource Allocation Graph** (or Wait-For Graph) and terminate/rollback victim processes.

---

## 5. Inter-Process Communication (IPC)

* **GeeksforGeeks Reference:** [Inter Process Communication (IPC) – GeeksforGeeks](https://www.geeksforgeeks.org/inter-process-communication-ipc/)

| IPC Mechanism | Direction & Scope | Speed | Key Characteristics |
| :--- | :--- | :--- | :--- |
| **Anonymous Pipe** | Unidirectional; related processes (parent-child) | Fast (kernel ring buffer) | Created via `pipe()`; byte stream without message boundaries |
| **Named Pipe (FIFO)** | Unidirectional; unrelated local processes | Fast | Exists as a special filesystem node (`mkfifo`) |
| **Shared Memory** | Bidirectional; any local processes | **Fastest (zero-copy)** | Maps same physical frames into multiple virtual address spaces (`shm_open` + `mmap`); requires explicit mutex/semaphore sync |
| **Message Queue** | Bidirectional; structured messages | Moderate | Kernel-managed linked list of typed packets; avoids explicit sync |
| **UNIX Domain Socket** | Full-duplex; local processes | Fast (bypasses TCP/IP stack) | Uses filesystem paths; supports passing open file descriptors (`SCM_RIGHTS`) |
| **Signals** | Asynchronous notifications | Lightweight | Interrupts process execution (`SIGKILL`, `SIGTERM`, `SIGSEGV`) |

---

## 6. High-Yield Interview Questions & Follow-Ups

1. **Why do we use Multi-Level Page Tables instead of a single flat Page Table?**
   * **Answer:** A 64-bit address space with $4\text{ KB}$ pages would require millions/billions of contiguous PTEs per process even if the process uses only a few megabytes. Multi-level page tables allocate second/third/fourth-level tables **on demand** only for active virtual address ranges, saving massive amounts of RAM.
2. **What is Thrashing, and how does the OS detect and prevent it?**
   * **Answer:** **Thrashing** happens when processes lack enough physical frames to hold their active **Working Set**, causing continuous page faults where the CPU spends more time swapping pages to/from disk than executing instructions (CPU utilization plummets). Prevention uses the **Working Set Model** or **Page Fault Frequency (PFF)** control—suspending/swapping out processes if global page-fault rate exceeds an upper threshold.
3. **How does `fork()` work efficiently without copying the parent's entire gigabytes of RAM?**
   * **Answer:** Modern OSs use **Copy-On-Write (COW)**. `fork()` duplicates only the parent's page tables and marks all shared physical frames **read-only** in both processes. Only when either parent or child attempts to **write** to a page does a protection fault trigger, allocating a private physical frame copy of that single $4\text{ KB}$ page.
