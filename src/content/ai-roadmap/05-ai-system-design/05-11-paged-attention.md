---
title: "PagedAttention in AI System Design — From Basics to Practical Usage"
order: 511
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-11]
---

# PagedAttention in AI System Design — From Basics to Practical Usage

**PagedAttention** is a KV cache memory-management technique (popularized by vLLM) that stores a sequence's **key-value (KV) attention cache in fixed-size, non-contiguous memory blocks ("pages")**—mapped through a page table much like virtual memory in an operating system—rather than requiring one pre-allocated, contiguous block of GPU memory sized for a sequence's maximum possible length.

Because autoregressive generation grows token by token and real output lengths vary widely, contiguous pre-allocation wastes substantial GPU VRAM through internal fragmentation and external/allocation gaps—limiting how many concurrent requests a GPU can serve.

## 1. Real-world example: Serving variable-length chats on a fixed-VRAM GPU
Suppose a GPU has a `2,048`-token KV cache budget, and three concurrent requests arrive where each could potentially generate up to `1,024` tokens, but in reality generate `80`, `140`, and `210` tokens (`430` tokens total):
* **Contiguous pre-allocation:** Reserving large contiguous slots for worst-case lengths leaves large chunks of allocated KV memory unused while active, capping concurrency early.
* **PagedAttention (page-table block allocation):** Allocates small fixed-size KV blocks dynamically as tokens are generated and maps logical token positions to physical KV blocks via a page table—allowing blocks to be shared (e.g., for shared prefixes or parallel beam/sample candidates) and reducing wasted KV memory so more concurrent requests can run.

## 2. Why KV cache memory management is critical in LLM inference
* **KV cache grows with context & batch size:** For every active sequence and every generated token, keys and values across layers/heads occupy GPU memory—often competing directly with model weights for limited VRAM.
* **More usable KV memory = higher safe concurrency:** Reducing wasted KV memory lets the serving engine support larger batch sizes / more concurrent sessions without running out of GPU memory (`CUDA OOM`) or prematurely evicting/preempting requests.

## 3. Practical implications for AI system design
1. **Context length & concurrency are coupled:** Allowing huge max context windows (`32k–128k`) for many concurrent requests still requires real KV memory—pair max context limits and concurrency caps with load testing.
2. **Prefix & parallel generation sharing:** Block-based KV management makes sharing identical prompt prefixes across requests and sharing common prompt blocks across multiple sampled completions cleaner and more memory-efficient.
3. **Monitor KV cache utilization & preemptions/swaps:** Track KV cache usage and whether requests get delayed/preempted under heavy load so you can tune max concurrency, context caps, or GPU/quantization choices.

## 4. Practical example: Worst-case vs. actual token lengths
Suppose a service configures `max_seq_len = 4096` for chat replies that average `250` tokens:
* Allocating contiguous `4,096`-token KV regions upfront wastes most of the reserved space on typical short/medium turns.
* Page-based KV blocks allocate incrementally as tokens arrive, keeping memory footprint closer to actual active tokens.

## 5. PagedAttention in Inference Serving with vLLM, Continuous Batching & Prefix Caching
* **Pairs with `Inference Serving with vLLM` (`05-09`), `Continuous Batching` (`05-10`), and `Prefix Caching` (`05-04`):** PagedAttention manages KV blocks cleanly while continuous batching schedules active tokens across dynamic request lifetimes.

## 6. Practical: Simulate OS-style page-table KV block allocation in Python
```python
from dataclasses import dataclass, field

@dataclass
class PagedKvManager:
    block_size_tokens: int
    total_physical_blocks: int
    free_blocks: list[int] = field(init=False)
    # request_id -> list of physical block IDs
    tables: dict[str, list[int]] = field(default_factory=dict, init=False)
    token_counts: dict[str, int] = field(default_factory=dict, init=False)

    def __post_init__(self) -> None:
        self.free_blocks = list(range(self.total_physical_blocks))

    def append_tokens(self, req_id: str, num_tokens: int = 1) -> bool:
        current_tokens = self.token_counts.get(req_id, 0)
        new_total = current_tokens + num_tokens
        needed_blocks = (new_total + self.block_size_tokens - 1) // self.block_size_tokens
        current_blocks = len(self.tables.get(req_id, []))
        extra_needed = max(0, needed_blocks - current_blocks)

        if extra_needed > len(self.free_blocks):
            return False  # Out of KV blocks

        if req_id not in self.tables:
            self.tables[req_id] = []
        for _ in range(extra_needed):
            self.tables[req_id].append(self.free_blocks.pop())

        self.token_counts[req_id] = new_total
        return True

    def release_request(self, req_id: str) -> None:
        blocks = self.tables.pop(req_id, [])
        self.token_counts.pop(req_id, None)
        self.free_blocks.extend(blocks)

mgr = PagedKvManager(block_size_tokens=16, total_physical_blocks=8)
print("Append 20 tokens to req_a:", mgr.append_tokens("req_a", 20), "blocks:", mgr.tables["req_a"])
print("Append 10 tokens to req_b:", mgr.append_tokens("req_b", 10), "blocks:", mgr.tables["req_b"])
print("Free blocks remaining:", len(mgr.free_blocks))
mgr.release_request("req_a")
print("Free blocks after releasing req_a:", len(mgr.free_blocks))
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| PagedAttention moves KV cache onto a hard disk/SSD drive | It organizes KV cache in fixed-size blocks/pages in GPU memory using a page table (analogous to virtual memory paging), not slow disk storage |
| PagedAttention eliminates all GPU memory limits for unlimited context lengths | Even with paged KV blocks, total GPU VRAM still caps how many KV blocks and concurrent long sequences can fit |
| PagedAttention is a model training algorithm | It is an inference serving memory-management technique used during token generation/serving |
| Page/block size never affects memory efficiency or overhead | Block granularity trades off minor internal tail waste in the last block against block-table/management overhead—benchmark on real workloads |

## 8. SDE2 / AI engineering interview questions
* **Q1. What problem does PagedAttention solve in LLM serving?** Traditional contiguous KV cache allocation pre-reserves memory or requires contiguous blocks that cause memory waste/fragmentation as sequence lengths grow dynamically and vary across requests; PagedAttention partitions KV cache into fixed-size blocks mapped via a page table so non-contiguous blocks can hold a sequence's KV cache with much less wasted VRAM.
* **Q2. How does PagedAttention improve throughput and concurrency in practice?** By reducing wasted KV cache memory, more concurrent requests and active tokens can fit into available GPU memory—increasing batch capacity/throughput and lowering `CUDA OOM` or preemption rates under load.
* **Q3. How does PagedAttention support prefix sharing or parallel generation?** Because logical blocks map to physical blocks via a page table, identical prompt prefixes or shared initial tokens can point to the same physical KV blocks (with copy-on-write when diverging) instead of duplicating identical KV states.
* **Q4. What system-design implications follow from KV cache memory behavior?** Long context windows and high concurrency consume significant KV VRAM—so system designers still set sensible max context/output caps, concurrency limits, quantization choices, and load tests rather than assuming unbounded memory.

## 9. Test your understanding
1. What analogy inspires PagedAttention's block-and-table design? *(Virtual memory paging / page tables in an operating system, applied to KV cache blocks in GPU memory.)*
2. Why does contiguous KV allocation often waste GPU memory during generation? *(Because token lengths grow dynamically and vary across requests, causing fragmentation and unused reserved space.)*
3. Does PagedAttention give a GPU infinite KV memory? *(No—total physical GPU VRAM still bounds total blocks and concurrency.)*
4. Which serving metric benefits when wasted KV memory is reduced? *(Higher safe concurrency / batch capacity and fewer memory-related bottlenecks.)*

**Key mental model:** PagedAttention treats KV cache like paged virtual memory blocks—reducing memory waste so serving engines can handle higher concurrency within finite GPU VRAM.
