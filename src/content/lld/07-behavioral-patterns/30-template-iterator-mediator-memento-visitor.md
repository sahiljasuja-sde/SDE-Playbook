---
title: Template Method, Iterator, Mediator, Memento, and Visitor
order: 1030
difficulty: Intermediate
tags: [lld, cpp, design-patterns, behavioral, template-method, iterator, mediator, memento, visitor]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Patterns: Template Method, Iterator, Mediator, Memento, and Visitor

Five additional behavioral patterns solve recurring coordination, traversal, snapshot, and operation-extension problems in LLD:
- **Template Method:** Define the fixed skeleton of an algorithm in a base class method while letting subclasses override specific hook/step methods.
- **Iterator:** Traverse elements of a collection sequentially without exposing its internal representation (like a tree, graph, or custom container).
- **Mediator:** Centralize many-to-many communication between colleague objects through a mediator hub so colleagues don't hold direct references to every peer.
- **Memento:** Capture and restore an object's internal state snapshot without violating encapsulation.
- **Visitor:** Add a new operation across an existing object structure without modifying those element classes, using double dispatch.

In simple words:
- **Template Method:** Fixed recipe steps in the parent; customizable sub-steps in subclasses.
- **Iterator:** Uniform stepping (`hasNext()` / `next()`) across a collection.
- **Mediator:** Hub-and-spoke coordination instead of tangled peer-to-peer wiring.
- **Memento:** Save/restore point-in-time state cleanly.
- **Visitor:** Plug in new operations over a stable element hierarchy without editing element classes.

---

### 1. Real-Life Examples Across All Five Patterns

- **Template Method:** A data exporter that always runs `openFile() -> writeHeader() -> writeBody() -> closeFile()`, where `writeBody()` differs for `CsvExporter` vs. `JsonExporter`.
- **Iterator:** Walking through a custom playlist or paginated feed one item at a time without exposing the internal vector/map/page layout.
- **Mediator:** An air-traffic control tower or chat room where participants send messages through a central room coordinator rather than wiring $N \times (N-1)$ direct links.
- **Memento:** Saving a draft/checkpoint snapshot of configuration state so you can roll back if a later change fails.
- **Visitor:** Running `CostCalculatorVisitor` or `ExportVisitor` across `CpuNode`, `MemoryNode`, and `DiskNode` without adding `exportToXml()` / `calculateCost()` methods to every node class.

---

### 2. How They Work in C++

Let's show concise C++ implementations illustrating **Template Method** and **Memento** (with key structural sketches for Iterator, Mediator, and Visitor).

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

// 1. TEMPLATE METHOD: Fixed export skeleton with customizable body step
class ReportExporter {
public:
    void exportReport(const string& title) {
        openStream(title);
        writeBody(title); // Hook/step customized by subclass
        closeStream();
    }

    virtual ~ReportExporter() = default;

protected:
    virtual void openStream(const string& title) {
        cout << "[Export] Opening stream for '" << title << "'\n";
    }
    virtual void writeBody(const string& title) = 0;
    virtual void closeStream() {
        cout << "[Export] Closing stream.\n";
    }
};

class JsonReportExporter : public ReportExporter {
protected:
    void writeBody(const string& title) override {
        cout << "  {\"report\": \"" << title << "\"}\n";
    }
};

// 2. MEMENTO: State snapshot & restore without exposing internals
class ConfigMemento {
private:
    int workerThreads;
    friend class EngineConfig;

    explicit ConfigMemento(int threads) : workerThreads(threads) {}
};

class EngineConfig {
private:
    int workerThreads;

public:
    explicit EngineConfig(int threads) : workerThreads(threads) {}

    void setWorkerThreads(int threads) { workerThreads = threads; }
    int getWorkerThreads() const { return workerThreads; }

    ConfigMemento saveSnapshot() const {
        return ConfigMemento(workerThreads);
    }

    void restore(const ConfigMemento& snapshot) {
        workerThreads = snapshot.workerThreads;
    }
};

int main() {
    // Template Method
    JsonReportExporter exporter;
    exporter.exportReport("LatencySummary");

    cout << "\n";

    // Memento
    EngineConfig cfg(4);
    ConfigMemento saved = cfg.saveSnapshot(); // Checkpoint before risky change
    cfg.setWorkerThreads(32);
    cout << "Modified threads: " << cfg.getWorkerThreads() << "\n";
    cfg.restore(saved);
    cout << "Restored threads: " << cfg.getWorkerThreads() << "\n";

    return 0;
}
```

**Output:**
```text
[Export] Opening stream for 'LatencySummary'
  {"report": "LatencySummary"}
[Export] Closing stream.

Modified threads: 32
Restored threads: 4
```

---

### 3. Understand the Important Parts

#### A. Template Method vs. Strategy
- **Template Method** uses **inheritance**: the base class defines the fixed algorithm skeleton and subclasses override specific steps.
- **Strategy** uses **composition**: you swap an entire interchangeable algorithm object at runtime.

#### B. Mediator & Visitor Trade-Offs
- **Mediator** reduces peer-to-peer spaghetti references, though a complex mediator itself can grow heavy if given too much logic.
- **Visitor** makes adding *new operations* easy without touching element classes, but makes adding *new element types* require updating every existing visitor.

---

### 4. What Happens Internally?

```text
Template Method:  Base::run() ──► step1() ──► virtual step2() [Subclass] ──► step3()
Memento:          Originator ──► saveSnapshot() -> Memento ──► restore(Memento)
Mediator:         ColleagueA ──┐                         ┌──► ColleagueB
                               ▼                         ▲
                            Mediator (centralizes routing)
```

---

### 5. Quick Reference Comparison

| Pattern | Core Problem Solved | Primary Mechanism |
| :--- | :--- | :--- |
| **Template Method** | Shared multi-step sequence with varying sub-steps | Non-virtual template method calling virtual steps |
| **Iterator** | Sequential traversal without exposing collection internals | `hasNext()` / `next()` cursor abstraction |
| **Mediator** | Tangled $N$-to-$N$ colleague references | Central coordinator mediating interactions |
| **Memento** | Rollback / snapshot restore without breaking encapsulation | Opaque memento snapshot + originator restore |
| **Visitor** | Adding new operations across stable element types | Double dispatch (`element.accept(visitor)`) |

---

### 6. Interview Answer

> *"Template Method fixes a multi-step algorithm skeleton in a base class while letting subclasses customize individual steps; Iterator abstracts sequential traversal; Mediator centralizes multi-object interactions to avoid peer-to-peer tangles; Memento saves and restores encapsulated state snapshots; and Visitor adds new operations over a stable element hierarchy without modifying element classes."*

**The Key Idea:** Match each behavioral pattern to the exact friction point—fixed skeleton vs. swappable algorithm, traversal, hub coordination, state snapshots, or new operations over existing types.
