---
title: "Q09: Extensible Logging Framework"
order: 2109
difficulty: Medium
tags: [lld, cpp, chain-of-responsibility, singleton, concurrency, logging]
subsection: "LLD - Messaging, Payments, and Observability"
---

# Q09: Extensible Logging Framework

An **Extensible Logging Framework** (Log4j style) combines **Singleton** (central logger access), **Chain of Responsibility** (level filtering / forwarding across loggers or handlers), **Observer** (runtime config reload notifications), and **non-blocking async appenders** so application threads aren't blocked by slow disk/network sinks.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an in-application logging framework (similar to Log4j) supporting configurable log levels (`INFO`, `WARN`, `ERROR`), multiple append/sink outputs, and asynchronous execution.

### 2. Basic Requirements
1. Support log severity levels (`TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`) with strict severity ordering.
2. Support multiple `LogAppender` sinks (`ConsoleAppender`, `FileAppender`, `AsyncAppender`).
3. Support formatting log records (`LogFormatter`) with timestamp, level, thread/logger name, and message.
4. Support chaining loggers/handlers (**Chain of Responsibility**) so messages can be filtered or propagated up a hierarchy.
5. Support non-blocking asynchronous logging via a bounded queue + worker thread (`AsyncAppender`) so hot paths don't stall on I/O.
6. Support runtime configuration updates (e.g., changing minimum log level dynamically).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `LogLevel` | Ordered enum (`DEBUG`, `INFO`, `WARN`, `ERROR`) |
| `LogRecord` | Immutable log event (`level`, `loggerName`, `message`, `timestampSec`) |
| `LogFormatter` | Formats a `LogRecord` into a string |
| `LogAppender` | Interface (`append(const LogRecord&)`) for sinks |
| `ConsoleAppender` & `AsyncAppender` | Synchronous console sink and bounded-queue background worker sink |
| `LoggerHandler` (Chain of Responsibility) | Filters by level, writes to appenders, and optionally forwards to `nextHandler` |
| `LoggerManager` (Singleton) | Meyers' Singleton providing named loggers and runtime log-level updates |

### 4. Concepts from Your Roadmap
- **Singleton Pattern:** Meyers' Singleton (`LoggerManager::getInstance()`) provides lazy, thread-safe access.
- **Chain of Responsibility:** Chains handlers/loggers to filter and propagate records cleanly.
- **Async Appender & Concurrency:** Bounded queue + `std::mutex` + `std::condition_variable` + worker thread decouples callers from slow I/O.

### 5. Your First Task (Before Coding)
1. Why is `AsyncAppender` helpful when `FileAppender` or `RemoteDbAppender` has high I/O latency?
2. What should happen when a bounded async queue reaches its max capacity—drop oldest, drop newest, or block?
3. How does a Chain of Responsibility logger hierarchy filter `DEBUG` vs. `ERROR` messages?
4. How do you ensure the background `AsyncAppender` worker drains remaining records cleanly on shutdown?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class & Async Pipeline Design

```text
Caller Thread ──► Logger::log(level, msg)
                    └── LoggerHandler (Chain of Responsibility)
                          ├── level < minLevel? ──► drop / pass to next
                          └── appender->append(record)
                                └── AsyncAppender: bounded queue + mutex + condition_variable
                                      └── Background Worker Thread ──► writes output safely
```

### 2. Complete C++17 Implementation

```cpp
#include <atomic>
#include <condition_variable>
#include <iostream>
#include <memory>
#include <mutex>
#include <queue>
#include <string>
#include <thread>
#include <unordered_map>
#include <vector>

using namespace std;

enum class LogLevel {
    DEBUG = 1,
    INFO = 2,
    WARN = 3,
    ERROR = 4
};

string levelToString(LogLevel lvl) {
    switch (lvl) {
        case LogLevel::DEBUG: return "DEBUG";
        case LogLevel::INFO:  return "INFO";
        case LogLevel::WARN:  return "WARN";
        case LogLevel::ERROR: return "ERROR";
    }
    return "UNKNOWN";
}

struct LogRecord {
    LogLevel level;
    string loggerName;
    string message;
    long long timestampSec;
};

class LogFormatter {
public:
    string format(const LogRecord& rec) const {
        return "[t=" + to_string(rec.timestampSec) + "] [" + levelToString(rec.level) +
               "] [" + rec.loggerName + "] " + rec.message;
    }
};

class LogAppender {
public:
    virtual void append(const LogRecord& rec) = 0;
    virtual void flush() {}
    virtual ~LogAppender() = default;
};

class ConsoleAppender : public LogAppender {
private:
    LogFormatter formatter;
    mutable mutex ioMutex;

public:
    void append(const LogRecord& rec) override {
        lock_guard<mutex> lk(ioMutex);
        cout << formatter.format(rec) << "\n";
    }
};

// Bounded async appender with background worker thread
class AsyncAppender : public LogAppender {
private:
    unique_ptr<LogAppender> sink;
    const size_t maxQueueSize;
    queue<LogRecord> q;
    mutex qMutex;
    condition_variable cv;
    atomic<bool> stopping{false};
    atomic<long long> droppedCount{0};
    thread worker;

    void workerLoop() {
        while (true) {
            unique_lock<mutex> lk(qMutex);
            cv.wait(lk, [this]() { return stopping.load() || !q.empty(); });

            while (!q.empty()) {
                LogRecord rec = move(q.front());
                q.pop();
                lk.unlock();
                sink->append(rec);
                lk.lock();
            }

            if (stopping.load() && q.empty()) {
                break;
            }
        }
        sink->flush();
    }

public:
    AsyncAppender(unique_ptr<LogAppender> targetSink, size_t maxCapacity = 1024)
        : sink(move(targetSink)), maxQueueSize(max(static_cast<size_t>(1), maxCapacity)),
          worker(&AsyncAppender::workerLoop, this) {}

    ~AsyncAppender() override {
        shutdown();
    }

    void append(const LogRecord& rec) override {
        {
            lock_guard<mutex> lk(qMutex);
            if (stopping.load()) return;
            if (q.size() >= maxQueueSize) {
                ++droppedCount; // Drop-newest non-blocking backpressure
                return;
            }
            q.push(rec);
        }
        cv.notify_one();
    }

    long long getDroppedCount() const { return droppedCount.load(); }

    void shutdown() {
        bool expected = false;
        if (stopping.compare_exchange_strong(expected, true)) {
            cv.notify_all();
            if (worker.joinable()) {
                worker.join();
            }
        }
    }
};

// ---------- Chain of Responsibility Logger Node ----------

class LoggerNode {
private:
    string name;
    LogLevel minLevel;
    vector<LogAppender*> appenders;
    LoggerNode* parent = nullptr;

public:
    LoggerNode(string loggerName, LogLevel level = LogLevel::INFO)
        : name(move(loggerName)), minLevel(level) {}

    void setMinLevel(LogLevel level) { minLevel = level; }
    LogLevel getMinLevel() const { return minLevel; }
    void setParent(LoggerNode* parentLogger) { parent = parentLogger; }

    void addAppender(LogAppender* app) {
        if (app) appenders.push_back(app);
    }

    void log(LogLevel level, const string& msg, long long ts = 1000) {
        if (static_cast<int>(level) >= static_cast<int>(minLevel)) {
            LogRecord rec{level, name, msg, ts};
            for (LogAppender* app : appenders) {
                if (app) app->append(rec);
            }
        }
        if (parent != nullptr) {
            parent->log(level, msg, ts);
        }
    }
};

// ---------- Singleton LoggerManager ----------

class LoggerManager {
private:
    unordered_map<string, unique_ptr<LoggerNode>> loggers;
    mutable mutex mgrMutex;

    LoggerManager() = default;

public:
    LoggerManager(const LoggerManager&) = delete;
    LoggerManager& operator=(const LoggerManager&) = delete;

    static LoggerManager& getInstance() {
        static LoggerManager instance;
        return instance;
    }

    LoggerNode& getOrCreateLogger(const string& name, LogLevel level = LogLevel::INFO) {
        lock_guard<mutex> lk(mgrMutex);
        auto it = loggers.find(name);
        if (it == loggers.end()) {
            auto node = make_unique<LoggerNode>(name, level);
            LoggerNode* raw = node.get();
            loggers[name] = move(node);
            return *raw;
        }
        return *it->second;
    }
};

// ---------- Demo ----------

int main() {
    auto asyncSink = make_unique<AsyncAppender>(make_unique<ConsoleAppender>(), 128);
    ConsoleAppender rootConsole;

    auto& rootLogger = LoggerManager::getInstance().getOrCreateLogger("root", LogLevel::ERROR);
    rootLogger.addAppender(&rootConsole);

    auto& fusionLogger = LoggerManager::getInstance().getOrCreateLogger("fusion.stage", LogLevel::INFO);
    fusionLogger.addAppender(asyncSink.get());
    fusionLogger.setParent(&rootLogger);

    fusionLogger.log(LogLevel::DEBUG, "Filtered out at fusion.stage (INFO)", 101);
    fusionLogger.log(LogLevel::INFO, "Checkpoint snapshot started", 102);
    fusionLogger.log(LogLevel::ERROR, "Stage timeout detected", 103); // Propagates to rootLogger too

    asyncSink->shutdown();
    return 0;
}
```

**Output:**
```text
[t=102] [INFO] [fusion.stage] Checkpoint snapshot started
[t=103] [ERROR] [fusion.stage] Stage timeout detected
[t=103] [ERROR] [root] Stage timeout detected
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Why `AsyncAppender` Uses `condition_variable` + `stopping` Flag
When no log records arrive, `workerLoop()` sleeps on `cv.wait(...)` instead of busy-spinning. When `shutdown()` runs, `stopping` is set to `true` and `cv.notify_all()` wakes the worker to drain queued records before joining.

### 2. Chain of Responsibility Across Logger Hierarchy
`fusionLogger` filters at `INFO` and forwards to `parent` (`rootLogger` at `ERROR`), so `INFO` logs go to the async appender while `ERROR` logs also reach the root error sink.

### 3. Complexity Table
- `LoggerNode::log()`: **$O(A + H)$** where $A$ is appenders on the node and $H$ is parent chain depth.
- `AsyncAppender::append()`: **$O(1)$** amortized enqueue.

---

## Part 4: Revision Strategy & Interview Tips
- **Explain Backpressure:** Always address what happens when the async log queue fills up (drop-newest/drop-oldest vs. bounded blocking) so log floods don't exhaust memory.
- **Highlight Meyers' Singleton:** Mention thread-safe static initialization in C++11+ and deleted copy operations.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you make log writing non-blocking for application threads?
**Answer:** Push records into a bounded queue inside `AsyncAppender::append()` and drain them on a dedicated background worker thread (`std::thread`) signaled via `std::condition_variable`.

### Follow-Up 2: How do you filter or forward messages conditionally based on log levels?
**Answer:** Each `LoggerNode` compares `level >= minLevel` for its own appenders and forwards along `parent` (Chain of Responsibility).

### Follow-Up 3: How do you support dynamic configuration reloading at runtime without restart?
**Answer:** Expose `setMinLevel(newLevel)` (or observe a `ConfigManager` subject) so level changes take effect immediately on subsequent `log()` calls.

### Follow-Up 4: How do you add a `FileAppender` alongside `ConsoleAppender`?
**Answer:** Implement `LogAppender` wrapping a `std::ofstream` with a mutex and `flush()` method.

### Follow-Up 5: Why use `compare_exchange_strong` in `AsyncAppender::shutdown()`?
**Answer:** It guarantees idempotent shutdown even if `shutdown()` is called explicitly and then again by the destructor.

### Follow-Up 6: How do you avoid interleaving lines when multiple threads write to `ConsoleAppender`?
**Answer:** Guard `cout << formatter.format(rec) << "\n"` with `ioMutex` (`std::lock_guard<std::mutex>`).

### Follow-Up 7: How do you measure whether logs were dropped under heavy load?
**Answer:** Increment an `std::atomic<long long> droppedCount` whenever `q.size() >= maxQueueSize` and expose `getDroppedCount()`.

### Follow-Up 8: How do you prevent infinite loops in a logger parent chain?
**Answer:** Enforce acyclic hierarchy setup (e.g., child loggers point upward to a parent and never form cycles).
