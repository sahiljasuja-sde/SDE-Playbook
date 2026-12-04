---
title: Abstract Factory Pattern
order: 1018
difficulty: Intermediate
tags: [lld, cpp, design-patterns, creational, abstract-factory]
subsection: "LLD - Creational Design Patterns"
---

# Creational Pattern: Abstract Factory

**Abstract Factory** provides an interface for creating **families of related or dependent objects** without specifying their concrete classes, ensuring products from the same family are used together consistently.

In simple words:
Instead of creating one standalone object, create a **matched set of compatible objects** (like a whole Light UI theme or a whole Dark UI theme) from one factory.

---

### 1. Real-Life Example: Light Theme vs. Dark Theme UI Kit

Suppose a design system has two kinds of widgets—**Button** and **Checkbox**—and two visual themes—**Light** and **Dark**:
- A **Light Theme** needs a `LightButton` + `LightCheckbox`.
- A **Dark Theme** needs a `DarkButton` + `DarkCheckbox`.

Mixing a `DarkButton` with a `LightCheckbox` would look inconsistent. An `UiThemeFactory` produces an entire matching family of components so the screen stays visually coherent.

---

### 2. How Abstract Factory Works in C++

Let's implement `Button` and `Checkbox` abstract products paired with `LightThemeFactory` and `DarkThemeFactory`.

```cpp
#include <iostream>
#include <memory>
using namespace std;

// Abstract Products
class Button {
public:
    virtual void paint() const = 0;
    virtual ~Button() = default;
};

class Checkbox {
public:
    virtual void paint() const = 0;
    virtual ~Checkbox() = default;
};

// Family 1: Light Theme
class LightButton : public Button {
public:
    void paint() const override { cout << "[LightButton] Bright surface button\n"; }
};

class LightCheckbox : public Checkbox {
public:
    void paint() const override { cout << "[LightCheckbox] Light border checkbox\n"; }
};

// Family 2: Dark Theme
class DarkButton : public Button {
public:
    void paint() const override { cout << "[DarkButton] Dark slate button\n"; }
};

class DarkCheckbox : public Checkbox {
public:
    void paint() const override { cout << "[DarkCheckbox] Neon accent checkbox\n"; }
};

// Abstract Factory
class UiThemeFactory {
public:
    virtual unique_ptr<Button> createButton() const = 0;
    virtual unique_ptr<Checkbox> createCheckbox() const = 0;
    virtual ~UiThemeFactory() = default;
};

class LightThemeFactory : public UiThemeFactory {
public:
    unique_ptr<Button> createButton() const override { return make_unique<LightButton>(); }
    unique_ptr<Checkbox> createCheckbox() const override { return make_unique<LightCheckbox>(); }
};

class DarkThemeFactory : public UiThemeFactory {
public:
    unique_ptr<Button> createButton() const override { return make_unique<DarkButton>(); }
    unique_ptr<Checkbox> createCheckbox() const override { return make_unique<DarkCheckbox>(); }
};

void renderScreen(const UiThemeFactory& factory) {
    auto btn = factory.createButton();
    auto chk = factory.createCheckbox();
    btn->paint();
    chk->paint();
}

int main() {
    LightThemeFactory light;
    DarkThemeFactory dark;

    renderScreen(light);
    cout << "\n";
    renderScreen(dark);

    return 0;
}
```

**Output:**
```text
[LightButton] Bright surface button
[LightCheckbox] Light border checkbox

[DarkButton] Dark slate button
[DarkCheckbox] Neon accent checkbox
```

---

### 3. Understand the Important Parts

#### A. Factory Method vs. Abstract Factory
- **Factory Method** focuses on **one** product type (often with a shared creator workflow).
- **Abstract Factory** exposes **multiple creation methods** (`createButton()`, `createCheckbox()`) to produce a **family of related products** that belong together.

#### B. Adding a New Family vs. Adding a New Product Type
Adding a new family (e.g., `HighContrastFactory`) is easy—just add a new concrete factory and matching products. Adding a *new product type* (e.g., `createSlider()`) requires updating the `UiThemeFactory` interface and every concrete factory.

---

### 4. What Happens Internally?

```text
renderScreen(const UiThemeFactory& factory)
  ├── factory.createButton()   ──► LightButton   (if LightThemeFactory)
  └── factory.createCheckbox() ──► LightCheckbox (guaranteed same theme family)
```

---

### 5. Factory Method vs. Abstract Factory

| Dimension | Factory Method | Abstract Factory |
| :--- | :--- | :--- |
| **Scope** | Single product type | Family of multiple related product types |
| **Factory Interface** | Typically one factory method (`createX()`) | Multiple factory methods (`createX()`, `createY()`) |
| **Key Guarantee** | Subclass picks the concrete product | All created products come from a consistent family |

---

### 6. Interview Answer

> *"Abstract Factory provides an interface for creating families of related objects without binding client code to concrete classes—ensuring compatible components are created together, such as matching buttons and checkboxes for a Light or Dark UI theme. Unlike Factory Method, which centers on creating one product type, Abstract Factory groups creation methods for an entire product family."*

**The Key Idea:** Use Abstract Factory when multiple related objects must be created together as a compatible family.
