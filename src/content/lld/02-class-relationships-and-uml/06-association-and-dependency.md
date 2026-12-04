---
title: Association and Dependency
order: 1006
difficulty: Beginner
tags: [lld, cpp, class-relationships, association, dependency]
subsection: "LLD - Class Relationships and UML"
---

# Class Relationships: Association and Dependency

**Association** represents a persistent relationship where an object knows about or holds a reference/pointer to another object across its lifetime, whereas **Dependency** represents a transient, temporary "uses-a" relationship—typically a method parameter or local object—without storing it as a permanent field.

In simple words:
- **Association:** *"I keep a connection with you over time."*
- **Dependency:** *"I borrow you for a moment to get one task done."*

---

### 1. Real-Life Example: Ride-Hailing Driver vs. Document Printer

- **Association (`Driver` and `AssignedVehicle`):** A ride-hailing driver is assigned to a fleet vehicle during a shift (`assignedVehicle` pointer/reference stored on the `Driver` session). The driver and vehicle remain independent entities that can be reassigned later.
- **Dependency (`InvoiceExporter` and `PdfRenderer`):** An exporter service receives a `PdfRenderer&` inside `exportInvoice(const Invoice& inv, PdfRenderer& renderer)` to render a single PDF on demand, without retaining `PdfRenderer` as a member field.

---

### 2. How Association and Dependency Work in C++

Let's model both relationships side by side in C++.

```cpp
#include <iostream>
#include <string>
using namespace std;

// Target used temporarily (Dependency)
class PdfRenderer {
public:
    void render(const string& title) const {
        cout << "[PDF] Rendered document: " << title << "\n";
    }
};

class InvoiceService {
public:
    // Dependency: PdfRenderer is only passed into generatePdf(), not stored as a member
    void generatePdf(const string& invoiceId, PdfRenderer& renderer) const {
        renderer.render("Invoice_" + invoiceId + ".pdf");
    }
};

// Collaborator held across a session (Association)
class RideSession {
private:
    string sessionId;

public:
    explicit RideSession(const string& id) : sessionId(id) {}
    void logHeartbeat() const {
        cout << "[Session " << sessionId << "] Active on trip.\n";
    }
};

class DriverAgent {
private:
    string driverName;
    RideSession* activeSession; // Persistent association (unowned pointer)

public:
    explicit DriverAgent(const string& name)
        : driverName(name), activeSession(nullptr) {}

    void attachSession(RideSession* session) {
        activeSession = session;
    }

    void tick() const {
        if (activeSession != nullptr) {
            cout << "Driver " << driverName << " -> ";
            activeSession->logHeartbeat();
        }
    }
};

int main() {
    PdfRenderer pdf;
    InvoiceService exporter;
    exporter.generatePdf("INV-882", pdf); // Transient dependency

    RideSession trip("TRIP-501");
    DriverAgent driver("Kaushal");
    driver.attachSession(&trip);          // Persistent association
    driver.tick();
    driver.tick();

    return 0;
}
```

**Output:**
```text
[PDF] Rendered document: Invoice_INV-882.pdf
Driver Kaushal -> [Session TRIP-501] Active on trip.
Driver Kaushal -> [Session TRIP-501] Active on trip.
```

---

### 3. Understand the Important Parts

#### A. Dependency Has No Stored Member Field
```cpp
void generatePdf(const string& invoiceId, PdfRenderer& renderer) const;
```
`InvoiceService` has no `PdfRenderer` member variable. If `PdfRenderer`'s signature changes, `InvoiceService` may still be affected—so keep dependencies minimal and well-typed.

#### B. Association Preserves Object Identity Without Owning Lifetime
```cpp
RideSession* activeSession;
```
`DriverAgent` points to `trip` without deleting `trip` in `~DriverAgent()`. Both objects can outlive or be detached from one another independently.

---

### 4. What Happens Internally?

```text
Dependency (Transient):
InvoiceService::generatePdf(..., PdfRenderer& r)
       │
       ├───▶ r.render(...)   [Used only during call frame]
       └───▶ Frame exits; no state retained in InvoiceService

Association (Persistent Link):
┌──────────────────┐         unowned ref/ptr         ┌──────────────────┐
│   DriverAgent    │ ──────────────────────────────► │   RideSession    │
│ - activeSession  │    (both live independently)    │ - sessionId      │
└──────────────────┘                                 └──────────────────┘
```

---

### 5. Association vs. Dependency

| Dimension | Dependency | Association |
| :--- | :--- | :--- |
| **Lifespan of Link** | Transient (exists only during a method call or local scope) | Persistent across the object's lifetime (until rewired) |
| **Typical C++ Shape** | Function parameter, local variable, or return value | Member pointer (`T*`), reference (`T&`), or smart pointer |
| **Ownership** | None | None (ownership is a separate question: Aggregation vs. Composition) |
| **UML Arrow** | Dashed arrow (`- - ->`) | Solid line / arrow (`---->`) |

---

### 6. Interview Answer

> *"Association is a persistent relationship where one object holds a reference or pointer to another object over time, whereas dependency is a temporary 'uses-a' relationship—such as a method parameter or local variable—without storing it as state. Neither implies lifetime ownership on its own."*

**The Key Idea:** If `Class A` stores a pointer/reference to `Class B` as a field, that's an **association**; if `Class A` only takes `Class B` as a parameter to one method, that's a **dependency**.
