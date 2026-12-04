---
title: Prototype Pattern
order: 1020
difficulty: Intermediate
tags: [lld, cpp, design-patterns, creational, prototype, deep-copy]
subsection: "LLD - Creational Design Patterns"
---

# Creational Pattern: Prototype

**Prototype** creates new objects by **cloning an existing prototype instance** (`clone()`) rather than instantiating from scratch—useful when initialization is expensive, when working only through an abstract interface, or when starting from pre-configured templates.

In simple words:
Keep a ready-made template object and ask it to `clone()` itself whenever you need a fresh copy—making sure pointer/container fields are **deep-copied** so mutating the clone doesn't corrupt the original.

---

### 1. Real-Life Example: Document / Slide Templates

Imagine a team creating slide decks or reports from a pre-formatted `ReportTemplate` that holds a title, header style, and a list of default sections:
- Instead of reconstructing the template layout from scratch every time, you clone the registered prototype (`template->clone()`) and customize the new copy's title or sections.
- If the section list is deep-copied, editing the new copy leaves the original template untouched for the next user.

---

### 2. How Prototype Works in C++

Let's implement a `DocumentPrototype` interface with `clone()` and a `PrototypeRegistry` that always returns a fresh clone rather than exposing the stored template directly.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
using namespace std;

class DocumentPrototype {
public:
    virtual unique_ptr<DocumentPrototype> clone() const = 0;
    virtual void setTitle(const string& newTitle) = 0;
    virtual void print() const = 0;
    virtual ~DocumentPrototype() = default;
};

class ReportTemplate : public DocumentPrototype {
private:
    string title;
    string body;

public:
    ReportTemplate(string docTitle, string docBody)
        : title(move(docTitle)), body(move(docBody)) {}

    // Deep/value copy of ReportTemplate via copy constructor
    unique_ptr<DocumentPrototype> clone() const override {
        return make_unique<ReportTemplate>(*this);
    }

    void setTitle(const string& newTitle) override {
        title = newTitle;
    }

    void print() const override {
        cout << "[Report] Title: '" << title << "' | Body: " << body << "\n";
    }
};

class PrototypeRegistry {
private:
    unordered_map<string, unique_ptr<DocumentPrototype>> registry;

public:
    void registerPrototype(const string& key, unique_ptr<DocumentPrototype> proto) {
        registry[key] = move(proto);
    }

    unique_ptr<DocumentPrototype> createClone(const string& key) const {
        auto it = registry.find(key);
        if (it == registry.end()) {
            return nullptr;
        }
        return it->second->clone(); // Always clone; never hand out the stored prototype directly
    }
};

int main() {
    PrototypeRegistry reg;
    reg.registerPrototype(
        "weekly-status",
        make_unique<ReportTemplate>("Weekly Status Template", "Summary & Blockers")
    );

    auto doc1 = reg.createClone("weekly-status");
    auto doc2 = reg.createClone("weekly-status");

    doc1->setTitle("Week 48 Status");
    doc2->setTitle("Week 49 Status");

    doc1->print();
    doc2->print();
    reg.createClone("weekly-status")->print(); // Original template still intact

    return 0;
}
```

**Output:**
```text
[Report] Title: 'Week 48 Status' | Body: Summary & Blockers
[Report] Title: 'Week 49 Status' | Body: Summary & Blockers
[Report] Title: 'Weekly Status Template' | Body: Summary & Blockers
```

---

### 3. Understand the Important Parts

#### A. Shallow Copy vs. Deep Copy
- **Shallow Copy:** Copies primitive/value fields, while raw pointers or shared references point to the **same** underlying object—mutating one can unexpectedly alter the other.
- **Deep Copy:** Duplicates owned heap/nested state independently so the clone is isolated from the original.

#### B. Registry Returns a Clone, Never the Stored Prototype
`createClone()` calls `it->second->clone()` so callers can mutate their returned instance freely without mutating the shared template stored in the registry.

---

### 4. What Happens Internally?

```text
PrototypeRegistry ("weekly-status")
  └── Stored Template: "Weekly Status Template"
        ├── .clone() ──► independent copy `doc1` ──► renamed to "Week 48 Status"
        ├── .clone() ──► independent copy `doc2` ──► renamed to "Week 49 Status"
        └── Stored Template remains "Weekly Status Template"
```

---

### 5. Shallow Copy vs. Deep Copy

| Copy Type | Pointer / Nested Object Behavior | Risk |
| :--- | :--- | :--- |
| **Shallow Copy** | Shares underlying target address | Mutating through one alias can affect the other |
| **Deep Copy** | Allocates/clones independent target state | Higher copy cost; full isolation between original and clone |

---

### 6. Interview Answer

> *"The Prototype pattern creates new objects by cloning an existing instance through a `clone()` method rather than building from scratch—useful when initialization is expensive or callers only hold a base interface. When a class owns pointer or mutable nested state, `clone()` must perform a deep copy so changes to a clone don't corrupt the original."*

**The Key Idea:** Clone existing templates via `clone()`, and deep-copy owned state so clones stay independent.
