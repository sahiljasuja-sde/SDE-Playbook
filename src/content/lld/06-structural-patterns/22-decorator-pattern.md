---
title: Decorator Pattern
order: 1022
difficulty: Beginner
tags: [lld, cpp, design-patterns, structural, decorator, wrapper]
subsection: "LLD - Structural Design Patterns"
---

# Structural Pattern: Decorator

**Decorator** attaches additional responsibilities or behaviors to an object **dynamically at runtime** by wrapping it in decorator objects that implement the **same interface**, offering a flexible alternative to subclass explosion.

In simple words:
Wrap an object in layers—like adding compression, encryption, or retry/logging around a stream or service—without writing a separate subclass for every combination.

---

### 1. Real-Life Example: Data Stream Pipelines (Compression + Encryption)

Suppose you have a base `DataWriter` that writes raw bytes:
- Sometimes you want **plain** writes.
- Sometimes you want **compressed** writes.
- Sometimes you want **compressed + encrypted** writes (or **encrypted + compressed**).

With decorators wrapping a `DataWriter`, any combination can be assembled at runtime instead of creating `CompressedEncryptedWriter`, `EncryptedCompressedWriter`, and every other permutation class.

---

### 2. How Decorator Works in C++

Let's implement a `DataWriter` component and stack `LoggingWriter` and `CompressionWriter` decorators around a `PlainTextWriter`.

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

// Component Interface
class DataWriter {
public:
    virtual void write(const string& payload) = 0;
    virtual ~DataWriter() = default;
};

// Concrete Component
class PlainTextWriter : public DataWriter {
public:
    void write(const string& payload) override {
        cout << "[PlainTextWriter] Wrote: " << payload << "\n";
    }
};

// Base Decorator implementing the same interface and wrapping a DataWriter
class WriterDecorator : public DataWriter {
protected:
    unique_ptr<DataWriter> inner;

public:
    explicit WriterDecorator(unique_ptr<DataWriter> wrapped)
        : inner(move(wrapped)) {}
};

// Concrete Decorator 1: Compression
class CompressionWriter : public WriterDecorator {
public:
    using WriterDecorator::WriterDecorator;

    void write(const string& payload) override {
        string compressed = "[ZIP:" + payload + "]";
        inner->write(compressed);
    }
};

// Concrete Decorator 2: Audit Logging
class LoggingWriter : public WriterDecorator {
public:
    using WriterDecorator::WriterDecorator;

    void write(const string& payload) override {
        cout << "[AuditLog] Dispatching payload of length " << payload.size() << "\n";
        inner->write(payload);
    }
};

int main() {
    unique_ptr<DataWriter> writer = make_unique<PlainTextWriter>();
    writer = make_unique<CompressionWriter>(move(writer));
    writer = make_unique<LoggingWriter>(move(writer));

    writer->write("checkpoint_state_v1");
    return 0;
}
```

**Output:**
```text
[AuditLog] Dispatching payload of length 21
[PlainTextWriter] Wrote: [ZIP:checkpoint_state_v1]
```

---

### 3. Understand the Important Parts

#### A. Decorators Are Both "IS-A" and "HAS-A" Component
Each decorator inherits `DataWriter` (so callers treat the outer stack as a `DataWriter`) and holds a `DataWriter` (so it can delegate down the chain).

#### B. Ordering Matters When Stacking Decorators
Wrapping `CompressionWriter` inside `LoggingWriter` logs the pre-compression string length; reversing the order logs the compressed payload length.

---

### 4. What Happens Internally?

```text
writer->write("checkpoint_state_v1")
  └── LoggingWriter::write()         [logs outer call]
        └── CompressionWriter::write()   [wraps with [ZIP:...]]
              └── PlainTextWriter::write() [writes final payload]
```

---

### 5. Subclass Explosion vs. Decorator Stacking

| Approach | Adding N Independent Features | Runtime Composition |
| :--- | :--- | :--- |
| **Static Subclasses** | Can require up to $2^N$ combinations | Fixed at compile time |
| **Decorator Chain** | Add 1 decorator class per feature | Combine and reorder dynamically at runtime |

---

### 6. Interview Answer

> *"The Decorator pattern attaches extra behavior to an object dynamically by wrapping it in classes that implement the same interface and delegate to an inner component. It prevents subclass explosion when combining features like logging, compression, or caching—though deep wrapper chains can make debugging stack traces slightly noisier."*

**The Key Idea:** Decorators share the component's interface so behaviors can be layered dynamically without subclass explosion.
