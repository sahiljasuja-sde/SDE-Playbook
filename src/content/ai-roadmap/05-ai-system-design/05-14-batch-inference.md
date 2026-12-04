---
title: "Batch Inference in AI System Design — From Basics to Practical Usage"
order: 514
subsection: "Area 05: AI System Design"
tags: [ai-roadmap, system-design, area-05, concept-14]
---

# Batch Inference in AI System Design — From Basics to Practical Usage

**Batch inference** processes a **large collection of independent inputs** (such as offline document summarization, embedding generation, nightly classification/tagging, or large evaluation runs) **asynchronously in grouped batches** when real-time interactive response latency is not required—maximizing throughput and often lowering unit cost per item/token.

Instead of handling thousands of offline items one by one over synchronous user-facing requests, batch inference groups work so hardware or batch APIs can process items efficiently in the background.

## 1. Real-world example: Nightly document summarization & indexing
Suppose `25,000` updated product specs or support tickets arrive over the day and need structured summaries or embeddings before tomorrow morning:
* **Synchronous request-by-request:** Ties up web workers or hits per-minute burst limits if fired all at once.
* **Batch inference:** Queues the `25,000` items into a batch pipeline/job that runs asynchronously with retries, checkpointing, and rate-limit pacing—completing offline within a scheduled window at high throughput and lower cost per item/token (where batch pricing or high hardware utilization applies).

## 2. Why batch inference is a distinct system-design pattern
* **Decoupled from user wait time:** Callers don't block waiting on a single HTTP request; jobs are submitted, tracked, and completed asynchronously.
* **Resilience & resumability:** Large batch jobs *will* hit occasional transient failures or rate limits partway through—so **chunking into smaller sub-batches, per-item status tracking, retries, and checkpointing** are essential so a failure at item `8,400` of `10,000` doesn't waste the first `8,399` items!

## 3. Practical rules for reliable batch inference pipelines
1. **Track item-level state & idempotency:** Record `status` (`pending`, `completed`, `failed`) per item/document ID so retries only re-run failed/unprocessed items without duplicating work.
2. **Bound batch size & concurrency:** Oversized batches can hit memory/context/timeout limits or slow down retry granularity—tune batch sizes and worker concurrency based on benchmarks.
3. **Isolate from real-time traffic:** Run heavy batch jobs on dedicated workers/queues or scheduled off-peak windows so they don't contend with interactive user latency SLAs.

## 4. Practical example: Partial failure in a 500-item batch
Suppose a batch of `500` items succeeds on items `1–312` and fails on item `313` due to a temporary timeout:
* Saving per-item progress/checkpoints lets the next run resume from item `313` rather than re-processing items `1–312`.

## 5. Batch Inference in Throughput vs. Latency, Async Job Pipelines & GPU vs. API Cost
* **Pairs with `Throughput vs. Latency` (`05-08`), `Async Job Pipelines` (`05-15`), and `GPU vs. API Cost` (`05-13`):** Batch inference trades immediate real-time latency for higher throughput, better hardware/quota utilization, and lower cost.

## 6. Practical: Resumable batch inference runner with item checkpoints in Python
```python
from dataclasses import dataclass

@dataclass
class BatchItem:
    item_id: str
    text: str
    status: str = "pending"  # pending | done | failed
    output: str = ""

def run_resumable_batch(
    items: list[BatchItem],
    worker_fn,
    batch_size: int = 2,
    max_item_retries: int = 2,
) -> dict:
    for i in range(0, len(items), batch_size):
        chunk = [it for it in items[i : i + batch_size] if it.status != "done"]
        for item in chunk:
            attempts = 0
            while True:
                try:
                    attempts += 1
                    item.output = worker_fn(item.text)
                    item.status = "done"
                    break
                except Exception:
                    if attempts > max_item_retries:
                        item.status = "failed"
                        break

    done_count = sum(1 for x in items if x.status == "done")
    failed_count = sum(1 for x in items if x.status == "failed")
    return {"total": len(items), "done": done_count, "failed": failed_count}

flaky_once = {"used": False}
def summarize_doc(text: str) -> str:
    if "fail_once" in text and not flaky_once["used"]:
        flaky_once["used"] = True
        raise RuntimeError("Transient timeout")
    return f"Summary({text[:20]})"

batch_items = [
    BatchItem("doc_1", "Release notes v2.1 details"),
    BatchItem("doc_2", "fail_once: retry on transient error"),
    BatchItem("doc_3", "Database index maintenance guide"),
]
summary = run_resumable_batch(batch_items, summarize_doc, batch_size=2)
print("Batch summary:", summary)
print("Statuses:", [(x.item_id, x.status, x.output) for x in batch_items])
```

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| Batch inference is only for offline ML model training | In AI system design, batch inference also refers to running inference (embeddings, summaries, extraction, evals) over many items asynchronously in batches |
| If item #900 of 1,000 fails in a batch job, you should restart from item #1 | Track per-item status/checkpoints and idempotency so retries only process remaining/failed items |
| Larger batch sizes always make batch jobs faster and safer | Huge batches can increase memory pressure, timeout risk, or rework on failure—tune batch size and test |
| Batch inference should share unthrottled synchronous web workers | Keep heavy batch work isolated/queued so it doesn't degrade real-time interactive latency |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is batch inference in AI system design, and when is it preferred over synchronous online inference?** Batch inference processes large sets of independent inputs asynchronously in grouped batches when real-time response latency isn't required (e.g., offline ingestion/embeddings, bulk summarization, nightly jobs, or large eval suites)—improving throughput and often unit cost per token/item.
* **Q2. How do you make a large batch inference pipeline resilient to partial failures?** Break work into manageable chunks/items, persist per-item completion/failure state (checkpointing), use idempotent writes/keys, retry transient failures with backoff, and isolate failed items into a dead-letter/review queue rather than aborting or restarting everything blindly.
* **Q3. How do batch inference and real-time online serving interact in production?** They should be isolated (via separate queues/workers, rate pacing, or capacity isolation) so large background batch jobs don't saturate quotas or degrade `p95` latency for live user requests.
* **Q4. What trade-offs guide choosing batch size and concurrency in a batch pipeline?** Higher concurrency/batch size raises throughput up to compute, memory, or rate-limit ceilings, while overly large batches can raise per-batch failure/retry cost or memory pressure—so tune based on benchmarks and error handling.

## 9. Test your understanding
1. When is batch inference a great fit? *(When processing many independent items asynchronously—like embeddings, bulk summaries, or evals—without needing immediate real-time interactive latency.)*
2. Why persist per-item progress/checkpoints in a large batch job? *(So transient failures partway through don't force re-processing already-completed items.)*
3. Why avoid running unthrottled heavy batch jobs on the same synchronous path as live chat? *(To prevent starving real-time user latency SLAs or hitting rate limits.)*
4. Should batch workers be idempotent? *(Yes—so retries never duplicate records or side effects.)*

**Key mental model:** Batch inference maximizes throughput and cost-efficiency for non-urgent bulk work—design it with item-level checkpoints, idempotency, bounded retries, and isolation from live traffic.
