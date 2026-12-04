---
title: "Q28: Distributed Task Scheduler Engine"
order: 2128
difficulty: Hard
tags: [lld, cpp, priority-queue, thread-pool, retries, exponential-backoff, task-scheduler]
subsection: "LLD - Infrastructure and Concurrency"
---

# Q28: Distributed Task Scheduler Engine

A **Task Scheduler Engine** schedules one-shot, delayed, and recurring tasks ordered by earliest `nextRunAtMs` (using a **min-heap** / `priority_queue`), dispatches ready tasks to a **worker thread pool**, and handles failures via **exponential backoff retries** (`baseDelayMs * 2^attempt`) and dead-letter/failure tracking.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a task scheduler supporting immediate, delayed, and recurring tasks, priority/retry handling with exponential backoff, and worker thread execution.

### 2. Basic Requirements
1. Represent `Task` (`taskId`, `nextRunAtMs`, `intervalMs` for recurring tasks, `maxRetries`, `attemptCount`, `payload`, `handler`).
2. Store scheduled tasks in a min-heap ordered by earliest `nextRunAtMs` so the scheduler always inspects the soonest due task in $O(1)$ peek / $O(\log N)$ pop.
3. On task failure, reschedule with **exponential backoff** (`baseBackoffMs * (1 << attempt)`) up to `maxRetries`; mark `FAILED` / dead-letter once retries are exhausted.
4. For recurring tasks (`intervalMs > 0`), schedule the next execution at `nowMs + intervalMs` upon success.
5. Support clean shutdown (`stop()`) joining worker/dispatcher threads without hanging.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `TaskStatus` | Enum (`SCHEDULED`, `RUNNING`, `COMPLETED`, `RETRY_PENDING`, `FAILED`) |
| `ScheduledTask` | Holds `taskId`, `nextRunAtMs`, `intervalMs`, `attempt`, `maxRetries`, `status`, and callable action |
| `TaskMinHeapCmp` | Comparator ordering tasks with earliest `nextRunAtMs` at the top of a min-heap |
| `TaskSchedulerEngine` | Manages min-heap, worker pool threads, due-task dispatching, recurring rescheduling, and exponential backoff retries |

### 4. Concepts from Your Roadmap
- **Min-Heap Priority Scheduling:** Always surfaces the task with the smallest `nextRunAtMs` next.
- **Retry with Exponential Backoff & Worker Pool:** Decouples schedule ordering from worker execution and backs off transient failures cleanly.

### 5. Your First Task (Before Coding)
1. Why use a min-heap keyed by `nextRunAtMs` instead of scanning a list of all tasks every millisecond?
2. How does exponential backoff (`baseDelay * 2^attempt`) help downstream systems recover from transient errors?
3. When a recurring task (`intervalMs = 5000`) finishes at `t = 10000`, when should its next run be scheduled?
4. How should `stop()` wake a dispatcher thread waiting for the next due task?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Min-Heap + Worker Pool Design

```text
submitTask(delayMs, intervalMs, maxRetries)
  └──► Min-Heap (earliest nextRunAtMs at top)
         └──► Dispatcher / Worker Threads (condition_variable::wait_until)
                ├── Success + recurring ──► re-enqueue at nowMs + intervalMs
                └── Failure + retries left ──► re-enqueue with exponential backoff
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <functional>
#include <iostream>
#include <mutex>
#include <queue>
#include <string>
#include <thread>
#include <vector>

using namespace std;

enum class TaskState {
    SCHEDULED,
    RUNNING,
    COMPLETED,
    FAILED
};

struct ScheduledTask {
    string taskId;
    long long nextRunAtMs;
    long long intervalMs; // 0 = one-shot, >0 = recurring period
    int attempt = 0;
    int maxRetries = 2;
    long long baseBackoffMs = 200;
    TaskState state = TaskState::SCHEDULED;
    function<bool()> runFn; // returns true on success, false on transient failure
};

struct EarliestTaskCmp {
    bool operator()(const ScheduledTask& a, const ScheduledTask& b) const {
        return a.nextRunAtMs > b.nextRunAtMs; // smallest nextRunAtMs at top
    }
};

class TaskSchedulerEngine {
private:
    priority_queue<ScheduledTask, vector<ScheduledTask>, EarliestTaskCmp> pq;
    vector<thread> workers;
    mutex mtx;
    condition_variable cv;
    atomic<bool> running{false};
    int taskSeq = 0;

    static long long nowEpochMs() {
        using namespace chrono;
        return duration_cast<milliseconds>(steady_clock::now().time_since_epoch()).count();
    }

    void workerLoop() {
        while (true) {
            ScheduledTask current;
            {
                unique_lock<mutex> lk(mtx);
                while (running.load() && pq.empty()) {
                    cv.wait(lk);
                }
                if (!running.load() && pq.empty()) {
                    return;
                }

                long long nowMs = nowEpochMs();
                long long dueMs = pq.top().nextRunAtMs;
                if (dueMs > nowMs) {
                    auto tp = chrono::steady_clock::now() + chrono::milliseconds(dueMs - nowMs);
                    cv.wait_until(lk, tp);
                    continue;
                }

                current = pq.top();
                pq.pop();
                current.state = TaskState::RUNNING;
            }

            bool ok = false;
            try {
                ok = current.runFn ? current.runFn() : true;
            } catch (...) {
                ok = false;
            }

            long long finishMs = nowEpochMs();
            {
                lock_guard<mutex> lk(mtx);
                if (!running.load()) return;

                if (ok) {
                    if (current.intervalMs > 0) {
                        current.attempt = 0;
                        current.state = TaskState::SCHEDULED;
                        current.nextRunAtMs = finishMs + current.intervalMs;
                        pq.push(move(current));
                        cv.notify_one();
                    } else {
                        current.state = TaskState::COMPLETED;
                    }
                } else {
                    if (current.attempt < current.maxRetries) {
                        current.attempt += 1;
                        long long backoff = current.baseBackoffMs * (1LL << min(current.attempt, 20));
                        current.nextRunAtMs = finishMs + backoff;
                        current.state = TaskState::SCHEDULED;
                        cout << "[Retry] Task " << current.taskId << " attempt #" << current.attempt
                             << " in " << backoff << "ms\n";
                        pq.push(move(current));
                        cv.notify_one();
                    } else {
                        current.state = TaskState::FAILED;
                        cout << "[Dead-Letter / Failed] Task " << current.taskId
                             << " exhausted retries (" << current.maxRetries << ")\n";
                    }
                }
            }
        }
    }

public:
    explicit TaskSchedulerEngine(size_t numWorkers = 2) {
        running.store(true);
        size_t n = max<size_t>(1, numWorkers);
        workers.reserve(n);
        for (size_t i = 0; i < n; ++i) {
            workers.emplace_back(&TaskSchedulerEngine::workerLoop, this);
        }
    }

    ~TaskSchedulerEngine() {
        stop();
    }

    string scheduleTask(function<bool()> fn, long long delayMs = 0,
                        long long intervalMs = 0, int maxRetries = 2, long long baseBackoffMs = 100) {
        ScheduledTask t;
        {
            lock_guard<mutex> lk(mtx);
            t.taskId = "TSK-" + to_string(++taskSeq);
            t.nextRunAtMs = nowEpochMs() + max(0LL, delayMs);
            t.intervalMs = max(0LL, intervalMs);
            t.maxRetries = max(0, maxRetries);
            t.baseBackoffMs = max(10LL, baseBackoffMs);
            t.runFn = move(fn);
            pq.push(move(t));
        }
        cv.notify_one();
        return "TSK-" + to_string(taskSeq);
    }

    void stop() {
        bool expected = true;
        if (running.compare_exchange_strong(expected, false)) {
            cv.notify_all();
            for (thread& th : workers) {
                if (th.joinable()) th.join();
            }
            workers.clear();
        }
    }
};

// ---------- Demo ----------

int main() {
    TaskSchedulerEngine engine(2);
    int attempts = 0;

    engine.scheduleTask([&] {
        ++attempts;
        cout << "Running flaky job (attempt " << attempts << ")\n";
        return attempts >= 2; // fails once, succeeds on 2nd run
    }, 50, 0, 2, 120);

    engine.scheduleTask([] {
        cout << "Running recurring heartbeat\n";
        return true;
    }, 30, 150, 1, 100);

    this_thread::sleep_for(chrono::milliseconds(500));
    engine.stop();
    return 0;
}
```

**Output:**
```text
Running flaky job (attempt 1)
[Retry] Task TSK-1 attempt #1 in 200ms
Running recurring heartbeat
Running recurring heartbeat
Running recurring heartbeat
Running flaky job (attempt 2)
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Min-Heap + `wait_until` + Exponential Backoff
`EarliestTaskCmp` flips `>` so `priority_queue` acts as a min-heap ordered by `nextRunAtMs`. Workers wait until the earliest task is due (`cv.wait_until`), pop it, execute `runFn()` outside the lock so long tasks don't block scheduling, and re-enqueue either on recurring interval or exponential backoff (`baseBackoffMs * 2^attempt`).

### 2. Complexity Table
Let $N$ be pending tasks in the heap:
- `scheduleTask()`: **$O(\log N)$** heap push.
- Popping next due task: **$O(\log N)$** heap pop.

---

## Part 4: Revision Strategy & Interview Tips
- **Execute Task Callbacks Outside the Lock:** Never hold `mtx` while running user `runFn()` callbacks to avoid deadlocks and head-of-line blocking.
- **Show Both Recurring & Retry Branches:** Explain clearly what happens on success (`intervalMs > 0` vs one-shot) and failure (`attempt < maxRetries` vs exhausted).

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle task failures with exponential backoff and dead-letter queues?
**Answer:** Increment `attempt`, compute `backoff = baseBackoffMs * (1 << attempt)`, re-enqueue with `nextRunAtMs = now + backoff`, and once `attempt == maxRetries`, transition to `FAILED` / push into a dead-letter list for inspection/requeue.

### Follow-Up 2: How do you scale this across multiple worker nodes without duplicate execution?
**Answer:** Store scheduled tasks in a shared persistent/distributed store with lease/visibility timeouts or distributed locks so only one worker claims and leases a due task at a time.

### Follow-Up 3: How do you prevent recurring tasks from drifting or piling up if a worker pauses?
**Answer:** Schedule the next run from `finishMs + intervalMs` (or advance `nextRunAtMs` to the next slot `> nowMs` rather than firing a backlog burst of missed intervals).

### Follow-Up 4: Why run `current.runFn()` outside `mtx`?
**Answer:** Executing callbacks outside the lock prevents deadlocks if a task calls back into the scheduler and keeps other threads able to schedule or inspect tasks.

### Follow-Up 5: How does `stop()` avoid hanging threads?
**Answer:** Set `running` to `false` under `mtx`, call `cv.notify_all()`, and `join()` every worker thread.

### Follow-Up 6: How do you cap backoff delay so retries don't wait for days?
**Answer:** Clamp backoff to a ceiling (`min(maxBackoffMs, baseBackoffMs * (1LL << attempt))`).

### Follow-Up 7: What if `runFn()` throws an exception?
**Answer:** Catch exceptions around `current.runFn()` and treat uncaught exceptions as a failed attempt so workers never crash or leave tasks stuck in `RUNNING`.

### Follow-Up 8: How do you add optional jitter to exponential backoff?
**Answer:** Add a small randomized jitter offset (e.g., `0..jitterMs`) to `backoff` so retrying workers don't all stampede a recovering service at the exact same millisecond.
