---
title: "Class Relationships Reference"
order: 1009
difficulty: Beginner
tags: [lld, cpp, class-relationships, ownership, uml]
subsection: "LLD - Class Relationships and UML"
---

# Class Relationships Reference

Relationships describe how objects know about, use, or own one another. In C++, make lifetime and ownership explicit instead of relying on UML labels alone.

## Relationship types

| Relationship | Meaning | Common C++ expression |
| --- | --- | --- |
| Dependency | One operation temporarily uses another type | Parameter, local variable, or helper call |
| Association | Objects keep a peer link; ownership is not implied | Reference, pointer, or stable identifier |
| Aggregation | A whole refers to parts that may live independently | Non-owning reference or shared ownership with a clear policy |
| Composition | The whole owns parts whose lifetime follows its own | Value member or `std::unique_ptr` |

Aggregation is a UML modeling convention, not a C++ smart-pointer type. Use `std::shared_ptr` only when shared lifetime ownership is truly required; a reference or identifier may be more accurate.

## C++ example

```cpp
#include <memory>
#include <string>
#include <utility>
#include <vector>

struct Chapter {
    std::string title;
};

struct Track {
    std::string title;
};

class Printer {
public:
    void print(const std::string&) const {}
};

class Book {
public:
    explicit Book(std::string title) : title_(std::move(title)) {}

    void addChapter(std::string title) {
        chapters_.push_back({std::move(title)});
    }

    void addBonusTrack(std::shared_ptr<Track> track) {
        bonusTracks_.push_back(std::move(track));
    }

    void printSummary(const Printer& printer) const {
        printer.print(title_);
    }

private:
    std::string title_;
    std::vector<Chapter> chapters_;                 // Composition
    std::vector<std::shared_ptr<Track>> bonusTracks_; // Shared lifetime
};
```

`Book` owns its chapters by value. Bonus tracks use shared ownership in this example because the same track may be referenced elsewhere; if that is not a real requirement, use a non-owning reference or ID instead. `Printer` is only a dependency of the call and is not stored.

## Choosing a relationship

Ask:

1. Does this object need to retain a link after the current operation? If not, use a dependency.
2. Should the part remain valid when the whole is destroyed? If not, use composition.
3. Can multiple owners independently extend the part's lifetime? If yes, define shared ownership deliberately.
4. Is identity enough to find the other object? An ID can avoid hidden ownership and coupling.

Use multiplicities in diagrams to make cardinality clear (`1`, `0..1`, `1..*`, `*`). Then verify that the chosen representation enforces the intended lifecycle.

