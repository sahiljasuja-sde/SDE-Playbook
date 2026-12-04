---
title: Interface Segregation Principle
order: 1012
difficulty: Beginner
tags: [lld, cpp, solid, isp, interfaces, cohesion]
subsection: "LLD - SOLID Principles"
---

# SOLID Principle: Interface Segregation Principle (ISP)

**"Clients should not be forced to depend upon interfaces that they do not use."**

In simple words:
Prefer **small, focused, role-specific interfaces** over one giant "fat" interface so implementing classes only implement methods that make sense for them.

---

### 1. Real-Life Example: Basic Office Printer vs. Multi-Function Copier

Imagine a single control panel interface labeled `OfficeMachine` with four buttons: **Print**, **Scan**, **Fax**, and **Staple**.
- A multi-function enterprise copier uses all four.
- A lightweight single-function desk printer only prints—forcing it to wire up dummy "not supported" handlers for Fax and Staple clutters the design and invites runtime errors. Splitting into focused roles (`Printer`, `Scanner`, `FaxMachine`) keeps each device clean.

---

### 2. How ISP Works in C++

Instead of forcing every media/document worker to implement unused operations, segregate capabilities into narrow interfaces.

```cpp
#include <iostream>
#include <string>
using namespace std;

class IPrintable {
public:
    virtual void print(const string& doc) = 0;
    virtual ~IPrintable() = default;
};

class IScannable {
public:
    virtual void scan(const string& doc) = 0;
    virtual ~IScannable() = default;
};

// Simple printer only implements IPrintable
class BasicPrinter : public IPrintable {
public:
    void print(const string& doc) override {
        cout << "[BasicPrinter] Printing: " << doc << "\n";
    }
};

// All-in-one scanner-printer implements both focused interfaces
class DuplexOfficeDevice : public IPrintable, public IScannable {
public:
    void print(const string& doc) override {
        cout << "[OfficeDevice] Printing: " << doc << "\n";
    }

    void scan(const string& doc) override {
        cout << "[OfficeDevice] Scanning to PDF: " << doc << "\n";
    }
};

void runPrintJob(IPrintable& printer, const string& fileName) {
    printer.print(fileName);
}

int main() {
    BasicPrinter deskPrinter;
    DuplexOfficeDevice officeUnit;

    runPrintJob(deskPrinter, "spec.pdf");
    runPrintJob(officeUnit, "report.pdf");
    officeUnit.scan("signed_form.pdf");

    return 0;
}
```

**Output:**
```text
[BasicPrinter] Printing: spec.pdf
[OfficeDevice] Printing: report.pdf
[OfficeDevice] Scanning to PDF: signed_form.pdf
```

---

### 3. Understand the Important Parts

#### A. Fat Interfaces Force Empty or Throwing Stubs
When an interface has 10 methods and a class only needs 2, the class either writes no-op stubs or throws exceptions—a classic ISP smell that also risks violating LSP.

#### B. Segregate by Client / Role Need, Not Arbitrarily
Group methods that naturally travel together for a specific client role (`IPrintable`, `IScannable`), rather than splitting every single method into its own file without a clear consumer role.

---

### 4. What Happens Internally?

```text
Fat Interface (Avoid):
  IMachine { print(), scan(), fax() } ──► BasicPrinter forced to stub scan() & fax()

Segregated Interfaces (Prefer):
  IPrintable { print() } ◄── BasicPrinter
  IPrintable { print() } + IScannable { scan() } ◄── DuplexOfficeDevice
```

---

### 5. Fat Interface vs. Segregated Interfaces

| Aspect | Fat Interface | Segregated Interfaces |
| :--- | :--- | :--- |
| **Implementer Burden** | Must implement irrelevant methods (stubs/throws) | Implements only relevant capabilities |
| **Recompilation / Change Impact** | Changes to unused methods ripple to all implementers | Changes stay isolated to relevant consumers |
| **Clarity of Contract** | Ambiguous what a client actually requires | Function signatures (`IPrintable&`) state exact needs |

---

### 6. Interview Answer

> *"The Interface Segregation Principle states that clients shouldn't be forced to depend on methods they don't use. Instead of building one large interface that forces subclasses to write dummy or throwing implementations, I split contracts into smaller, role-focused interfaces and have callers depend only on the capability they need."*

**The Key Idea:** Keep interfaces narrow and role-specific so no class is forced to implement behavior it doesn't support.
