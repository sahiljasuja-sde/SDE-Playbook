---
title: Design In-Memory File System
order: 68
subsection: Hash-Based Data Structures
difficulty: Hard
leetcode: https://leetcode.com/problems/design-in-memory-file-system/
tags: [dsa, cpp, hashing, trie, tree, design]
---

# LeetCode 588 — Design In-Memory File System

**LeetCode:** [Design In-Memory File System](https://leetcode.com/problems/design-in-memory-file-system/)

## Problem

Design an in-memory file system simulating:
- `vector<string> ls(string path)`: If `path` is a file, return `{fileName}`; if `path` is a directory, return all files and subdirectories inside it in **lexicographical order**.
- `void mkdir(string path)`: Create the directory path (creating any missing intermediate directories).
- `void addContentToFile(string filePath, string content)`: Create the file if it doesn't exist, or append `content` to its existing contents.
- `string readContentFromFile(string filePath)`: Return the file's contents.

**Example:**
```text
Input:  ls("/"), mkdir("/a/b/c"), addContentToFile("/a/b/c/d", "hello"), ls("/"), readContentFromFile("/a/b/c/d")
Output: {}, {"a"}, "hello"
```

---

## Optimal Approach: Unified Directory/File Trie with Sorted `std::map` Children

### 1. Core Intuition

Model both directories and files with a single `Node` struct:
- `map<string, unique_ptr<Node>> children`: maps child entry names to child nodes; using `std::map` keeps children **automatically sorted in lexicographical order** so `ls` requires zero extra sorting!
- `bool isFile = false`: distinguishes a file leaf from a directory node.
- `string content`: stores the file's text buffer.

Helper `traverse(path, createMissing)` splits `path` on `'/'` and walks down `children` from `root`.

### 2. Optimal C++ Solution

```cpp
#include <map>
#include <memory>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

class FileSystem {
    struct Node {
        bool isFile = false;
        string content;
        map<string, unique_ptr<Node>> children;
    };

    unique_ptr<Node> root;

    static vector<string> splitPath(const string& path) {
        vector<string> parts;
        stringstream ss(path);
        string token;
        while (getline(ss, token, '/')) {
            if (!token.empty()) {
                parts.push_back(token);
            }
        }
        return parts;
    }

    Node* navigate(const string& path) {
        Node* curr = root.get();
        for (const string& part : splitPath(path)) {
            auto& child = curr->children[part];
            if (!child) {
                child = make_unique<Node>();
            }
            curr = child.get();
        }
        return curr;
    }

public:
    FileSystem() : root(make_unique<Node>()) {}

    vector<string> ls(string path) {
        vector<string> parts = splitPath(path);
        Node* curr = root.get();
        for (const string& part : parts) {
            curr = curr->children.at(part).get();
        }

        if (curr->isFile) {
            return {parts.back()};
        }

        vector<string> entries;
        entries.reserve(curr->children.size());
        for (const auto& [name, _] : curr->children) {
            entries.push_back(name);
        }
        return entries;
    }

    void mkdir(string path) {
        navigate(path);
    }

    void addContentToFile(string filePath, string content) {
        Node* fileNode = navigate(filePath);
        fileNode->isFile = true;
        fileNode->content += content;
    }

    string readContentFromFile(string filePath) {
        Node* fileNode = navigate(filePath);
        return fileNode->content;
    }
};
```

### 3. Detailed Dry Run

- `ls("/")`: `parts = {}`, `root->isFile == false`, `root->children` empty $\rightarrow$ returns `{}`.
- `mkdir("/a/b/c")`: `navigate` creates `root -> "a" -> "b" -> "c"`.
- `addContentToFile("/a/b/c/d", "hello")`: `navigate` creates `"d"` under `"c"`, sets `isFile = true`, `content = "hello"`.
- `ls("/a/b/c/d")`: `curr->isFile == true` $\rightarrow$ returns `{"d"}`.
- `readContentFromFile("/a/b/c/d")`: returns `"hello"`.

### 4. Why This Works

Unifying directories and files into a single Trie node eliminates duplicate path-splitting logic, while `std::map` maintains lexicographical ordering incrementally at insertion time.

### 5. Important Edge Cases

- **Root path `"/"`:** `splitPath("/")` returns `{}` cleanly, navigating directly to `root`.
- **Appending to an existing file:** `fileNode->content += content` appends rather than overwriting.

## Complexity

| Metric | Complexity | Reason |
| :--- | :--- | :--- |
| **Time** | $O(L + K)$ | Where $L$ is path string length (`O(D log C)` tree traversal) and $K$ is directory entry count for `ls`. |
| **Space** | $O(T + M)$ | Where $T$ is total path-component nodes and $M$ is total stored file content length. |

> **Interview Pattern:** Hierarchical Path Trie (`map<string, unique_ptr<Node>>`). Use `std::map` instead of `unordered_map` inside Trie directory nodes whenever directory listings must be returned in sorted order.
