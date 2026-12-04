---
title: "C++ Core & Systems Mechanics"
order: 11
subsection: "C++ and Memory / Language Internals"
tags: [cs-core, cpp, resource-management, object-model]
---

# C++ Core & Systems Mechanics

* **GeeksforGeeks Topic Hub:** [C++ Programming Language – GeeksforGeeks](https://www.geeksforgeeks.org/c-plus-plus/)

* **Priority:** **P1 – Must Do** *(Essential for Systems, Game Dev, HFT, and Tier-1 SWE Interviews)*

* **Target Companies:** Microsoft, NVIDIA, Google, Amazon, Meta, Jane Street, Citadel

## 1. RAII (Resource Acquisition Is Initialization)

* **GeeksforGeeks Reference:** [RAII in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/resource-acquisition-is-initialization-raii/)

### Definition

**RAII** is a C++ programming idiom where the lifecycle of a system resource (heap memory, file handle, network socket, database connection, or mutex lock) is bound directly to the lifetime of a stack-allocated object.

* **Acquisition:** Occurs inside the object's **constructor**.

* **Release:** Occurs automatically inside the object's **destructor** when the object goes out of scope—even if an exception is thrown during execution (stack unwinding).

### Detailed Example & Step-by-Step Walkthrough

```
#include <iostream>
#include <mutex>
#include <stdexcept>

class MutexGuard {
private:
    std::mutex& mtx;
public:
    explicit MutexGuard(std::mutex& m) : mtx(m) {
        mtx.lock();
        std::cout << "[RAII] Mutex acquired.\n";
    }

    ~MutexGuard() {
        mtx.unlock();
        std::cout << "[RAII] Mutex safely released.\n";
    }

    // Prevent copying to avoid double-unlocking
    MutexGuard(const MutexGuard&) = delete;
    MutexGuard& operator=(const MutexGuard&) = delete;
};

void criticalWork(std::mutex& sharedMtx, bool shouldFail) {
    MutexGuard lock(sharedMtx); // 1. Constructor locks mutex
    std::cout << "Executing critical section...\n";
    if (shouldFail) {
        throw std::runtime_error("Simulated failure!"); // 2. Stack unwinds -> ~MutexGuard() unlocks!
    }
} // 3. Normal exit -> ~MutexGuard() unlocks!

```

#### Walkthrough

1. When `criticalWork` is entered, `MutexGuard lock(sharedMtx)` runs its constructor and acquires `sharedMtx`.

2. If `shouldFail` is `true`, `std::runtime_error` is thrown. Before leaving `criticalWork`, C++ guarantees deterministic destruction of all local stack objects (`lock`), invoking `~MutexGuard()` and unlocking `sharedMtx`.

3. Without RAII, an early `return` or exception between `mtx.lock()` and `mtx.unlock()` would permanently deadlock any waiting thread.

## 2. Smart Pointers (`unique_ptr`, `shared_ptr`, `weak_ptr`)

* **GeeksforGeeks Reference:** [Smart Pointers in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/smart-pointers-cpp/)

### Definition

Smart pointers are RAII wrapper templates in `<memory>` that manage dynamically allocated heap objects:

* **`std::unique_ptr<T>`:** Exclusive, single-owner smart pointer. Zero runtime memory/CPU overhead over a raw pointer (`sizeof(unique_ptr<T>) == sizeof(T*)`). Cannot be copied, only moved (`std::move`).

* **`std::shared_ptr<T>`:** Shared-ownership smart pointer backed by a heap-allocated **Control Block** storing:

  1. Pointer to the managed object (or embedded object when created with `std::make_shared`),

  2. **Strong reference count** (atomic integer; when it drops to `0`, the managed object's destructor runs),

  3. **Weak reference count** (atomic integer; when both strong and weak counts hit `0`, the control block itself is freed),

  4. Custom deleter & allocator.

* **`std::weak_ptr<T>`:** Non-owning observer pointing to a `shared_ptr`'s control block without incrementing the strong count. Must be converted via `.lock()` into a temporary `std::shared_ptr<T>` before accessing the object, breaking **cyclic reference memory leaks**.

### Detailed Example: Breaking Cycles & Custom `shared_ptr` Mechanics

```
#include <iostream>
#include <memory>

struct Node {
    int id;
    std::shared_ptr<Node> next;
    std::weak_ptr<Node> prev; // Prevents circular reference leak!

    explicit Node(int val) : id(val) { std::cout << "Node " << id << " created\n"; }
    ~Node() { std::cout << "Node " << id << " destroyed\n"; }
};

void testCycle() {
    auto n1 = std::make_shared<Node>(1); // Strong = 1, Weak = 1
    auto n2 = std::make_shared<Node>(2); // Strong = 1, Weak = 1

    n1->next = n2; // n2 Strong = 2
    n2->prev = n1; // n1 Strong = 1, Weak = 2 (weak_ptr does NOT increment strong count!)

    if (auto lockedPrev = n2->prev.lock()) {
        std::cout << "n2's previous node is: " << lockedPrev->id << "\n";
    }
} // n2 destroyed (Strong 2->1->0), then n1 destroyed (Strong 1->0). Zero leak!

```

## 3. Move Semantics, Rvalue References & Perfect Forwarding

* **GeeksforGeeks Reference:** [Move Semantics in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/move-semantics-in-c-with-examples/) | [std::forward in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/stdforward-in-c/)

### Definition

* **Lvalue vs. Rvalue:** An **lvalue** has an identifiable memory address and persists beyond a single expression (`int x = 5;`). An **rvalue** is a temporary value or object about to expire (`5`, `x + y`, `std::string("temp")`).

* **Rvalue Reference (`T&&`):** Binds exclusively to rvalues, allowing a move constructor or move assignment operator to **steal** internal heap buffers (`ptr`, `size`, `capacity`) in $O(1)$ time instead of performing an $O(N)$ deep copy.

* **`std::move(x)`:** Unconditionally casts `x` to an rvalue reference (`static_cast<remove_reference_t<T>&&>(x)`). It moves nothing by itself; it enables overload resolution to select move operations.

* **Perfect Forwarding (`T&&` + `std::forward<T>`):** In a template `template<typename T> void wrapper(T&& arg)`, `T&&` is a **forwarding (universal) reference**. Due to **reference collapsing rules** (`& + && -> &`, `&& + && -> &&`), `std::forward<T>(arg)` preserves whether the caller originally passed an lvalue or an rvalue.

## 4. Rule of 0 / 3 / 5

* **GeeksforGeeks Reference:** [Rule of Three & Rule of Five in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/rule-of-three-in-cpp/)

### Definition

* **Rule of 0:** Classes that do not directly manage raw resources (relying on `std::vector`, `std::unique_ptr`, `std::string`) should define **none** of the special member functions; compiler-generated defaults handle everything safely.

* **Rule of 3 (Pre-C++11):** If a class defines any of (1) **Destructor**, (2) **Copy Constructor**, or (3) **Copy Assignment Operator**, it must define all three.

* **Rule of 5 (C++11+):** Adds (4) **Move Constructor** and (5) **Move Assignment Operator** (marked `noexcept` so STL containers like `std::vector` use moves instead of copies during reallocation).

### Detailed Example: `ScopedPtr` Implementation

```
template <typename T>
class ScopedPtr {
private:
    T* ptr;

public:
    explicit ScopedPtr(T* p = nullptr) noexcept : ptr(p) {}
    ~ScopedPtr() { delete ptr; }

    // Disable Copy (prevent double-free)
    ScopedPtr(const ScopedPtr&) = delete;
    ScopedPtr& operator=(const ScopedPtr&) = delete;

    // Enable Move
    ScopedPtr(ScopedPtr&& other) noexcept : ptr(other.ptr) {
        other.ptr = nullptr;
    }

    ScopedPtr& operator=(ScopedPtr&& other) noexcept {
        if (this != &other) {
            delete ptr;
            ptr = other.ptr;
            other.ptr = nullptr;
        }
        return *this;
    }

    T& operator*() const { return *ptr; }
    T* operator->() const { return ptr; }
};

```

## 5. Virtual Dispatch, Vtables & `constexpr` vs `consteval`

* **GeeksforGeeks Reference:** [Virtual Function in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/virtual-function-cpp/) | [constexpr in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/understanding-constexper-specifier-in-cpp/)

### Key Mechanics

* **Vtable & Vptr:** Each polymorphic class (containing at least one `virtual` function) has a static **virtual table (`vtable`)** of function pointers generated at compile time. Each object instance stores a hidden **virtual pointer (`vptr`)** pointing to its class's `vtable`. Calling a virtual method performs `obj->vptr[slot](obj)`.

* **Virtual Destructor:** Always declare the base class destructor `virtual ~Base() = default;` when deleting derived objects through a `Base*` pointer; otherwise deleting via `Base*` triggers **Undefined Behavior** and leaks derived resources.

* **`std::vector` Growth:** Contiguous heap buffer. Calling `push_back` when `size == capacity` allocates a new block ($2\times$ in GCC libstdc++, $1.5\times$ in MSVC), moves/copies elements, frees the old block, and **invalidates all existing iterators, pointers, and references** into the vector. Amortized time per `push_back` is $O(1)$.

* **`constexpr` vs. `consteval` (C++20):** `constexpr` functions *can* be evaluated at compile time if given constant arguments, or fall back to runtime otherwise. `consteval` creates an **immediate function** that *must* evaluate at compile time or fail compilation.

## 6. High-Yield Interview Questions & Follow-Ups

1. **Why is `std::make_shared<T>(args...)` preferred over `std::shared_ptr<T>(new T(args...))`?**

   * **Answer:** `make_shared` performs **one single heap allocation** combining both `T` and the control block (improving cache locality and reducing allocator overhead), and prevents memory leaks if another argument expression throws before `shared_ptr` takes ownership.

   * **Follow-up:** *When can `make_shared` delay memory deallocation?* When `weak_ptr`s outlive all `shared_ptr`s: because `T` and the control block share a single memory allocation, the memory block cannot be freed until `weak_count == 0` as well (even though `T`'s destructor ran when `strong_count` hit `0`).

2. **Why must move constructors and move assignment operators be marked `noexcept`?**

   * **Answer:** `std::vector::push_back` uses `std::move_if_noexcept` during reallocation. If moving can throw, `std::vector` falls back to **copying** elements to preserve the **strong exception guarantee** (leaving the old buffer intact if an exception occurs mid-transfer).

3. **What happens in the Diamond Inheritance Problem without `virtual` inheritance?**

   * **Answer:** Class `D` inheriting from `B` and `C` (both inheriting from `A`) ends up with **two separate subobjects of `A`**, causing ambiguous member access (`d.x`). Marking `class B : virtual public A` and `class C : virtual public A` ensures `D` shares a single `A` subobject accessed via a virtual base table offset.

4. **Why is `std::shared_ptr` reference counting thread-safe, yet modifying the pointed-to object `T` is NOT thread-safe?**

   * **Answer:** The control block updates `strong_count` and `weak_count` using atomic CPU instructions (`std::atomic`), so copying or destroying `shared_ptr` instances across threads is safe. However, dereferencing `*sp` accesses the underlying `T` without synchronization, requiring an external `std::mutex` or `std::atomic<T>`.
