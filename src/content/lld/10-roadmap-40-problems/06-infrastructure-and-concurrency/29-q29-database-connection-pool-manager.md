---
title: "Q29: Database Connection Pool Manager"
order: 2129
difficulty: Hard
tags: [lld, cpp, object-pool, concurrency, condition-variable, health-check, connection-pool]
subsection: "LLD - Infrastructure and Concurrency"
---

# Q29: Database Connection Pool Manager

A **Database Connection Pool Manager** bounds active DB connections (`minPoolSize` to `maxPoolSize`), hands out healthy connections via `acquire()` / `release()` (or RAII lease guards) using `std::mutex` + `std::condition_variable`, validates/recycles stale or broken connections on borrow/return, and prevents leaks and deadlocks.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a database connection pool managing connection creation, validation, borrow/return lifecycle, timeouts, and thread-safe concurrency.

### 2. Basic Requirements
1. Configure `minSize`, `maxSize`, borrow timeout, and connection validation/health checks.
2. `acquire()` returns an active `DbConnection` if one is idle in the pool, creates a new one if `totalCreated < maxSize`, or blocks until one is returned/created or timeout expires.
3. `release(conn)` returns a healthy connection to the idle queue and notifies one waiting borrower, or destroys/replaces a broken connection.
4. Support an RAII `ConnectionLease` guard so connections are automatically returned when a scope exits.
5. Support `shutdown()` closing all idle connections and unblocking waiters cleanly.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `DbConnection` | Represents a connection (`connId`, `healthy`, `createdAtMs`, `useCount`, `isValid()`, `reset()`) |
| `ConnectionFactory` | Interface creating new `DbConnection` instances on demand |
| `ConnectionLease` | RAII wrapper returning a borrowed connection automatically on scope exit |
| `DatabaseConnectionPool` | Manages `idleQueue`, `totalConnections`, `minSize`, `maxSize`, `closed`, `poolMutex`, and `poolCv` |

### 4. Concepts from Your Roadmap
- **Object Pool & RAII Lifecycle:** Reuses expensive DB connections and guarantees return on scope exit via RAII destructor.
- **Bounded Concurrency & Health Validation:** Enforces `maxSize` cap under a mutex + condition variable and validates connections before handing them out.

### 5. Your First Task (Before Coding)
1. Why limit total connections to `maxSize` instead of opening a new DB connection for every incoming request?
2. What happens if a caller borrows a connection, encounters a broken socket, and returns it without marking it unhealthy?
3. How does an RAII `ConnectionLease` prevent connection leaks when an exception is thrown mid-query?
4. When `release()` puts a connection back into `idleQueue`, why call `poolCv.notify_one()`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Pool Lifecycle & RAII Lease Design

```text
Caller ──(acquire / RAII ConnectionLease)──► Pool (mutex + poolCv)
                                              ├── idleQueue has healthy conn? ──► pop & return
                                              ├── total < maxSize?            ──► create new conn
                                              └── at maxSize & none idle?     ──► wait_for (timeout)
```

### 2. Complete C++17 Implementation

```cpp
#include <chrono>
#include <condition_variable>
#include <iostream>
#include <memory>
#include <mutex>
#include <queue>
#include <stdexcept>
#include <string>

using namespace std;

class DbConnection {
private:
    string id;
    bool healthy = true;
    int queriesExecuted = 0;

public:
    explicit DbConnection(string connId) : id(move(connId)) {}

    const string& getId() const { return id; }
    bool isHealthy() const { return healthy; }
    void markBroken() { healthy = false; }

    bool pingAndReset() {
        if (!healthy) return false;
        ++queriesExecuted;
        return true;
    }
};

class DatabaseConnectionPool {
private:
    size_t minSize;
    size_t maxSize;
    queue<unique_ptr<DbConnection>> idleQueue;
    size_t totalCount = 0;
    int nextConnNum = 0;
    bool closed = false;

    mutable mutex mtx;
    condition_variable cv;

    unique_ptr<DbConnection> createNewConnectionLocked() {
        string cid = "DB-CONN-" + to_string(++nextConnNum);
        ++totalCount;
        return make_unique<DbConnection>(cid);
    }

public:
    DatabaseConnectionPool(size_t minConn, size_t maxConn)
        : minSize(minConn), maxSize(maxConn) {
        if (maxSize == 0 || minSize > maxSize) {
            throw invalid_argument("Invalid pool bounds: require 1 <= minSize <= maxSize.");
        }
        lock_guard<mutex> lk(mtx);
        for (size_t i = 0; i < minSize; ++i) {
            idleQueue.push(createNewConnectionLocked());
        }
    }

    ~DatabaseConnectionPool() {
        shutdown();
    }

    template <typename Rep, typename Period>
    unique_ptr<DbConnection> tryAcquireFor(const chrono::duration<Rep, Period>& timeout) {
        unique_lock<mutex> lk(mtx);
        auto deadline = chrono::steady_clock::now() + timeout;

        while (!closed) {
            while (!idleQueue.empty()) {
                auto conn = move(idleQueue.front());
                idleQueue.pop();
                if (conn && conn->pingAndReset()) {
                    return conn;
                }
                // Broken connection discarded; decrement totalCount
                if (totalCount > 0) --totalCount;
            }

            if (totalCount < maxSize) {
                return createNewConnectionLocked();
            }

            if (cv.wait_until(lk, deadline) == cv_status::timeout) {
                return nullptr;
            }
        }
        return nullptr;
    }

    void release(unique_ptr<DbConnection> conn) {
        if (!conn) return;
        {
            lock_guard<mutex> lk(mtx);
            if (closed || !conn->isHealthy()) {
                if (totalCount > 0) --totalCount;
                cv.notify_one();
                return;
            }
            idleQueue.push(move(conn));
        }
        cv.notify_one();
    }

    void shutdown() {
        {
            lock_guard<mutex> lk(mtx);
            closed = true;
            while (!idleQueue.empty()) {
                idleQueue.pop();
            }
            totalCount = 0;
        }
        cv.notify_all();
    }

    size_t availableIdle() const {
        lock_guard<mutex> lk(mtx);
        return idleQueue.size();
    }

    size_t activeOrTotalConnections() const {
        lock_guard<mutex> lk(mtx);
        return totalCount;
    }
};

// RAII wrapper for automatic return on scope exit
class ConnectionLease {
private:
    DatabaseConnectionPool& pool;
    unique_ptr<DbConnection> conn;

public:
    template <typename Rep, typename Period>
    ConnectionLease(DatabaseConnectionPool& p, const chrono::duration<Rep, Period>& timeout)
        : pool(p), conn(p.tryAcquireFor(timeout)) {}

    ~ConnectionLease() {
        if (conn) {
            pool.release(move(conn));
        }
    }

    ConnectionLease(const ConnectionLease&) = delete;
    ConnectionLease& operator=(const ConnectionLease&) = delete;

    explicit operator bool() const { return conn != nullptr; }
    DbConnection* get() { return conn.get(); }
    DbConnection* operator->() { return conn.get(); }
};

// ---------- Demo ----------

int main() {
    DatabaseConnectionPool pool(1, 2);

    {
        ConnectionLease lease1(pool, chrono::milliseconds(200));
        ConnectionLease lease2(pool, chrono::milliseconds(200));
        ConnectionLease lease3(pool, chrono::milliseconds(80)); // times out at maxSize=2

        cout << "lease1 valid: " << (lease1 ? "yes" : "no") << " (" << lease1->getId() << ")\n";
        cout << "lease2 valid: " << (lease2 ? "yes" : "no") << " (" << lease2->getId() << ")\n";
        cout << "lease3 timed out as expected: " << (!lease3 ? "yes" : "no") << "\n";
    } // lease1 and lease2 automatically released here

    cout << "Idle connections after leases returned: " << pool.availableIdle() << "\n";
    pool.shutdown();
    return 0;
}
```

**Output:**
```text
lease1 valid: yes (DB-CONN-1)
lease2 valid: yes (DB-CONN-2)
lease3 timed out as expected: yes
Idle connections after leases returned: 2
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Validation on Borrow & Clean Accounting on Release
`tryAcquireFor()` validates each idle connection (`pingAndReset()`) before handing it out, decrementing `totalCount` if an idle connection is dead so the pool can replace it up to `maxSize`. `ConnectionLease` guarantees return even when a block exits early or throws.

### 2. Complexity Table
- `tryAcquireFor()` / `release()`: **$O(1)$** amortized time; space is **$O(M)$** where $M$ is `maxSize`.

---

## Part 4: Revision Strategy & Interview Tips
- **Show RAII + Timeout:** Emphasize RAII cleanup (`ConnectionLease`) and bounded wait (`tryAcquireFor` with `wait_until`) so threads never deadlock or leak connections.
- **Track `totalCount` Accurately:** Keep `totalCount` synchronized whenever connections are created, broken, or shut down.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle a connection that drops mid-query and is returned to the pool?
**Answer:** Mark it broken (`conn->markBroken()`) or discard it in `release()` when `!conn->isHealthy()`, decrementing `totalCount` so a fresh healthy connection can be opened within `maxSize`.

### Follow-Up 2: How do you prevent connection leaks if a thread crashes or throws an exception?
**Answer:** Wrap borrowed connections in an RAII guard (`ConnectionLease`) whose destructor calls `pool.release(move(conn))` on stack unwinding.

### Follow-Up 3: How do you configure pool size dynamically during traffic spikes?
**Answer:** Expose `setMaxSize(newMax)` under `mtx` and notify `cv` if capacity increases, while letting excess idle connections drain naturally if `maxSize` shrinks.

### Follow-Up 4: Why re-check `idleQueue.empty()` inside a `while` loop on wakeup?
**Answer:** Multiple threads may wake up when one connection is released, so only the thread that grabs it sees a non-empty queue (`while (!idleQueue.empty())`).

### Follow-Up 5: What does `tryAcquireFor()` return if no connection becomes available before `timeout`?
**Answer:** It returns `nullptr` (and `ConnectionLease` evaluates to `false`), letting the caller fail fast or fall back gracefully.

### Follow-Up 6: How do you enforce `1 <= minSize <= maxSize`?
**Answer:** Validate in the constructor and throw `std::invalid_argument` if `maxSize == 0` or `minSize > maxSize`.

### Follow-Up 7: How does `shutdown()` unblock waiting threads?
**Answer:** It sets `closed = true` under `mtx` and calls `cv.notify_all()`.

### Follow-Up 8: How do you warm up `minSize` connections on startup?
**Answer:** Pre-populate `idleQueue` with `minSize` connections during construction so the first requests get immediate connections without creation latency.
