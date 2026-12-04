---
title: "Q02: Library Management System"
order: 2102
difficulty: Easy
tags: [lld, cpp, observer-pattern, strategy-pattern, state-management, library]
subsection: "LLD - Core Domain Systems"
---

# Q02: Library Management System

We'll build a clean C++17 **Library Management System** covering book cataloging, physical copy (`BookItem`) state tracking, borrowing limits, due dates, fine strategies, reservation queues, and observer notifications on book return[cite: 78].

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a library system to catalog books, manage physical copies (`BookItem`), handle member borrowing limits, track due dates, generate fine notices, and manage book reservations[cite: 78].

### 2. Basic Requirements
1. Catalog `Book` metadata (ISBN, title, author, subject) and multiple physical `BookItem` copies per book[cite: 78].
2. Track `BookItem` states (`AVAILABLE`, `LOANED`, `RESERVED`) and due dates.
3. Enforce a maximum active loan limit per `Member`.
4. Support placing a reservation (`reserveBook`) when all copies are currently loaned out, using a FIFO reservation queue.
5. Notify the next waiting member (`ReservationObserver`) when a reserved copy is returned[cite: 78].
6. Calculate overdue fines using a pluggable `FineStrategy` (e.g., per-day rate differing by member type or policy)[cite: 78].
7. Provide $O(1)$ lookup by ISBN and search by title, author, or subject[cite: 78].

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `Book` | Immutable catalog record (`isbn`, `title`, `author`, `subject`) |
| `BookItem` | Physical copy (`barcodeId`, `isbn`, `BookStatus`, `dueDateDay`, `borrowerId`) |
| `Member` | Library member (`memberId`, `name`, `maxBooksAllowed`, `activeLoans`) |
| `FineStrategy` | Interface calculating overdue fine from overdue days and `Member` |
| `ReservationObserver` | Interface notified when a reserved book becomes available on return |
| `Library` | Coordinates catalog, items, members, reservation queues, fine strategies, and search indexes |

### 4. Concepts from Your Roadmap
- **State Management:** `BookItem` transitions cleanly between `AVAILABLE`, `LOANED`, and `RESERVED`.
- **Observer Pattern:** Notify waiting members when a returned copy is earmarked for the front of the reservation queue[cite: 78].
- **Strategy Pattern:** Swap `FineStrategy` without changing `Library::returnBook()`.
- **Search Index:** Hash maps by ISBN plus inverted/indexed lookups for title, author, and subject[cite: 78].

### 5. Your First Task (Before Coding)
1. Why separate `Book` (ISBN, title, author) from `BookItem` (barcode ID, loan status, due date)?
2. If Alice has reserved a book that Bob currently has on loan, what should happen to that copy when Bob returns it?
3. How do we index books for fast lookup by ISBN and search by title/author/subject?
4. How do we prevent a member from borrowing more than `maxBooksAllowed` books?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Class Design

```text
Library
 ├── unordered_map<string, Book> catalogByIsbn
 ├── unordered_map<string, BookItem> itemsByBarcode
 ├── unordered_map<string, Member> members
 ├── unordered_map<string, deque<string>> reservationQueueByIsbn
 ├── search indexes: byTitle, byAuthor, bySubject
 ├── delegates fine math ──► <<interface>> FineStrategy
 └── notifies waiters    ──► <<interface>> ReservationObserver
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <deque>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class BookStatus {
    AVAILABLE,
    LOANED,
    RESERVED
};

struct Book {
    string isbn;
    string title;
    string author;
    string subject;
};

class BookItem {
private:
    string barcode;
    string isbn;
    BookStatus status = BookStatus::AVAILABLE;
    string borrowerId;
    long long dueDay = 0;

public:
    BookItem(string bc, string bookIsbn) : barcode(move(bc)), isbn(move(bookIsbn)) {}

    const string& getBarcode() const { return barcode; }
    const string& getIsbn() const { return isbn; }
    BookStatus getStatus() const { return status; }
    const string& getBorrowerId() const { return borrowerId; }
    long long getDueDay() const { return dueDay; }

    void markLoaned(const string& memberId, long long dueDateDay) {
        status = BookStatus::LOANED;
        borrowerId = memberId;
        dueDay = dueDateDay;
    }

    void markReservedFor(const string& memberId) {
        status = BookStatus::RESERVED;
        borrowerId = memberId;
        dueDay = 0;
    }

    void markAvailable() {
        status = BookStatus::AVAILABLE;
        borrowerId.clear();
        dueDay = 0;
    }
};

class Member {
private:
    string id;
    string name;
    int maxLoans;
    unordered_set<string> loanedBarcodes;

public:
    Member(string mid, string mname, int limit = 3)
        : id(move(mid)), name(move(mname)), maxLoans(limit) {}

    const string& getId() const { return id; }
    const string& getName() const { return name; }
    int getActiveLoanCount() const { return static_cast<int>(loanedBarcodes.size()); }
    bool canBorrowMore() const { return getActiveLoanCount() < maxLoans; }

    void addLoan(const string& barcode) { loanedBarcodes.insert(barcode); }
    void removeLoan(const string& barcode) { loanedBarcodes.erase(barcode); }
};

// ---------- Observer & Strategy Interfaces ----------

class ReservationObserver {
public:
    virtual void onBookAvailableForReservation(
        const string& memberId, const string& isbn, const string& barcode
    ) = 0;
    virtual ~ReservationObserver() = default;
};

class ConsoleReservationNotifier : public ReservationObserver {
public:
    void onBookAvailableForReservation(
        const string& memberId, const string& isbn, const string& barcode
    ) override {
        cout << "[Notify] Member " << memberId << ": reserved ISBN " << isbn
             << " is now held on copy " << barcode << "!\n";
    }
};

class FineStrategy {
public:
    virtual double calculateFine(long long overdueDays) const = 0;
    virtual ~FineStrategy() = default;
};

class StandardDailyFineStrategy : public FineStrategy {
private:
    double perDayRate;

public:
    explicit StandardDailyFineStrategy(double rate = 5.0) : perDayRate(rate) {}
    double calculateFine(long long overdueDays) const override {
        return (overdueDays > 0) ? overdueDays * perDayRate : 0.0;
    }
};

// ---------- Library Coordinator ----------

class Library {
private:
    unordered_map<string, Book> catalog;
    unordered_map<string, BookItem> items;
    unordered_map<string, vector<string>> barcodesByIsbn;
    unordered_map<string, Member> members;
    unordered_map<string, deque<string>> reservationsByIsbn;
    unordered_map<string, vector<string>> isbnsByAuthor;
    unordered_map<string, vector<string>> isbnsBySubject;
    vector<ReservationObserver*> observers;
    unique_ptr<FineStrategy> fineStrategy;
    const long long loanPeriodDays = 14;

    void notifyWaiter(const string& memberId, const string& isbn, const string& barcode) {
        for (ReservationObserver* obs : observers) {
            if (obs != nullptr) {
                obs->onBookAvailableForReservation(memberId, isbn, barcode);
            }
        }
    }

public:
    explicit Library(unique_ptr<FineStrategy> strategy)
        : fineStrategy(move(strategy)) {}

    void addObserver(ReservationObserver* obs) { observers.push_back(obs); }
    void setFineStrategy(unique_ptr<FineStrategy> s) { fineStrategy = move(s); }

    void registerMember(const string& id, const string& name, int maxLoans = 3) {
        members.emplace(id, Member(id, name, maxLoans));
    }

    void addBook(const Book& b) {
        catalog[b.isbn] = b;
        isbnsByAuthor[b.author].push_back(b.isbn);
        isbnsBySubject[b.subject].push_back(b.isbn);
    }

    void addBookItem(const string& barcode, const string& isbn) {
        if (catalog.find(isbn) == catalog.end()) {
            return;
        }
        items.emplace(barcode, BookItem(barcode, isbn));
        barcodesByIsbn[isbn].push_back(barcode);
    }

    const Book* findByIsbn(const string& isbn) const {
        auto it = catalog.find(isbn);
        return (it != catalog.end()) ? &it->second : nullptr;
    }

    vector<Book> searchByAuthor(const string& author) const {
        vector<Book> res;
        auto it = isbnsByAuthor.find(author);
        if (it != isbnsByAuthor.end()) {
            for (const auto& isbn : it->second) {
                res.push_back(catalog.at(isbn));
            }
        }
        return res;
    }

    bool reserveBook(const string& memberId, const string& isbn) {
        if (members.find(memberId) == members.end() || catalog.find(isbn) == catalog.end()) {
            return false;
        }
        auto& q = reservationsByIsbn[isbn];
        if (find(q.begin(), q.end(), memberId) == q.end()) {
            q.push_back(memberId);
            cout << "[Reserved] Member " << memberId << " queued for ISBN " << isbn << "\n";
        }
        return true;
    }

    bool checkoutItem(const string& memberId, const string& barcode, long long currentDay) {
        auto mIt = members.find(memberId);
        auto iIt = items.find(barcode);
        if (mIt == members.end() || iIt == items.end()) {
            return false;
        }

        Member& mem = mIt->second;
        BookItem& item = iIt->second;

        if (!mem.canBorrowMore()) {
            cout << "[Checkout Denied] Member " << memberId << " reached loan limit.\n";
            return false;
        }

        auto& q = reservationsByIsbn[item.getIsbn()];
        if (item.getStatus() == BookStatus::RESERVED) {
            if (item.getBorrowerId() != memberId) {
                cout << "[Checkout Denied] Copy " << barcode << " is reserved for another member.\n";
                return false;
            }
            if (!q.empty() && q.front() == memberId) {
                q.pop_front();
            }
        } else if (item.getStatus() != BookStatus::AVAILABLE) {
            cout << "[Checkout Denied] Copy " << barcode << " is not available.\n";
            return false;
        }

        item.markLoaned(memberId, currentDay + loanPeriodDays);
        mem.addLoan(barcode);
        cout << "[Checked Out] Member " << memberId << " took " << barcode
             << " (Due Day: " << item.getDueDay() << ")\n";
        return true;
    }

    double returnItem(const string& barcode, long long returnDay) {
        auto iIt = items.find(barcode);
        if (iIt == items.end() || iIt->second.getStatus() != BookStatus::LOANED) {
            return -1.0;
        }

        BookItem& item = iIt->second;
        string prevBorrower = item.getBorrowerId();
        long long overdue = max(0LL, returnDay - item.getDueDay());
        double fine = fineStrategy->calculateFine(overdue);

        members.at(prevBorrower).removeLoan(barcode);

        auto& q = reservationsByIsbn[item.getIsbn()];
        if (!q.empty()) {
            string nextMember = q.front();
            q.pop_front();
            item.markReservedFor(nextMember);
            notifyWaiter(nextMember, item.getIsbn(), barcode);
        } else {
            item.markAvailable();
        }

        cout << "[Returned] Copy " << barcode << " by " << prevBorrower
             << " | Overdue Fine: Rs. " << fine << "\n";
        return fine;
    }
};

// ---------- Demo ----------

int main() {
    Library lib(make_unique<StandardDailyFineStrategy>(10.0));
    ConsoleReservationNotifier notifier;
    lib.addObserver(&notifier);

    lib.registerMember("M1", "Sahil", 2);
    lib.registerMember("M2", "Saloni", 2);

    lib.addBook(Book{"978-0201633610", "Design Patterns", "GoF", "OOP"});
    lib.addBookItem("BC-101", "978-0201633610");

    lib.checkoutItem("M1", "BC-101", 1);      // Due day 15
    lib.reserveBook("M2", "978-0201633610");  // Saloni waits in queue
    lib.returnItem("BC-101", 18);             // 3 days late -> Rs. 30 fine, notifies M2
    lib.checkoutItem("M2", "BC-101", 18);     // M2 claims reserved copy

    return 0;
}
```

**Output:**
```text
[Checked Out] Member M1 took BC-101 (Due Day: 15)
[Reserved] Member M2 queued for ISBN 978-0201633610
[Notify] Member M2: reserved ISBN 978-0201633610 is now held on copy BC-101!
[Returned] Copy BC-101 by M1 | Overdue Fine: Rs. 30
[Checked Out] Member M2 took BC-101 (Due Day: 32)
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Separating `Book` from `BookItem`
`Book` represents the logical title/ISBN/author, while `BookItem` tracks each physical copy's barcode, loan status, borrower, and due date—preventing duplicate metadata and allowing multiple copies of one book.

### 2. Observer + Reservation Queue on Return
When a loaned copy is returned in `returnItem()`, if `reservationsByIsbn[isbn]` is non-empty, the copy transitions directly to `BookStatus::RESERVED` for the front waiter and notifies `ReservationObserver`s[cite: 78].

### 3. Complexity Table
Let $C$ be catalog books and $W$ be waitlist length:
- `findByIsbn()`: **$O(1)$** average via `unordered_map`.
- `checkoutItem()` / `returnItem()`: **$O(1)$** average (`deque::pop_front` and hash map lookups).
- `searchByAuthor()`: **$O(K)$** where $K$ is matching ISBNs for that author.

---

## Part 4: Revision Strategy & Interview Tips
- **Contrast Catalog vs. Copy:** Always show why `BookItem` is distinct from `Book`.
- **Trace the Return-to-Waitlist Handshake:** Walk through how a returned `LOANED` item becomes `RESERVED` for the next member before becoming `AVAILABLE`.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you notify the next waiting member when a reserved book is returned?
**Answer:** Register `ReservationObserver` instances on `Library` and invoke `onBookAvailableForReservation()` inside `returnItem()` when popping from `reservationsByIsbn[isbn]`[cite: 78].
```cpp
if (!q.empty()) {
    string nextMember = q.front();
    q.pop_front();
    item.markReservedFor(nextMember);
    notifyWaiter(nextMember, item.getIsbn(), barcode);
}
```

### Follow-Up 2: How do you support variable fine calculation rules per member type (e.g., Student vs. Faculty)?
**Answer:** Pass `MemberType` (`STUDENT`, `FACULTY`, `GUEST`) into `FineStrategy::calculateFine(long long overdueDays, MemberType role)` so each role has its own rate/grace days[cite: 78].
```cpp
class RoleBasedFineStrategy : public FineStrategy {
public:
    double calculateFine(long long overdueDays) const override {
        return max(0LL, overdueDays) * 5.0;
    }
    double calculateForRole(long long overdueDays, bool isFaculty) const {
        if (overdueDays <= 0 || isFaculty) return 0.0;
        return overdueDays * 5.0;
    }
};
```

### Follow-Up 3: How do you structure fast $O(1)$ lookups for books by ISBN and multi-attribute search?
**Answer:** Keep `catalog` keyed by `isbn` for $O(1)$ exact lookup, and maintain secondary index maps (`isbnsByAuthor`, `isbnsBySubject`, `isbnsByTitle`) updated whenever a book is added[cite: 78].

### Follow-Up 4: What if a reserved copy is never picked up within 3 days?
**Answer:** Store `reservationExpiryDay` on `BookItem`; if `currentDay > reservationExpiryDay` during `checkoutItem()`, release the hold to the next waiter in `reservationsByIsbn[isbn]`.

### Follow-Up 5: How do you prevent a member from reserving a book they already have on loan?
**Answer:** Check `item.getBorrowerId() == memberId` before allowing `reserveBook()` for that ISBN.

### Follow-Up 6: How do you support renewing a book loan if no one else has reserved it?
**Answer:** Add `renewItem(memberId, barcode, currentDay)` that extends `dueDay += loanPeriodDays` only if `reservationsByIsbn[item.getIsbn()].empty()`.

### Follow-Up 7: How do you make `Library` safe when multiple librarian terminals process checkouts/returns concurrently?
**Answer:** Guard `Library` public mutations with a `std::mutex` and `std::lock_guard<std::mutex>`.

### Follow-Up 8: How do you mark a damaged or lost `BookItem` out of circulation?
**Answer:** Add `BookStatus::LOST` / `BookStatus::DAMAGED` and exclude non-circulating items from checkout and availability counts.
