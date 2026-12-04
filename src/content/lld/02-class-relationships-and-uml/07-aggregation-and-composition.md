---
title: Aggregation and Composition
order: 1007
difficulty: Beginner
tags: [lld, cpp, class-relationships, aggregation, composition, ownership]
subsection: "LLD - Class Relationships and UML"
---

# Class Relationships: Aggregation and Composition

Both **Aggregation** and **Composition** are **"HAS-A"** whole-part relationships, but they differ sharply on **lifetime ownership**:
- **Aggregation (Weak "HAS-A"):** The whole references parts whose lifecycles are **independent**; destroying the whole does not destroy the parts.
- **Composition (Strong "HAS-A"):** The whole **owns** its parts; creating/destroying the whole governs the creation/destruction of the parts.

In simple words:
- **Aggregation:** A **Playlist** contains **Songs**—deleting the playlist does not delete the songs from the music library.
- **Composition:** A **House** contains **Rooms**—demolishing the house destroys its rooms.

---

### 1. Real-Life Example: Team vs. Roster, and Order vs. Line Items

- **Aggregation (`EngineeringTeam` and `Engineer`):** Engineers are assigned to a team (`vector<Engineer*>`). If the team is disbanded, the engineers still exist and can join another team.
- **Composition (`ShoppingOrder` and `OrderLineItem`):** Each `OrderLineItem` is created as part of a specific `ShoppingOrder` and cannot meaningfully exist outside that order (`vector<OrderLineItem>` or `unique_ptr<OrderLineItem>`).

---

### 2. How Aggregation and Composition Work in C++

Let's model both in C++ using clear ownership semantics.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// AGGREGATION: Engineer exists independently of EngineeringTeam
class Engineer {
private:
    string name;

public:
    explicit Engineer(const string& engineerName) : name(engineerName) {}
    const string& getName() const { return name; }
};

class EngineeringTeam {
private:
    string teamName;
    vector<Engineer*> members; // Weak has-a: does not own lifetime

public:
    explicit EngineeringTeam(const string& name) : teamName(name) {}

    void addMember(Engineer* eng) {
        members.push_back(eng);
    }

    void listMembers() const {
        cout << "Team [" << teamName << "] members: ";
        for (const Engineer* e : members) {
            cout << e->getName() << " ";
        }
        cout << "\n";
    }
};

// COMPOSITION: LineItem lifetime is owned by InvoiceDocument
class LineItem {
private:
    string itemName;
    double price;

public:
    LineItem(const string& name, double itemPrice) : itemName(name), price(itemPrice) {}
    double getPrice() const { return price; }
    ~LineItem() {
        cout << "  [LineItem destroyed: " << itemName << "]\n";
    }
};

class InvoiceDocument {
private:
    string invoiceCode;
    vector<unique_ptr<LineItem>> items; // Strong has-a: unique_ptr enforces ownership

public:
    explicit InvoiceDocument(const string& code) : invoiceCode(code) {}

    void addItem(const string& name, double price) {
        items.push_back(make_unique<LineItem>(name, price));
    }

    double totalAmount() const {
        double sum = 0.0;
        for (const auto& item : items) {
            sum += item->getPrice();
        }
        return sum;
    }

    ~InvoiceDocument() {
        cout << "[InvoiceDocument " << invoiceCode << " destroyed]\n";
    }
};

int main() {
    Engineer birla("Birla");
    Engineer rohit("Rohit");

    {
        EngineeringTeam simTeam("Simulation Core");
        simTeam.addMember(&birla);
        simTeam.addMember(&rohit);
        simTeam.listMembers();
    } // simTeam goes out of scope, but `birla` and `rohit` are still alive!
    cout << "After team scope ends, engineer still exists: " << birla.getName() << "\n\n";

    {
        InvoiceDocument inv("INV-100");
        inv.addItem("Mechanical Keyboard", 4500.0);
        inv.addItem("USB-C Hub", 1500.0);
        cout << "Invoice total: Rs. " << inv.totalAmount() << "\n";
    } // `inv` destroyed -> owned `LineItem`s destroyed automatically via unique_ptr

    return 0;
}
```

**Output:**
```text
Team [Simulation Core] members: Birla Rohit 
After team scope ends, engineer still exists: Birla

Invoice total: Rs. 6000
[InvoiceDocument INV-100 destroyed]
  [LineItem destroyed: Mechanical Keyboard]
  [LineItem destroyed: USB-C Hub]
```

---

### 3. Understand the Important Parts

#### A. Composition Maps Directly to Value Members or `std::unique_ptr` in C++
When `InvoiceDocument` owns `vector<unique_ptr<LineItem>>`, destruction of the parent automatically destroys every child with zero manual `delete` loops or memory leaks.

#### B. Aggregation Uses Non-Owning Pointers or References
Because `EngineeringTeam` does not own `Engineer`, it never calls `delete` on `Engineer*`—preventing dangling pointers or double-frees when `Engineer` lives on the stack or in a shared registry.

---

### 4. What Happens Internally?

```text
Aggregation (Hollow Diamond ◇):
  EngineeringTeam ──◇──► Engineer (shared / independent lifetime)

Composition (Filled Diamond ◆):
  InvoiceDocument ──◆──► LineItem (exclusive ownership via unique_ptr; dies with InvoiceDocument)
```

---

### 5. Aggregation vs. Composition

| Dimension | Aggregation | Composition |
| :--- | :--- | :--- |
| **Relationship Type** | Weak "HAS-A" | Strong "HAS-A" |
| **Part Lifecycle** | Independent of the whole | Bound to the whole's lifecycle |
| **C++ Idiom** | Raw pointer (`T*`) / `shared_ptr<T>` / external collection | Direct member (`T`), `vector<T>`, or `unique_ptr<T>` |
| **UML Notation** | Hollow diamond (`◇----`) | Filled diamond (`◆----`) |

---

### 6. Interview Answer

> *"Both aggregation and composition model 'has-a' relationships, but composition implies strict lifetime ownership—when the parent is destroyed, its parts are destroyed with it, which in modern C++ maps cleanly to value members or `std::unique_ptr`. Aggregation is a weaker 'has-a' where parts can exist independently of the container."*

**The Key Idea:** Ask *"If I destroy the container, should the contained objects also be destroyed?"*—**Yes** points toward composition; **No** points toward aggregation or association.
