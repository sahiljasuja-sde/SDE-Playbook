---
title: Command Pattern
order: 1028
difficulty: Beginner
tags: [lld, cpp, design-patterns, behavioral, command, undo-redo, queue]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Pattern: Command

**Command** encapsulates a request—including the target receiver and any arguments—as a **first-class object** exposing `execute()` (and optionally `undo()`), decoupling the invoker that triggers actions from the receiver that performs them.

In simple words:
Turn a method call into a standalone object so you can **queue it, log/audit it, schedule it, or undo it** later.

---

### 1. Real-Life Example: Text Editor / Smart Home Macro with Undo

Imagine a text buffer or smart-home controller:
- Instead of calling `buffer.appendText("Hello")` directly from a toolbar button or shortcut key, you create an `AppendTextCommand(buffer, "Hello")`.
- Because each command object knows how to both `execute()` and `undo()`, clicking **Undo** pops the last command from a history stack and reverses its exact edit.

---

### 2. How Command Works in C++

Let's implement a `TextDocument` receiver, `AppendCommand` implementing `Command` (`execute()` and `undo()`), and an `EditorInvoker` maintaining an undo history stack.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>
using namespace std;

// Receiver
class TextDocument {
private:
    string content;

public:
    void append(const string& text) {
        content += text;
    }

    void removeSuffix(size_t count) {
        if (count >= content.size()) {
            content.clear();
        } else {
            content.erase(content.size() - count);
        }
    }

    const string& getContent() const { return content; }
};

// Command Interface
class Command {
public:
    virtual void execute() = 0;
    virtual void undo() = 0;
    virtual ~Command() = default;
};

class AppendCommand : public Command {
private:
    TextDocument& doc;
    string addedText;

public:
    AppendCommand(TextDocument& target, string text)
        : doc(target), addedText(move(text)) {}

    void execute() override {
        doc.append(addedText);
    }

    void undo() override {
        doc.removeSuffix(addedText.size());
    }
};

// Invoker managing execution and undo stack
class EditorInvoker {
private:
    vector<unique_ptr<Command>> history;

public:
    void runCommand(unique_ptr<Command> cmd) {
        cmd->execute();
        history.push_back(move(cmd));
    }

    void undoLast() {
        if (history.empty()) {
            cout << "[Invoker] Nothing to undo.\n";
            return;
        }
        history.back()->undo();
        history.pop_back();
    }
};

int main() {
    TextDocument doc;
    EditorInvoker editor;

    editor.runCommand(make_unique<AppendCommand>(doc, "Hello"));
    editor.runCommand(make_unique<AppendCommand>(doc, ", Sahil!"));
    cout << "After 2 appends: '" << doc.getContent() << "'\n";

    editor.undoLast();
    cout << "After 1 undo:    '" << doc.getContent() << "'\n";

    return 0;
}
```

**Output:**
```text
After 2 appends: 'Hello, Sahil!'
After 1 undo:    'Hello'
```

---

### 3. Understand the Important Parts

#### A. Decoupling Invoker from Receiver
The `EditorInvoker` only knows the `Command` interface—it never needs to know whether a command appends text, toggles a flag, or submits a job.

#### B. Undo Requires Capturing Reversal State
To support `undo()`, a command must store enough context (such as `addedText.size()` or prior state) so reversing it leaves the receiver consistent.

---

### 4. What Happens Internally?

```text
EditorInvoker::runCommand(AppendCommand(", Sahil!"))
  ├── cmd->execute() ──► TextDocument::append(", Sahil!")
  └── pushes onto `history` stack

EditorInvoker::undoLast()
  ├── pops top command from `history`
  └── cmd->undo()    ──► TextDocument::removeSuffix(8)
```

---

### 5. Common Use Cases of Command

| Capability | How Command Enables It |
| :--- | :--- |
| **Undo / Redo** | Store executed commands on a stack and call `undo()` / re-run `execute()` |
| **Task / Job Queue** | Enqueue `unique_ptr<Command>` items for worker threads to execute later |
| **Audit / Replay** | Log command sequences for diagnostics or deterministic replay |

---

### 6. Interview Answer

> *"The Command pattern wraps a request and its parameters/receiver into an object with `execute()`—and optionally `undo()`—decoupling the invoker from the underlying receiver. It is the go-to pattern whenever you need undo/redo stacks, queued/deferred jobs, macros, or action auditing."*

**The Key Idea:** Represent an operation as an object so you can queue it, log it, or undo it cleanly.
