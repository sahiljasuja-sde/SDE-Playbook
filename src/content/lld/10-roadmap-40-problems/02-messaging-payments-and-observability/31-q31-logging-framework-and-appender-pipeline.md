---
title: "Q31: Logging Framework & Appender Pipeline"
order: 2131
difficulty: Medium
tags: [lld, cpp, chain-of-responsibility, strategy-pattern, concurrency, logging]
subsection: "LLD - Messaging, Payments, and Observability"
---

# Q31: Logging Framework & Appender Pipeline

A **Logging Framework & Appender Pipeline** models structured log records, ordered severity levels (`TRACE` through `FATAL`), pluggable formatters (**Strategy Pattern**), severity/filter gating, and composable output sinks (**Console**, **File** with rotation, **Async Buffered Appender** via bounded queue + worker thread).

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an extensible logging framework supporting severity levels, multiple appenders (console, file, async), formatters, and thread-safe writes.

### 2. Basic Requirements
1. Support log levels: `TRACE < DEBUG < INFO < WARN < ERROR < FATAL` with a minimum threshold filter.
2. Represent `LogEvent` (`level`, `timestampMs`, `loggerName`, `message`, `threadId`).
3. Support pluggable `LogFormatter` strategies (e.g., `PlainTextFormatter`, `JsonFormatter`).
4. Support multiple `LogAppender`s (e.g., `ConsoleAppender`, `FileAppender` with max-size rotation, `AsyncAppender` with background worker thread and bounded queue).
5. Ensure thread safety so concurrent threads emitting logs never interleave partial lines or corrupt files/queues.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `LogLevel` | Ordered severity enum (`TRACE` to `FATAL`) with string conversion |
| `LogEvent` | Immutable record holding severity, timestamp, logger tag, thread ID, and message |
| `LogFormatter` | Strategy interface formatting a `LogEvent` into a `string` |
| `PlainTextFormatter` & `JsonFormatter` | Concrete formatters |
| `LogAppender` | Interface writing formatted/raw log records (`append(const LogEvent&)`) |
| `ConsoleAppender`, `FileAppender`, `AsyncAppender` | Concrete appenders supporting stdout, size-based file rotation, and background queue flush |
| `Logger` | Holds `name`, minimum `LogLevel`, formatter, and attached appenders |

### 4. Concepts from Your Roadmap
- **Strategy Pattern (`LogFormatter`):** Swaps text vs. JSON formatting cleanly without changing `Logger` or appenders.
- **Pipeline / Sink Fan-Out (`LogAppender`):** Routes eligible events to one or more sinks (`ConsoleAppender`, `FileAppender`, `AsyncAppender`).
- **Thread Safety & Async Queues:** Protects shared I/O and buffers with mutexes/condition variables so hot application threads stay fast.

### 5. Your First Task (Before Coding)
1. Why should a `Logger` check `event.level >= minLevel` *before* formatting or dispatching to appenders?
2. Why separate `LogFormatter` from `LogAppender` instead of subclassing `JsonConsoleAppender` and `PlainFileAppender`?
3. When `FileAppender` reaches `maxFileBytes`, how should log rotation work so logs aren't lost?
4. How does `AsyncAppender` prevent unbounded memory growth if logs arrive faster than disk I/O can flush?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Logger Pipeline Architecture

```text
Caller ──(logger.info / error)──► Level Gate (event.level >= minLevel)
                                   └──► Formatter (PlainText / Json)
                                         └──► Appenders
                                               ├── ConsoleAppender (mutex)
                                               ├── FileAppender    (mutex + size rotation)
                                               └── AsyncAppender   (bounded queue + worker thread)
```

### 2. Complete C++17 Implementation

```cpp
#include <atomic>
#include <chrono>
#include <condition_variable>
#include <fstream>
#include <iostream>
#include <memory>
#include <mutex>
#include <queue>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

using namespace std;

enum class LogLevel : int {
    TRACE = 0,
    DEBUG = 1,
    INFO  = 2,
    WARN  = 3,
    ERROR = 4,
    FATAL = 5
};

string logLevelName(LogLevel lvl) {
    switch (lvl) {
        case LogLevel::TRACE: return "TRACE";
        case LogLevel::DEBUG: return "DEBUG";
        case LogLevel::INFO:  return "INFO";
        case LogLevel::WARN:  return "WARN";
        case LogLevel::ERROR: return "ERROR";
        case LogLevel::FATAL: return "FATAL";
    }
    return "UNKNOWN";
}

struct LogEvent {
    LogLevel level;
    long long timestampMs;
    string loggerName;
    string message;
    string threadIdStr;
};

// ---------- Formatter Strategy ----------

class LogFormatter {
public:
    virtual string format(const LogEvent& ev) const = 0;
    virtual ~LogFormatter() = default;
};

class PlainTextFormatter : public LogFormatter {
public:
    string format(const LogEvent& ev) const override {
        ostringstream oss;
        oss << "[" << ev.timestampMs << "] [" << logLevelName(ev.level) << "] "
            << "[" << ev.loggerName << "] [tid=" << ev.threadIdStr << "] "
            << ev.message;
        return oss.str();
    }
};

class JsonFormatter : public LogFormatter {
public:
    string format(const LogEvent& ev) const override {
        ostringstream oss;
        oss << "{\"ts\":" << ev.timestampMs
            << ",\"level\":\"" << logLevelName(ev.level)
            << "\",\"logger\":\"" << ev.loggerName
            << "\",\"tid\":\"" << ev.threadIdStr
            << "\",\"msg\":\"" << ev.message << "\"}";
        return oss.str();
    }
};

// ---------- Appender Pipeline ----------

class LogAppender {
public:
    virtual void append(const LogEvent& ev) = 0;
    virtual void flush() {}
    virtual ~LogAppender() = default;
};

class ConsoleAppender : public LogAppender {
private:
    shared_ptr<LogFormatter> formatter;
    mutex ioMutex;

public:
    explicit ConsoleAppender(shared_ptr<LogFormatter> fmt) : formatter(move(fmt)) {}

    void append(const LogEvent& ev) override {
        string line = formatter ? formatter->format(ev) : ev.message;
        lock_guard<mutex> lk(ioMutex);
        cout << line << "\n";
    }

    void flush() override {
        lock_guard<mutex> lk(ioMutex);
        cout.flush();
    }
};

class FileAppender : public LogAppender {
private:
    string basePath;
    size_t maxBytes;
    shared_ptr<LogFormatter> formatter;
    size_t currentBytes = 0;
    int rotationIndex = 0;
    ofstream out;
    mutex fileMutex;

    void openCurrentFile() {
        out.close();
        string path = (rotationIndex == 0)
            ? basePath
            : (basePath + "." + to_string(rotationIndex));
        out.open(path, ios::app);
        currentBytes = 0;
    }

public:
    FileAppender(string filePath, size_t maxFileBytes, shared_ptr<LogFormatter> fmt)
        : basePath(move(filePath)), maxBytes(maxFileBytes > 0 ? maxFileBytes : 1048576),
          formatter(move(fmt)) {
        lock_guard<mutex> lk(fileMutex);
        openCurrentFile();
    }

    ~FileAppender() override {
        lock_guard<mutex> lk(fileMutex);
        if (out.is_open()) out.close();
    }

    void append(const LogEvent& ev) override {
        string line = (formatter ? formatter->format(ev) : ev.message) + "\n";
        lock_guard<mutex> lk(fileMutex);
        if (!out.is_open()) return;
        if (currentBytes + line.size() > maxBytes) {
            ++rotationIndex;
            openCurrentFile();
        }
        out << line;
        currentBytes += line.size();
    }

    void flush() override {
        lock_guard<mutex> lk(fileMutex);
        if (out.is_open()) out.flush();
    }
};

class AsyncAppender : public LogAppender {
private:
    shared_ptr<LogAppender> targetAppender;
    size_t maxQueueSize;
    queue<LogEvent> q;
    mutex qMutex;
    condition_variable cv;
    atomic<bool> running{false};
    atomic<size_t> droppedCount{0};
    thread worker;

    void drainLoop() {
        while (true) {
            queue<LogEvent> batch;
            {
                unique_lock<mutex> lk(qMutex);
                cv.wait(lk, [&] { return !running.load() || !q.empty(); });
                if (!running.load() && q.empty()) break;
                while (!q.empty()) {
                    batch.push(move(q.front()));
                    q.pop();
                }
            }
            while (!batch.empty()) {
                if (targetAppender) targetAppender->append(batch.front());
                batch.pop();
            }
            if (targetAppender) targetAppender->flush();
        }
    }

public:
    AsyncAppender(shared_ptr<LogAppender> target, size_t maxQueue = 1024)
        : targetAppender(move(target)), maxQueueSize(maxQueue > 0 ? maxQueue : 1) {
        running.store(true);
        worker = thread(&AsyncAppender::drainLoop, this);
    }

    ~AsyncAppender() override {
        stop();
    }

    void append(const LogEvent& ev) override {
        {
            lock_guard<mutex> lk(qMutex);
            if (!running.load()) return;
            if (q.size() >= maxQueueSize) {
                // Drop oldest or newest under backpressure; drop oldest to keep recent logs
                q.pop();
                ++droppedCount;
            }
            q.push(ev);
        }
        cv.notify_one();
    }

    void stop() {
        bool expected = true;
        if (running.compare_exchange_strong(expected, false)) {
            cv.notify_all();
            if (worker.joinable()) worker.join();
        }
    }

    size_t getDroppedCount() const { return droppedCount.load(); }
};

// ---------- Logger ----------

class Logger {
private:
    string name;
    LogLevel minLevel;
    vector<shared_ptr<LogAppender>> appenders;
    mutable mutex cfgMutex;

    static long long nowMs() {
        using namespace chrono;
        return duration_cast<milliseconds>(steady_clock::now().time_since_epoch()).count();
    }

    static string currentThreadStr() {
        ostringstream oss;
        oss << this_thread::get_id();
        return oss.str();
    }

public:
    Logger(string loggerName, LogLevel level = LogLevel::INFO)
        : name(move(loggerName)), minLevel(level) {}

    void setLevel(LogLevel lvl) {
        lock_guard<mutex> lk(cfgMutex);
        minLevel = lvl;
    }

    void addAppender(shared_ptr<LogAppender> app) {
        if (!app) return;
        lock_guard<mutex> lk(cfgMutex);
        appenders.push_back(move(app));
    }

    void log(LogLevel lvl, const string& msg) {
        vector<shared_ptr<LogAppender>> targets;
        {
            lock_guard<mutex> lk(cfgMutex);
            if (static_cast<int>(lvl) < static_cast<int>(minLevel)) {
                return;
            }
            targets = appenders;
        }

        LogEvent ev{lvl, nowMs(), name, msg, currentThreadStr()};
        for (const auto& app : targets) {
            app->append(ev);
        }
    }

    void info(const string& msg) { log(LogLevel::INFO, msg); }
    void warn(const string& msg) { log(LogLevel::WARN, msg); }
    void error(const string& msg) { log(LogLevel::ERROR, msg); }
};

// ---------- Demo ----------

int main() {
    auto plainFmt = make_shared<PlainTextFormatter>();
    auto jsonFmt = make_shared<JsonFormatter>();

    auto consoleApp = make_shared<ConsoleAppender>(plainFmt);
    auto asyncJsonApp = make_shared<AsyncAppender>(make_shared<ConsoleAppender>(jsonFmt), 256);

    Logger appLogger("FusionSim", LogLevel::INFO);
    appLogger.addAppender(consoleApp);
    appLogger.addAppender(asyncJsonApp);

    appLogger.log(LogLevel::DEBUG, "Filtered out debug message");
    appLogger.info("Checkpoint stage initialized");
    appLogger.error("Stage timeout detected");

    asyncJsonApp->stop();
    cout << "Dropped async records: " << asyncJsonApp->getDroppedCount() << "\n";
    return 0;
}
```

**Output:**
```text
[12345] [INFO] [FusionSim] [tid=1] Checkpoint stage initialized
{"ts":12345,"level":"INFO","logger":"FusionSim","tid":"1","msg":"Checkpoint stage initialized"}
[12345] [ERROR] [FusionSim] [tid=1] Stage timeout detected
{"ts":12345,"level":"ERROR","logger":"FusionSim","tid":"1","msg":"Stage timeout detected"}
Dropped async records: 0
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Early Level Gate, Formatter Strategy & Bounded Async Queue
`Logger::log()` checks `lvl >= minLevel` under `cfgMutex` first so suppressed levels skip event construction and sink dispatch entirely. `AsyncAppender` drains queued `LogEvent`s on a background worker thread and bounds queue size (`maxQueueSize`) so disk stalls cannot cause unbounded memory bloat.

### 2. Complexity Table
Let $A$ be attached appenders:
- Filtered-out log (`lvl < minLevel`): **$O(1)$** time.
- `log()` dispatch across $A$ appenders: **$O(A)$** (plus formatting/I/O cost of each sink).

---

## Part 4: Revision Strategy & Interview Tips
- **Highlight Bounded Backpressure in `AsyncAppender`:** Explain what happens when the async queue fills up (drop oldest/newest or block) rather than growing without bound.
- **Mention File Rotation:** Show how `FileAppender` tracks `currentBytes` and rolls to a new file path once `maxBytes` is exceeded.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you make file log rotation thread-safe and prevent disk full issues?
**Answer:** Guard file writes and rotation with `fileMutex`, roll to a rotated path (`basePath.N`) when `currentBytes + line.size() > maxBytes`, and enforce a max rotated file count (pruning oldest rotated files).

### Follow-Up 2: How do you implement an async logger with bounded queue & backpressure?
**Answer:** Use `AsyncAppender` with a bounded `std::queue<LogEvent>`, a `std::mutex`, a `std::condition_variable`, and a worker thread, capping queue length to `maxQueueSize` and counting dropped events when full.

### Follow-Up 3: How do you support log level filtering per logger or per appender dynamically?
**Answer:** Keep `minLevel` on `Logger` and optionally add a per-appender `minLevel` check inside `LogAppender::append()` so file logs can record `DEBUG` while console only prints `ERROR`.

### Follow-Up 4: Why copy `appenders` (`vector<shared_ptr<LogAppender>> targets`) before calling `app->append(ev)`?
**Answer:** It avoids holding `cfgMutex` across potentially slow I/O (`cout` / file / async wakeups) and prevents lock-order deadlocks.

### Follow-Up 5: How does `AsyncAppender` flush remaining logs on shutdown?
**Answer:** `stop()` sets `running = false`, calls `cv.notify_all()`, and `drainLoop()` finishes draining `q` before exiting the worker thread.

### Follow-Up 6: How do you format structured JSON logs safely?
**Answer:** Implement `JsonFormatter : public LogFormatter` emitting JSON fields (`ts`, `level`, `logger`, `tid`, `msg`) and escaping quotes/backslashes in messages.

### Follow-Up 7: Why use `std::atomic<size_t>` for `droppedCount`?
**Answer:** Allows lock-free telemetry reads of dropped log counts from monitoring threads.

### Follow-Up 8: How do you support custom per-module loggers?
**Answer:** Create named `Logger` instances (e.g., `"Parser"`, `"Checkpoint"`, `"Network"`) each configured with its own level and appenders.
