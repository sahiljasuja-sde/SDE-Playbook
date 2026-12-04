---
title: Graph Algorithms — Complete Guide
order: 1801
subsection: Graph Algorithms Reference
tags: [dsa, graphs, algorithms]
---

# Graph Algorithms – Complete Explanation with Examples & C++ Code

Graphs model relationships and networks—dependencies, city grids, routers, social connections, and shortest paths. Mastering the core graph algorithms means recognizing **what invariant each algorithm preserves** and **when it breaks**.

---

## 1. Breadth-First Search (BFS)

### What is BFS?
**Breadth-First Search (BFS)** traverses a graph **level by level**, visiting all immediate neighbors of a node before moving to nodes one step further away. Think of ripples spreading outward from a stone dropped in water.

* **Data Structure:** FIFO Queue (`std::queue`) and a `visited` tracker (or distance array).
* **Why FIFO?** Nodes discovered earlier belong to shallower levels and must expand before deeper nodes.
* **Golden Rule:** Mark a node `visited` **when pushing** into the queue (not when popping) so it isn't enqueued multiple times along parallel paths.

### Step-by-Step Example & Dry Run
Consider an undirected graph with edges:
`0–1, 0–2, 1–3, 1–4, 2–5, 2–6` starting at node `0`:

* **Level 0:** `0`
* **Level 1:** `1, 2`
* **Level 2:** `3, 4, 5, 6`
* **Traversal Order:** `0 → 1 → 2 → 3 → 4 → 5 → 6`

**Dry Run:**
1. Start: `vis[0] = true`, `q = [0]`
2. Pop `0` → push `1, 2` (`vis[1]=vis[2]=true`), `q = [1, 2]`, output: `0`
3. Pop `1` → push `3, 4` (`vis[3]=vis[4]=true`), `q = [2, 3, 4]`, output: `0 1`
4. Pop `2` → push `5, 6` (`vis[5]=vis[6]=true`), `q = [3, 4, 5, 6]`, output: `0 1 2`
5. Pop `3, 4, 5, 6` (no unvisited neighbors) → output: `0 1 2 3 4 5 6`

### Key Application: Shortest Path in an Unweighted Graph
Because BFS expands in non-decreasing order of edge count from `start`, the **first time** BFS reaches node `v`, `dist[v] = dist[u] + 1` is guaranteed to be the minimum number of edges from `start`. *(Note: Standard BFS only guarantees shortest paths when all edge weights are equal/unweighted.)*

### Time & Space Complexity
* **Time:** $O(V + E)$ — each vertex is enqueued/dequeued at most once; each edge is scanned once (directed) or twice (undirected).
* **Space:** $O(V)$ — queue and `visited`/`dist` array.

### Complete C++ Code (Traversal + Unweighted Shortest Path)
```cpp
#include <iostream>
#include <vector>
#include <queue>
using namespace std;

void bfsTraversal(int start, const vector<vector<int>>& adj, int n) {
    vector<bool> visited(n, false);
    queue<int> q;

    visited[start] = true;
    q.push(start);

    while (!q.empty()) {
        int node = q.front();
        q.pop();
        cout << node << " ";

        for (int neighbour : adj[node]) {
            if (!visited[neighbour]) {
                visited[neighbour] = true;
                q.push(neighbour);
            }
        }
    }
    cout << "\n";
}

vector<int> bfsShortestDistances(int start, const vector<vector<int>>& adj, int n) {
    vector<int> dist(n, -1);
    queue<int> q;

    dist[start] = 0;
    q.push(start);

    while (!q.empty()) {
        int node = q.front();
        q.pop();

        for (int neighbour : adj[node]) {
            if (dist[neighbour] == -1) {
                dist[neighbour] = dist[node] + 1;
                q.push(neighbour);
            }
        }
    }
    return dist;
}

int main() {
    int n = 7;
    vector<vector<int>> adj(n);
    auto addUndirected = [&](int u, int v) {
        adj[u].push_back(v);
        adj[v].push_back(u);
    };

    addUndirected(0, 1); addUndirected(0, 2);
    addUndirected(1, 3); addUndirected(1, 4);
    addUndirected(2, 5); addUndirected(2, 6);

    bfsTraversal(0, adj, n);
    auto dist = bfsShortestDistances(0, adj, n);
    for (int i = 0; i < n; ++i) {
        cout << "dist(0 -> " << i << ") = " << dist[i] << "\n";
    }
    return 0;
}
```

---

## 2. Depth-First Search (DFS)

### What is DFS?
**Depth-First Search (DFS)** follows a single path as far as possible before backtracking to explore alternative branches. It uses the **call stack** (recursion) or an explicit `std::stack`.

* **When to choose DFS over BFS:** Connected components, cycle detection, topological ordering (post-order), tree/path exploration, and backtracking search.
* **Watch-out:** Very deep graphs ($10^5+$ vertices) can overflow the recursion call stack; use an explicit stack or iterative loop if needed.

### Example & Dry Run
On the same graph `0–1–3, 1–4, 0–2–5, 2–6` starting at `0`:
`0 → 1 → 3` (dead end, backtrack to `1`) `→ 4` (backtrack to `1`, then `0`) `→ 2 → 5` (backtrack to `2`) `→ 6` $\rightarrow$ Order: `0 1 3 4 2 5 6`.

### Time & Space Complexity
* **Time:** $O(V + E)$
* **Space:** $O(V)$ for recursion stack / `visited` set

### Complete C++ Code
```cpp
#include <iostream>
#include <vector>
using namespace std;

void dfsRec(int u, const vector<vector<int>>& adj, vector<bool>& visited, vector<int>& result) {
    visited[u] = true;
    result.push_back(u);

    for (int v : adj[u]) {
        if (!visited[v]) {
            dfsRec(v, adj, visited, result);
        }
    }
}

int main() {
    int n = 7;
    vector<vector<int>> adj(n);
    auto addUndirected = [&](int u, int v) {
        adj[u].push_back(v);
        adj[v].push_back(u);
    };
    addUndirected(0, 1); addUndirected(0, 2);
    addUndirected(1, 3); addUndirected(1, 4);
    addUndirected(2, 5); addUndirected(2, 6);

    vector<bool> visited(n, false);
    vector<int> result;
    dfsRec(0, adj, visited, result);

    for (int x : result) cout << x << " ";
    cout << "\n";
    return 0;
}
```

---

## 3. Topological Sort (Kahn's Algorithm & Cycle Detection)

### What is Topological Sort?
A **topological ordering** of a **Directed Acyclic Graph (DAG)** lists vertices such that for every directed edge $u \to v$, $u$ appears before $v$. **Kahn's Algorithm** tracks `indegree[v]` (number of incoming prerequisites) and repeatedly pops nodes with `indegree == 0` from a queue.

* **Cycle Detection:** If the number of popped nodes is `< n`, the graph has a directed cycle and no valid topological sort exists.

### Example & Dry Run
Courses `0..3` with `0 → 1`, `0 → 2`, `1 → 3`, `2 → 3`:
* Initial `indegree`: `[0, 1, 1, 2]` → queue: `[0]`
* Pop `0`: decrement `1` and `2` to `0` → queue: `[1, 2]`, order: `[0]`
* Pop `1`: decrement `3` to `1` → queue: `[2]`, order: `[0, 1]`
* Pop `2`: decrement `3` to `0` → queue: `[3]`, order: `[0, 1, 2]`
* Pop `3`: order: `[0, 1, 2, 3]`

### Time & Space Complexity
* **Time:** $O(V + E)$
* **Space:** $O(V + E)$

### Complete C++ Code
```cpp
#include <iostream>
#include <vector>
#include <queue>
using namespace std;

vector<int> topologicalSort(int n, const vector<pair<int, int>>& edges) {
    vector<vector<int>> adj(n);
    vector<int> indegree(n, 0);

    for (const auto& [u, v] : edges) { // u must happen before v
        adj[u].push_back(v);
        indegree[v]++;
    }

    queue<int> q;
    for (int i = 0; i < n; ++i) {
        if (indegree[i] == 0) q.push(i);
    }

    vector<int> topo;
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        topo.push_back(u);

        for (int v : adj[u]) {
            if (--indegree[v] == 0) {
                q.push(v);
            }
        }
    }

    if ((int)topo.size() != n) return {}; // Cycle present
    return topo;
}

int main() {
    vector<pair<int, int>> edges = {{0, 1}, {0, 2}, {1, 3}, {2, 3}};
    auto order = topologicalSort(4, edges);
    for (int x : order) cout << x << " ";
    cout << "\n";
    return 0;
}
```

---

## 4. Dijkstra's Shortest Path Algorithm

### What is Dijkstra's Algorithm?
Finds single-source shortest paths in a graph with **non-negative edge weights**. A min-priority-queue always extracts the unsettled vertex with the smallest tentative distance `d`. Because edge weights are $\ge 0$, once a vertex's shortest distance is settled, no later path can improve it.

* **Stale Entry Check:** Always write `if (d > dist[u]) continue;` after popping so outdated heap entries don't trigger redundant relaxations.

### Example & Dry Run
From `0`: `0→1 (w=2)`, `0→2 (w=5)`, `1→2 (w=1)`:
* Init: `dist = [0, INF, INF]`, `pq = {(0, 0)}`
* Pop `(0, 0)`: relax `1` to `2`, `2` to `5` → `pq = {(2, 1), (5, 2)}`
* Pop `(2, 1)`: relax `2` to `min(5, 2+1) = 3` → `pq = {(3, 2), (5, 2)}`
* Pop `(3, 2)`: `dist[2] = 3`; next `(5, 2)` has `5 > 3` → skipped.

### Time & Space Complexity
* **Time:** $O((V + E) \log V)$
* **Space:** $O(V + E)$

### Complete C++ Code
```cpp
#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;

vector<long long> dijkstraShortestPath(int n, const vector<vector<pair<int, int>>>& adj, int src) {
    const long long INF = numeric_limits<long long>::max();
    vector<long long> dist(n, INF);
    using P = pair<long long, int>;
    priority_queue<P, vector<P>, greater<P>> pq;

    dist[src] = 0;
    pq.push({0, src});

    while (!pq.empty()) {
        auto [d, u] = pq.top();
        pq.pop();

        if (d > dist[u]) continue;

        for (const auto& [v, w] : adj[u]) {
            if (dist[u] != INF && dist[v] > dist[u] + w) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}

int main() {
    int n = 3;
    vector<vector<pair<int, int>>> adj(n);
    adj[0].push_back({1, 2});
    adj[0].push_back({2, 5});
    adj[1].push_back({2, 1});

    auto dist = dijkstraShortestPath(n, adj, 0);
    for (int i = 0; i < n; ++i) {
        cout << "dist(0 -> " << i << ") = " << dist[i] << "\n";
    }
    return 0;
}
```

---

## 5. Bellman-Ford Algorithm

### What is Bellman-Ford?
Computes single-source shortest paths when **negative edge weights** exist (where Dijkstra can fail) and detects **negative cycles**. Any simple path has at most $V - 1$ edges, so relaxing all edges $V - 1$ times propagates all shortest paths; if a $V$-th pass still reduces any distance, a reachable negative cycle exists.

### Time & Space Complexity
* **Time:** $O(V \cdot E)$
* **Space:** $O(V)$

### Complete C++ Code
```cpp
#include <iostream>
#include <vector>
#include <limits>
using namespace std;

struct DirectedEdge { int u, v, w; };

pair<vector<long long>, bool> bellmanFord(int n, const vector<DirectedEdge>& edges, int src) {
    const long long INF = numeric_limits<long long>::max();
    vector<long long> dist(n, INF);
    dist[src] = 0;

    for (int i = 0; i < n - 1; ++i) {
        bool updated = false;
        for (const auto& e : edges) {
            if (dist[e.u] != INF && dist[e.v] > dist[e.u] + e.w) {
                dist[e.v] = dist[e.u] + e.w;
                updated = true;
            }
        }
        if (!updated) break;
    }

    bool negCycle = false;
    for (const auto& e : edges) {
        if (dist[e.u] != INF && dist[e.v] > dist[e.u] + e.w) {
            negCycle = true;
            break;
        }
    }
    return {dist, negCycle};
}
```

---

## 6. Floyd-Warshall Algorithm

### What is Floyd-Warshall?
Computes **all-pairs shortest paths** using 3 nested loops where `k` (the intermediate vertex allowed on paths from `i` to `j`) **must be the outermost loop**:
`dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])`.

### Time & Space Complexity
* **Time:** $O(V^3)$
* **Space:** $O(V^2)$

### Complete C++ Code
```cpp
#include <vector>
#include <algorithm>
using namespace std;

vector<vector<long long>> floydWarshallAllPairs(int n, const vector<vector<pair<int, int>>>& adj) {
    const long long INF = 1e15;
    vector<vector<long long>> dist(n, vector<long long>(n, INF));

    for (int i = 0; i < n; ++i) dist[i][i] = 0;
    for (int u = 0; u < n; ++u) {
        for (const auto& [v, w] : adj[u]) {
            dist[u][v] = min(dist[u][v], (long long)w);
        }
    }

    for (int k = 0; k < n; ++k) {
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < n; ++j) {
                if (dist[i][k] < INF && dist[k][j] < INF) {
                    dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j]);
                }
            }
        }
    }
    return dist;
}
```

---

## 7. Disjoint Set Union (Union-Find) & Kruskal's MST

### What are DSU & Kruskal's Algorithm?
* **DSU (Union-Find):** Maintains partition sets with `find(x)` (with **path compression**) and `unite(a, b)` (with **union by size/rank**) in $O(\alpha(N)) \approx O(1)$ amortized time. If `find(a) == find(b)` before merging, adding edge `(a, b)` forms a cycle.
* **Kruskal's MST:** Sort all edges by ascending weight and greedily add an edge whenever its endpoints are in different components, stopping once `n - 1` edges are chosen.

### Time & Space Complexity
* **DSU:** $O(\alpha(N))$ amortized per operation | $O(N)$ space
* **Kruskal's MST:** $O(E \log E)$ time | $O(V + E)$ space

### Complete C++ Code
```cpp
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

class DSU {
public:
    vector<int> parent, sz;
    DSU(int n) : parent(n), sz(n, 1) {
        for (int i = 0; i < n; ++i) parent[i] = i;
    }

    int find(int x) {
        if (parent[x] == x) return x;
        return parent[x] = find(parent[x]);
    }

    bool unite(int a, int b) {
        a = find(a);
        b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        parent[b] = a;
        sz[a] += sz[b];
        return true;
    }
};

struct WeightedEdge { int u, v, w; };

long long kruskalMST(int n, vector<WeightedEdge> edges) {
    sort(edges.begin(), edges.end(), [](const WeightedEdge& a, const WeightedEdge& b) {
        return a.w < b.w;
    });

    DSU dsu(n);
    long long mstCost = 0;
    int edgesUsed = 0;

    for (const auto& e : edges) {
        if (dsu.unite(e.u, e.v)) {
            mstCost += e.w;
            if (++edgesUsed == n - 1) return mstCost;
        }
    }
    return (n <= 1) ? 0 : -1;
}
```

---

## 8. Prim's MST, Tarjan's Bridges & Hierholzer's Eulerian Path

* **Prim's MST:** Uses a min-heap of `(weight, toNode)` starting from node `0`, growing the spanning tree by always picking the cheapest edge to an unvisited node ($O(E \log V)$).
* **Tarjan's Bridges:** Tracks `tin[u]` (discovery time) and `low[u]` (lowest discovery time reachable from `u`'s subtree via back-edges). Edge `(u, v)` is a bridge iff `low[v] > tin[u]` ($O(V + E)$).
* **Hierholzer's Algorithm:** Finds an Eulerian trail/circuit visiting every edge once; push nodes on post-order backtrack and reverse at the end ($O(E \log E)$ with `multiset`, or $O(V + E)$).

### Complete C++ Code
```cpp
#include <vector>
#include <queue>
#include <string>
#include <map>
#include <set>
#include <algorithm>
using namespace std;

// 1. Prim's MST
long long primMST(int n, const vector<vector<pair<int, int>>>& adj) {
    vector<bool> inMst(n, false);
    using P = pair<int, int>; // weight, node
    priority_queue<P, vector<P>, greater<P>> pq;
    pq.push({0, 0});

    long long cost = 0;
    int taken = 0;
    while (!pq.empty() && taken < n) {
        auto [w, u] = pq.top(); pq.pop();
        if (inMst[u]) continue;
        inMst[u] = true;
        cost += w;
        ++taken;
        for (const auto& [v, ew] : adj[u]) {
            if (!inMst[v]) pq.push({ew, v});
        }
    }
    return (taken == n) ? cost : -1;
}

// 2. Tarjan's Bridges
void findBridgesDfs(int u, int p, int& timer, const vector<vector<int>>& adj,
                    vector<int>& tin, vector<int>& low, vector<pair<int, int>>& bridges) {
    tin[u] = low[u] = ++timer;
    for (int v : adj[u]) {
        if (v == p) continue;
        if (tin[v] != 0) {
            low[u] = min(low[u], tin[v]);
        } else {
            findBridgesDfs(v, u, timer, adj, tin, low, bridges);
            low[u] = min(low[u], low[v]);
            if (low[v] > tin[u]) {
                bridges.push_back({u, v});
            }
        }
    }
}

// 3. Hierholzer's Eulerian Path
void hierholzerDfs(const string& u, map<string, multiset<string>>& adj, vector<string>& out) {
    while (!adj[u].empty()) {
        auto it = adj[u].begin();
        string v = *it;
        adj[u].erase(it);
        hierholzerDfs(v, adj, out);
    }
    out.push_back(u);
}

vector<string> eulerianTrail(const vector<pair<string, string>>& edges, const string& start) {
    map<string, multiset<string>> adj;
    for (const auto& [u, v] : edges) adj[u].insert(v);
    vector<string> out;
    hierholzerDfs(start, adj, out);
    reverse(out.begin(), out.end());
    return out;
}
```
