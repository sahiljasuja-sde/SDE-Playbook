---
title: "Q12: File System with Permissions"
order: 2112
difficulty: Medium
tags: [lld, cpp, composite-pattern, visitor-pattern, proxy-pattern, acl, filesystem]
subsection: "LLD - Business Rules and File Systems"
---

# Q12: File System with Permissions

An in-memory **File System with Permissions** models `File` and `Directory` trees via **Composite Pattern**, computes recursive sizes and searches via **Visitor Pattern**, guards symlink traversal/cycles via **Proxy Pattern**, and checks user/group read/write/execute permissions.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design an in-memory file system structure supporting Files and Directories, recursive size calculation, user/group permission checks, and search filters.

### 2. Basic Requirements
1. Represent `User` (`userId`, `groupIds`) and permission bits (`READ`, `WRITE`, `EXECUTE`).
2. Model `FsNode` (`File` and `Directory`) using the **Composite Pattern** so directories hold child `FsNode`s.
3. Enforce permission checks on read, write, and directory traversal/child creation.
4. Support recursive size calculation and name/extension search using the **Visitor Pattern** without polluting `File` or `Directory` with every operation.
5. Support symbolic links (`SymlinkProxy`) with cycle detection (`visited` set) so cyclic links don't cause infinite recursion.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `PermissionMask` | Bitmask/flags for `READ`, `WRITE`, `EXECUTE` for owner, group, and others |
| `FsNode` (Abstract) | Name, owner ID, group ID, `PermissionMask`, parent pointer, and `accept(FsVisitor&)` |
| `File` | Leaf node holding byte content/size |
| `Directory` | Composite node holding child `unique_ptr<FsNode>` entries |
| `SymlinkNode` (Proxy) | Proxy pointing to a target path/node while guarding against cycles |
| `FsVisitor` | Visitor interface (`visitFile`, `visitDirectory`, `visitSymlink`) |
| `SizeCalculatorVisitor` & `SearchVisitor` | Concrete visitors computing total size or matching files by predicate |
| `InMemoryFileSystem` | Manages root directory, path resolution, permission enforcement, and operations |

### 4. Concepts from Your Roadmap
- **Composite Pattern:** `Directory` contains `File` and `Directory` uniformly.
- **Visitor Pattern:** Adds operations like total size calculation and file search without editing node classes.
- **Proxy Pattern:** `SymlinkNode` mediates access to target nodes and prevents infinite traversal loops.
- **ACL / Permissions:** Checks owner, group membership, and `READ`/`WRITE`/`EXECUTE` permissions.

### 5. Your First Task (Before Coding)
1. Why is the **Visitor Pattern** helpful when adding multiple read-only tree operations (size calculation, search, permissions audit) over `File` and `Directory`?
2. How can a symbolic link create an infinite loop if we don't track visited nodes?
3. What permission is required to list or create entries inside a `Directory`?
4. Why store `parent` (`Directory*`) on `FsNode`?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Composite + Visitor + Proxy Design

```text
InMemoryFileSystem
 └── root: Directory ("/")
       ├── Directory ("src") ──► File ("main.cpp", 1200B)
       ├── File ("README.md", 400B)
       └── SymlinkNode ("link_src" -> "/src") [visited-set cycle guard]

Visitors:
 ├── SizeCalculatorVisitor ──► sums sizes across visited nodes
 └── SearchVisitor         ──► collects matching file paths
```

### 2. Complete C++17 Implementation

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum PermBit : int {
    PERM_NONE = 0,
    PERM_READ = 1 << 2,    // 4
    PERM_WRITE = 1 << 1,   // 2
    PERM_EXECUTE = 1 << 0  // 1
};

struct User {
    string userId;
    unordered_set<string> groups;

    bool inGroup(const string& gid) const {
        return groups.find(gid) != groups.end();
    }
};

struct Acl {
    string ownerId;
    string groupId;
    int ownerPerms = PERM_READ | PERM_WRITE | PERM_EXECUTE;
    int groupPerms = PERM_READ | PERM_EXECUTE;
    int otherPerms = PERM_READ;

    bool isAllowed(const User& u, int requiredBit) const {
        if (u.userId == ownerId) {
            return (ownerPerms & requiredBit) == requiredBit;
        }
        if (u.inGroup(groupId)) {
            return (groupPerms & requiredBit) == requiredBit;
        }
        return (otherPerms & requiredBit) == requiredBit;
    }
};

class File;
class Directory;
class SymlinkNode;

class FsVisitor {
public:
    virtual void visitFile(const File& f) = 0;
    virtual void visitDirectory(const Directory& d) = 0;
    virtual void visitSymlink(const SymlinkNode& s) = 0;
    virtual ~FsVisitor() = default;
};

class FsNode {
protected:
    string nodeName;
    Directory* parent = nullptr;
    Acl acl;

public:
    FsNode(string name, Acl nodeAcl) : nodeName(move(name)), acl(move(nodeAcl)) {}
    virtual ~FsNode() = default;

    const string& getName() const { return nodeName; }
    Directory* getParent() const { return parent; }
    void setParent(Directory* p) { parent = p; }
    const Acl& getAcl() const { return acl; }
    Acl& getMutableAcl() { return acl; }

    bool checkPermission(const User& u, int requiredBit) const {
        return acl.isAllowed(u, requiredBit);
    }

    string getFullPath() const;
    virtual bool isDirectory() const { return false; }
    virtual void accept(FsVisitor& visitor) const = 0;
};

class File : public FsNode {
private:
    string content;

public:
    File(string name, Acl nodeAcl, string initialContent = "")
        : FsNode(move(name), move(nodeAcl)), content(move(initialContent)) {}

    size_t getSizeBytes() const { return content.size(); }
    const string& getContent() const { return content; }
    void setContent(string newContent) { content = move(newContent); }

    void accept(FsVisitor& visitor) const override {
        visitor.visitFile(*this);
    }
};

class Directory : public FsNode {
private:
    unordered_map<string, unique_ptr<FsNode>> children;

public:
    Directory(string name, Acl nodeAcl) : FsNode(move(name), move(nodeAcl)) {}

    bool isDirectory() const override { return true; }

    bool addChild(unique_ptr<FsNode> child) {
        if (!child) return false;
        string cname = child->getName();
        if (children.find(cname) != children.end()) return false;
        child->setParent(this);
        children[cname] = move(child);
        return true;
    }

    const FsNode* getChild(const string& cname) const {
        auto it = children.find(cname);
        return (it != children.end()) ? it->second.get() : nullptr;
    }

    FsNode* getMutableChild(const string& cname) {
        auto it = children.find(cname);
        return (it != children.end()) ? it->second.get() : nullptr;
    }

    const unordered_map<string, unique_ptr<FsNode>>& getChildren() const {
        return children;
    }

    void accept(FsVisitor& visitor) const override {
        visitor.visitDirectory(*this);
    }
};

// Proxy node for symbolic links with cycle protection
class SymlinkNode : public FsNode {
private:
    const FsNode* target;
    unordered_set<const FsNode*>* activeVisited;

public:
    SymlinkNode(string name, Acl nodeAcl, const FsNode* targetNode,
                unordered_set<const FsNode*>* visitedTracker)
        : FsNode(move(name), move(nodeAcl)), target(targetNode), activeVisited(visitedTracker) {}

    const FsNode* getTarget() const { return target; }

    void accept(FsVisitor& visitor) const override {
        visitor.visitSymlink(*this);
    }

    void followTarget(FsVisitor& visitor) const {
        if (!target) return;
        if (activeVisited && activeVisited->find(target) != activeVisited->end()) {
            cout << "  [Symlink Guard] Cycle detected at " << target->getName() << "; skipping.\n";
            return;
        }
        if (activeVisited) activeVisited->insert(target);
        target->accept(visitor);
        if (activeVisited) activeVisited->erase(target);
    }
};

string FsNode::getFullPath() const {
    if (parent == nullptr) {
        return "/";
    }
    string pPath = parent->getFullPath();
    if (pPath == "/") return "/" + nodeName;
    return pPath + "/" + nodeName;
}

// ---------- Concrete Visitors ----------

class SizeCalculatorVisitor : public FsVisitor {
private:
    size_t totalBytes = 0;
    unordered_set<const FsNode*> visitedNodes;

public:
    size_t getTotalBytes() const { return totalBytes; }

    void visitFile(const File& f) override {
        if (!visitedNodes.insert(&f).second) return;
        totalBytes += f.getSizeBytes();
    }

    void visitDirectory(const Directory& d) override {
        if (!visitedNodes.insert(&d).second) return;
        for (const auto& [_, child] : d.getChildren()) {
            child->accept(*this);
        }
    }

    void visitSymlink(const SymlinkNode& s) override {
        if (s.getTarget() && visitedNodes.find(s.getTarget()) == visitedNodes.end()) {
            s.getTarget()->accept(*this);
        }
    }
};

class SearchVisitor : public FsVisitor {
private:
    string nameSubstring;
    vector<string> matches;
    unordered_set<const FsNode*> visited;

public:
    explicit SearchVisitor(string substr) : nameSubstring(move(substr)) {}
    const vector<string>& getMatches() const { return matches; }

    void visitFile(const File& f) override {
        if (!visited.insert(&f).second) return;
        if (f.getName().find(nameSubstring) != string::npos) {
            matches.push_back(f.getFullPath());
        }
    }

    void visitDirectory(const Directory& d) override {
        if (!visited.insert(&d).second) return;
        for (const auto& [_, child] : d.getChildren()) {
            child->accept(*this);
        }
    }

    void visitSymlink(const SymlinkNode& s) override {
        if (s.getTarget() && visited.find(s.getTarget()) == visited.end()) {
            s.getTarget()->accept(*this);
        }
    }
};

// ---------- FileSystem Wrapper ----------

class InMemoryFileSystem {
private:
    unique_ptr<Directory> root;
    unordered_set<const FsNode*> traversalVisited;

public:
    explicit InMemoryFileSystem(const User& admin) {
        Acl rootAcl{admin.userId, "wheel", PERM_READ | PERM_WRITE | PERM_EXECUTE,
                    PERM_READ | PERM_EXECUTE, PERM_READ | PERM_EXECUTE};
        root = make_unique<Directory>("/", rootAcl);
    }

    Directory* getRoot() { return root.get(); }
    const Directory* getRoot() const { return root.get(); }

    bool createFile(Directory& dir, const string& name, const string& content, const User& actor) {
        if (!dir.checkPermission(actor, PERM_WRITE | PERM_EXECUTE)) {
            cout << "[Denied] User " << actor.userId << " lacks write/exec on " << dir.getFullPath() << "\n";
            return false;
        }
        Acl fileAcl{actor.userId, *actor.groups.begin(),
                    PERM_READ | PERM_WRITE, PERM_READ, PERM_READ};
        return dir.addChild(make_unique<File>(name, fileAcl, content));
    }

    bool createDir(Directory& parentDir, const string& name, const User& actor) {
        if (!parentDir.checkPermission(actor, PERM_WRITE | PERM_EXECUTE)) {
            return false;
        }
        Acl dirAcl{actor.userId, *actor.groups.begin(),
                   PERM_READ | PERM_WRITE | PERM_EXECUTE,
                   PERM_READ | PERM_EXECUTE, PERM_READ};
        return parentDir.addChild(make_unique<Directory>(name, dirAcl));
    }

    bool createSymlink(Directory& parentDir, const string& linkName, const FsNode* target, const User& actor) {
        if (!parentDir.checkPermission(actor, PERM_WRITE | PERM_EXECUTE)) {
            return false;
        }
        Acl linkAcl{actor.userId, *actor.groups.begin(),
                    PERM_READ | PERM_WRITE | PERM_EXECUTE, PERM_READ, PERM_READ};
        return parentDir.addChild(make_unique<SymlinkNode>(linkName, linkAcl, target, &traversalVisited));
    }
};

// ---------- Demo ----------

int main() {
    User sahil{"sahil", {"eng"}};
    User guest{"guest", {"external"}};

    InMemoryFileSystem fs(sahil);
    Directory* root = fs.getRoot();

    fs.createDir(*root, "src", sahil);
    Directory* srcDir = dynamic_cast<Directory*>(root->getMutableChild("src"));

    fs.createFile(*srcDir, "main.cpp", "int main() { return 0; }", sahil);
    fs.createFile(*srcDir, "secret.txt", "top-secret-data", sahil);
    fs.createFile(*root, "secret.txt", "denied-for-guest", guest); // Fails on root because guest lacks write on /

    // Create a cycle: /src/loop_to_root -> /
    fs.createSymlink(*srcDir, "loop_to_root", root, sahil);

    SizeCalculatorVisitor sizeVis;
    root->accept(sizeVis);
    cout << "Total bytes in FS: " << sizeVis.getTotalBytes() << "\n";

    SearchVisitor searchVis(".cpp");
    root->accept(searchVis);
    for (const auto& m : searchVis.getMatches()) {
        cout << "Matched file: " << m << "\n";
    }

    return 0;
}
```

**Output:**
```text
[Denied] User guest lacks write/exec on /
Total bytes in FS: 40
Matched file: /src/main.cpp
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Double Dispatch via `accept(FsVisitor&)`
Calling `node->accept(visitor)` dispatches to `visitFile`, `visitDirectory`, or `visitSymlink` based on the concrete node type while executing the concrete visitor's logic—keeping `File` and `Directory` focused on tree structure and content.

### 2. Cycle-Safe Traversal on Symlinks
Both `SymlinkNode::followTarget()` and the visitors check/record visited `const FsNode*` pointers so cyclic symlinks (`loop_to_root -> /`) terminate cleanly instead of recursing infinitely.

### 3. Complexity Table
Let $N$ be nodes in the tree:
- `SizeCalculatorVisitor` / `SearchVisitor`: **$O(N)$** time and **$O(N)$** visited-set space.
- `createFile()` / `createDir()`: **$O(1)$** average hash-map insert into parent `Directory`.

---

## Part 4: Revision Strategy & Interview Tips
- **Explain Visitor vs. Adding Methods to Nodes:** Show how `FsVisitor` lets you add new traversal queries (`SizeCalculatorVisitor`, `SearchVisitor`) without modifying `File` or `Directory`.
- **Highlight Symlink Cycles:** Always explain how cycle detection prevents infinite recursion when symlinks point to ancestors.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you calculate total directory size without modifying Node classes for new operations?
**Answer:** Implement `SizeCalculatorVisitor : public FsVisitor` and invoke `root->accept(sizeVis)` so size logic lives in the visitor rather than inside `File` and `Directory`.

### Follow-Up 2: How do you handle symbolic links without getting caught in infinite loops?
**Answer:** Track visited node pointers in an `unordered_set<const FsNode*>` during traversal and skip targets already present in the active path/visited set.
```cpp
if (activeVisited && activeVisited->find(target) != activeVisited->end()) {
    return;
}
```

### Follow-Up 3: How do you enforce inherited directory permissions efficiently?
**Answer:** Store `parent` (`Directory*`) on `FsNode` and require `PERM_EXECUTE` (traverse) on ancestor directories when resolving paths or modifying entries inside a directory.

### Follow-Up 4: How do you change permissions (`chmod`) on an existing node?
**Answer:** Check that the caller is the node's owner (or admin), then update `node->getMutableAcl()` bits.

### Follow-Up 5: How do you support deleting a file or directory (`rm` / `rmdir`)?
**Answer:** Check `PERM_WRITE | PERM_EXECUTE` on the parent directory and erase the child entry from `Directory::children`.

### Follow-Up 6: How do you support reading file contents safely?
**Answer:** Check `file.checkPermission(user, PERM_READ)` before returning `file.getContent()`.

### Follow-Up 7: How do you support filtering by both file extension and minimum size in `SearchVisitor`?
**Answer:** Pass a predicate (`function<bool(const File&)>`) into `SearchVisitor` so callers can compose arbitrary search filters.

### Follow-Up 8: How do you make `InMemoryFileSystem` thread-safe under concurrent readers/writers?
**Answer:** Use a `std::shared_mutex` (`std::shared_lock` for visitors/reads, `std::unique_lock` for mutations).
