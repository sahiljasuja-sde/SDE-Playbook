---
title: Composite, Proxy, Bridge, and Flyweight
order: 1024
difficulty: Intermediate
tags: [lld, cpp, design-patterns, structural, composite, proxy, bridge, flyweight]
subsection: "LLD - Structural Design Patterns"
---

# Structural Patterns: Composite, Proxy, Bridge, and Flyweight

Beyond Adapter, Decorator, and Facade, four structural patterns solve distinct layout, access, abstraction-vs-implementation, and memory-sharing problems:
- **Composite:** Treat individual leaf objects and tree containers uniformly through a common component interface.
- **Proxy:** Place a surrogate/placeholder object with the *same interface* in front of a real object to control access, lazy-load expensive resources, cache results, or log calls.
- **Bridge:** Decouple an **abstraction hierarchy** from an **implementation hierarchy** so both can vary independently along orthogonal dimensions.
- **Flyweight:** Share immutable **intrinsic state** across many fine-grained objects to save memory, passing varying **extrinsic state** at call time.

In simple words:
- **Composite:** Files and folders share one `size()` / `print()` interface.
- **Proxy:** A stand-in controls *when* or *whether* the real object is reached.
- **Bridge:** Two axes (`Shape` $\times$ `Renderer`) vary independently instead of multiplying subclasses.
- **Flyweight:** Shared intrinsic glyph/style data avoids duplicating thousands of identical records.

---

### 1. Real-Life Examples Across All Four Patterns

- **Composite:** A file system where a `File` has a size and a `Folder` contains `File`s and nested `Folder`s—calling `getSize()` works identically on both.
- **Proxy:** A `LazyImageProxy` that holds a filename and loads the heavy high-resolution image from disk only when `display()` is actually called.
- **Bridge:** `Circle` and `Square` (shapes) paired with `VectorRenderer` and `RasterRenderer` (rendering backends) so adding a shape or a renderer doesn't require $N \times M$ classes.
- **Flyweight:** Rendering 50,000 characters in a document editor where font family/weight/size (intrinsic) are shared and `(x, y)` coordinates (extrinsic) are passed during draw.

---

### 2. How Composite, Proxy, Bridge, and Flyweight Work in C++

Let's showcase concise, working C++ examples for **Composite** and **Proxy** first, followed by **Bridge** and **Flyweight**.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

// 1. COMPOSITE: File (Leaf) and Folder (Composite)
class FsNode {
public:
    virtual int getSizeKb() const = 0;
    virtual ~FsNode() = default;
};

class FileLeaf : public FsNode {
private:
    string name;
    int sizeKb;

public:
    FileLeaf(string n, int kb) : name(move(n)), sizeKb(kb) {}
    int getSizeKb() const override { return sizeKb; }
};

class FolderComposite : public FsNode {
private:
    string name;
    vector<unique_ptr<FsNode>> children;

public:
    explicit FolderComposite(string n) : name(move(n)) {}

    void add(unique_ptr<FsNode> child) {
        children.push_back(move(child));
    }

    int getSizeKb() const override {
        int total = 0;
        for (const auto& c : children) {
            total += c->getSizeKb();
        }
        return total;
    }
};

// 2. PROXY: Virtual/Lazy Proxy for an expensive Image resource
class Image {
public:
    virtual void render() = 0;
    virtual ~Image() = default;
};

class HeavyImage : public Image {
private:
    string path;

public:
    explicit HeavyImage(string filePath) : path(move(filePath)) {
        cout << "[HeavyImage] Loaded high-res asset from disk: " << path << "\n";
    }

    void render() override {
        cout << "[HeavyImage] Rendering: " << path << "\n";
    }
};

class LazyImageProxy : public Image {
private:
    string path;
    unique_ptr<HeavyImage> realImage;

public:
    explicit LazyImageProxy(string filePath) : path(move(filePath)) {}

    void render() override {
        if (!realImage) {
            realImage = make_unique<HeavyImage>(path);
        }
        realImage->render();
    }
};

// 3. BRIDGE: Shape abstraction decoupled from Renderer implementation
class Renderer {
public:
    virtual void drawCircle(double radius) const = 0;
    virtual ~Renderer() = default;
};

class VectorRenderer : public Renderer {
public:
    void drawCircle(double radius) const override {
        cout << "[VectorRenderer] Drawing circle r=" << radius << "\n";
    }
};

class Shape {
protected:
    const Renderer& renderer;

public:
    explicit Shape(const Renderer& r) : renderer(r) {}
    virtual void draw() const = 0;
    virtual ~Shape() = default;
};

class CircleShape : public Shape {
private:
    double radius;

public:
    CircleShape(const Renderer& r, double rad) : Shape(r), radius(rad) {}
    void draw() const override { renderer.drawCircle(radius); }
};

// 4. FLYWEIGHT: Shared intrinsic style across many extrinsic placements
class GlyphStyle {
public:
    string font;
    int size;
    GlyphStyle(string f, int s) : font(move(f)), size(s) {}
};

class StyleFactory {
private:
    unordered_map<string, shared_ptr<GlyphStyle>> pool;

public:
    shared_ptr<GlyphStyle> getStyle(const string& font, int size) {
        string key = font + "#" + to_string(size);
        auto it = pool.find(key);
        if (it == pool.end()) {
            pool[key] = make_shared<GlyphStyle>(font, size);
        }
        return pool[key];
    }
};

int main() {
    // Composite
    auto root = make_unique<FolderComposite>("src");
    root->add(make_unique<FileLeaf>("main.cpp", 24));
    auto sub = make_unique<FolderComposite>("lld");
    sub->add(make_unique<FileLeaf>("01-oop.md", 12));
    root->add(move(sub));
    cout << "Composite total size: " << root->getSizeKb() << " KB\n";

    // Proxy (not loaded until render() is called)
    LazyImageProxy proxy("hero_banner.png");
    cout << "Proxy created (disk load deferred)\n";
    proxy.render();

    // Bridge
    VectorRenderer vec;
    CircleShape circle(vec, 10.0);
    circle.draw();

    // Flyweight
    StyleFactory styles;
    auto s1 = styles.getStyle("JetBrains Mono", 14);
    auto s2 = styles.getStyle("JetBrains Mono", 14);
    cout << "Flyweight shared same style? " << (s1.get() == s2.get() ? "Yes" : "No") << "\n";

    return 0;
}
```

**Output:**
```text
Composite total size: 36 KB
Proxy created (disk load deferred)
[HeavyImage] Loaded high-res asset from disk: hero_banner.png
[HeavyImage] Rendering: hero_banner.png
[VectorRenderer] Drawing circle r=10
Flyweight shared same style? Yes
```

---

### 3. Understand the Important Parts

#### A. Proxy vs. Decorator (Intent Difference)
Both wrap an object with the same interface, but **Proxy** controls access/lifecycle (lazy loading, access checks, caching, remote stub) while **Decorator** adds new functional behavior/layers around the object.

#### B. Bridge vs. Strategy
**Bridge** separates two independent class hierarchies (e.g., `Shape` and `Renderer`) at structural/design time; **Strategy** swaps an algorithm dynamically inside a context class.

---

### 4. What Happens Internally?

```text
Composite:   Folder ──► [FileLeaf, Folder ──► [FileLeaf]]  (Uniform recursive traversal)
Proxy:       Caller ──► LazyImageProxy ──(on first use)──► HeavyImage
Bridge:      Shape (Hierarchy A) ──► Renderer (Hierarchy B)
Flyweight:   Many extrinsic callers ──► Shared immutable intrinsic Flyweight pool
```

---

### 5. Side-by-Side Comparison

| Pattern | Core Problem Solved | Key Structural Shape |
| :--- | :--- | :--- |
| **Composite** | Uniform handling of leaf and container trees | Component interface implemented by Leaf & Composite (which holds children) |
| **Proxy** | Controlled access / lazy init / caching / protection | Surrogate class matching target interface, guarding real object |
| **Bridge** | Combinatorial explosion of two varying dimensions | Abstraction holds a pointer/reference to Implementor |
| **Flyweight** | High memory cost from duplicated immutable state | Factory caches shared intrinsic objects; callers supply extrinsic state |

---

### 6. Interview Answer

> *"Composite models part-whole tree structures uniformly; Proxy places a stand-in in front of a real object to control access or defer expensive creation; Bridge decouples two independent hierarchies so they can vary without subclass explosion; and Flyweight shares immutable intrinsic state across many instances while passing varying extrinsic state at runtime."*

**The Key Idea:** Pick the structural pattern that matches your exact bottleneck—tree uniformity (Composite), access/lazy control (Proxy), orthogonal hierarchies (Bridge), or shared memory (Flyweight).
