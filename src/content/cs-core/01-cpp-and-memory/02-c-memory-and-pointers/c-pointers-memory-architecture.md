---
title: "Mastering C Pointers & Memory Architecture"
order: 18
subsection: "C and Memory / Pointers and Memory Architecture"
tags: [cs-core, c, pointers, memory]
---

# Mastering C Pointers & Memory Architecture

* **GeeksforGeeks Topic Hub:** [C Pointers – GeeksforGeeks](https://www.geeksforgeeks.org/c-pointers/)
* **Priority:** **P1 – Must Do** *(Essential for C/C++ Systems Interviews & GATE CS Exam)*
* **Target Companies & Exams:** NVIDIA, Qualcomm, Intel, Texas Instruments, Microsoft, Embedded Systems, **GATE CS**

---

## 1. Memory Architecture, `&` and `*` Operators & Pointer Categories

* **GeeksforGeeks Reference:** [Pointers in C – GeeksforGeeks](https://www.geeksforgeeks.org/c-pointers/) | [Dangling, Void, Null and Wild Pointers – GeeksforGeeks](https://www.geeksforgeeks.org/dangling-void-null-wild-pointers/)

### Core Definitions
* **Pointer:** A variable storing the numerical memory address of another variable/object in byte-addressable memory.
* **Address-Of (`&`) & Dereference (`*`):** `&x` yields the memory address of lvalue `x`; `*p` accesses the object located at the address stored inside `p`.
* **Pointer Size:** Determined **strictly by CPU/OS architecture word size**, never by the pointee type:
  * **32-bit (`ILP32`):** `sizeof(char*) == sizeof(int*) == sizeof(double*) == sizeof(void**) == 4 bytes`.
  * **64-bit (`LP64`):** All pointers are **`8 bytes`**.

### Standard C Pointer Categories & Undefined Behavior (UB)
1. **Wild Pointer:** Uninitialized pointer containing arbitrary stack/heap garbage (`int *p;`). Dereferencing triggers **Undefined Behavior (UB)**—which often causes `SIGSEGV`, but can also silently corrupt memory.
2. **NULL Pointer:** Explicitly set to `NULL` or `0` (`(void*)0`). Guaranteed unequal to any valid object address; dereferencing is UB.
3. **Dangling Pointer:** Points to memory whose lifetime has ended (e.g., after `free(p)` or returning the address of a local stack variable). Always nullify after freeing (`free(p); p = NULL;`).
4. **Generic Pointer (`void*`):** Holds the address of any data object without type information. Cannot be dereferenced or used in standard C pointer arithmetic without casting to a concrete object pointer first.

---

## 2. Pointer Arithmetic & Operator Precedence

* **GeeksforGeeks Reference:** [Pointer Arithmetic in C – GeeksforGeeks](https://www.geeksforgeeks.org/pointer-arithmetics-in-c-with-examples/)

### Stride-Based Arithmetic Rules
* `p + n` advances the numerical address by **`n * sizeof(*p)` bytes**.
* `p1 - p2` returns `ptrdiff_t` (element count difference). **ISO C Standard Rule:** Both `p1` and `p2` must point to elements of the **same array object** (or one past its end); subtracting pointers to unrelated objects is **Undefined Behavior**.
* **Forbidden Operations:** Adding two pointers (`p1 + p2`), multiplying/dividing pointers, or bitwise operations on pointers.

### Operator Precedence Table (`*`, `++` pre/post)
| Expression | Grouping | Execution Order | Return Value |
| :--- | :--- | :--- | :--- |
| `*p++` | `*(p++)` | Dereferences current `p`, then advances pointer `p` by `sizeof(*p)` | Original `*p` |
| `*++p` | `*(++p)` | Advances pointer `p` first, then dereferences new address | New `*p` |
| `++*p` | `++(*p)` | Dereferences `p`, then increments the **pointee value** | Incremented value |
| `(*p)++` | `(*p)++` | Dereferences `p`, yields original value, then increments **pointee value** | Original `*p` |

---

## 3. Array Decay Rules & Multidimensional Row-Major Layouts

* **GeeksforGeeks Reference:** [Array Decay in C – GeeksforGeeks](https://www.geeksforgeeks.org/what-is-array-decay-in-c-how-can-it-be-prevented/) | [Multidimensional Arrays in C – GeeksforGeeks](https://www.geeksforgeeks.org/multidimensional-arrays-in-c/)

### The Array Decay Rule & Exact ISO C Exceptions
In most expressions, an array of type `T[N]` implicitly converts (**decays**) into a pointer `T*` to its first element `&arr[0]`.
**Exact Exceptions (Where Array Does NOT Decay):**
1. **Operand of `sizeof`:** `sizeof(arr)` returns `N * sizeof(T)` (total bytes of the entire array), not `sizeof(T*)`.
2. **Operand of Unary `&`:** `&arr` yields type **`T (*)[N]`** (pointer to the entire `N`-element array). Thus `&arr + 1` jumps forward by `N * sizeof(T)` bytes!
3. **String Literal Initializer:** `char s[] = "hello";` initializes a 6-byte character array rather than decaying into `char*`.

### Commutative Subscripting & 2D Row-Major Math
* Because `A[i]` is defined as `*(A + i)` and addition is commutative (`*(i + A)`), **`2[arr]` is 100% valid C** and equals `arr[2]`.
* For `int A[M][N]` stored in **Row-Major Order**:
  $$\text{Address}(A[i][j]) = \text{Base\_Address} + (i \cdot N + j) \cdot \text{sizeof}(\text{element})$$
  $$A[i][j] \equiv *(*(A + i) + j)$$

---

## 4. Dynamic 2D Array Allocation & Right-Left Declaration Rule

* **GeeksforGeeks Reference:** [Dynamically Allocate 2D Array in C – GeeksforGeeks](https://www.geeksforgeeks.org/dynamically-allocate-2d-array-c/)

### Three Dynamic 2D Array Patterns
1. **Array of Row Pointers (Non-Contiguous):** `int **arr = malloc(R * sizeof(int*));` followed by `arr[i] = malloc(C * sizeof(int));` in a loop. Requires `R + 1` `free()` calls.
2. **Contiguous Block + Row Pointer Array (Best for `int**` APIs):**
   ```cpp
   int **arr = (int**)malloc(R * sizeof(int*));
   arr[0] = (int*)malloc(R * C * sizeof(int));
   for (int i = 1; i < R; ++i) {
       arr[i] = arr[0] + i * C; // Link each row pointer into contiguous buffer
   }
   // Cleanup takes only 2 frees: free(arr[0]); free(arr);

````

3. **Pointer to Array (100% Contiguous, 1 `malloc` & 1 `free`):**

   ```
   int (*arr)[C] = malloc(R * sizeof(*arr));
   // Access via arr[i][j], cleanup via single free(arr);
   
   ```

### Clockwise / Right-Left Declaration Rule

Start at the identifier, look **right** (`[]`, `()`), then **left** (`*`), stepping outward across parentheses:

* `int *p[10];` $\to$ Array of 10 pointers to `int`.

* `int (*p)[10];` $\to$ Pointer to an array of 10 `int`s.

* `int (*fp)(int, int);` $\to$ Pointer to a function taking `(int, int)` and returning `int`.

* `int (*fp[5])(int);` $\to$ Array of 5 function pointers taking `int` and returning `int`.

## 5. Detailed Walkthroughs of Classic GATE CS & Interview Pointer Traps

### Walkthrough 1: Array Decay with `&arr + 1`

```
#include <stdio.h>
int main() {
    int arr[5] = {1, 2, 3, 4, 5};
    int *p = (int *)(&arr + 1);
    printf("%d, %d\n", *(arr + 1), *(p - 1));
    return 0;
}

```

1. `arr + 1`: `arr` decays to `int*` (`&arr[0]`), so `arr + 1` points to `arr[1]`. `*(arr + 1)` prints **`2`**.

2. `&arr`: Does **not** decay; its type is `int (*)[5]`.

3. `&arr + 1`: Advances by `1 * sizeof(int[5]) = 20 bytes`, landing immediately past `arr[4]`.

4. `p = (int*)(&arr + 1)` casts that past-the-end address to `int*`.

5. `p - 1` steps backward by `1 * sizeof(int) = 4 bytes` to `&arr[4]`, so `*(p - 1)` prints **`5`**.

* **Output:** `2, 5`

### Walkthrough 2: Double Pointer Local Parameter Trap

```
#include <stdio.h>
void swap_ptrs(int **p, int *q) {
    p = &q;
    *p = q;
    **p = 100;
}
int main() {
    int x = 10, y = 20;
    int *p1 = &x, *p2 = &y;
    swap_ptrs(&p1, p2);
    printf("%d %d %d %d\n", x, y, *p1, *p2);
    return 0;
}

```

1. Initially, `p` points to `p1` in `main`, and `q` holds `&y`.

2. `p = &q;` overwrites the **local parameter** `p` so `p` now points to local variable `q` instead of `main`'s `p1`!

3. `*p = q;` sets `q = q` (no-op).

4. `**p = 100;` dereferences `*p` (`q`, which is `&y`) and writes `100` into `y`.

5. `x` remains `10`, `p1` still points to `x` (`*p1 == 10`), while `y` becomes `100` (`*p2 == 100`).

* **Output:** `10 100 10 100`

## 6. High-Yield Interview Questions & Follow-Ups

1. **What is the Strict Aliasing Rule in C/C++, and how does violating it cause bugs under `-O2`/`-O3`?**

   * **Answer:** Strict aliasing states that an object of type `T1` cannot be accessed through a pointer of an unrelated type `T2` (except `char*`, `unsigned char*`, or `std::byte*`). For example, casting `float*` to `int*` for fast bit-hacking allows the compiler optimizer to assume the two pointers never alias the same memory and reorder/eliminate reads or writes.

   * **Safe Alternative:** Use `std::memcpy` or C++20 `std::bit_cast<uint32_t>(floatVal)`, both of which compile down to zero-overhead register moves without Undefined Behavior.

2. **How do you implement `aligned_malloc(size_t bytes, size_t alignment)` and `aligned_free(void* ptr)` using standard `malloc`?**

   * **Answer:** Allocate `bytes + alignment - 1 + sizeof(void*)` bytes via `malloc`. Advance past `sizeof(void*)`, round up to the next multiple of `alignment` (`(addr + alignment - 1) & ~(alignment - 1)`), store the original raw `malloc` pointer immediately before the aligned pointer (`((void**)alignedPtr)[-1] = rawPtr`), and inside `aligned_free` read `((void**)ptr)[-1]` and pass it to `free()`.

3. **Why is `void (*signal(int sig, void (*func)(int)))(int)` written that way in `<signal.h>`?**

   * **Answer:** Applying the Right-Left Rule from `signal`: `signal` is a function taking `(int sig, void (*func)(int))` and returning a pointer to a function taking `(int)` and returning `void`—which simplifies dramatically with `typedef void (*sighandler_t)(int); sighandler_t signal(int sig, sighandler_t func);`.
