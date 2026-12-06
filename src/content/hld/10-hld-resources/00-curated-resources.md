---
title: "Curated System Design Resources"
order: 1201
subsection: "HLD Resources"
tags: [hld, resources]
---

# Curated System Design Resources — Books, Channels, Engineering Blogs & Papers

* **Scope:** High-yield books, YouTube channels, production engineering case studies, and foundational distributed systems papers.
* **How to Use:** Pair foundational books/papers with production engineering posts to connect theory (consensus, replication, partitioning, idempotency) to real-world scale.

---

## 1. Essential Books

| Title | Author(s) | Core Focus & Why It Matters | Link |
| :--- | :--- | :--- | :--- |
| **Designing Data-Intensive Applications (DDIA)** | Martin Kleppmann | The gold standard on storage engines (B-Trees vs LSM-Trees), replication, partitioning, transactions, consensus, batch, and stream processing. | [O'Reilly / DDIA](https://dataintensive.net/) |
| **System Design Interview – An Insider's Guide (Vol. 1 & 2)** | Alex Xu & Sahn Lam | Step-by-step blueprints for classic HLD interviews (rate limiter, consistent hashing, proximity service, metrics monitoring, payment system). | [ByteByteGo Books](https://bytebytego.com/) |
| **Understanding Distributed Systems** | Roberto Vitillo | Practical bridge between academic distributed systems theory and production microservices (networking, reliability, scalability, maintainability). | [Understanding Distributed Systems](https://understandingdistributed.systems/) |

---

## 2. Top System Design YouTube Channels

| Channel | Focus Area & Strengths | Link |
| :--- | :--- | :--- |
| **Gaurav Sen** | Clear first-principles breakdowns of consistent hashing, load balancers, sharding, distributed caches, and classic HLD questions. | [YouTube – Gaurav Sen](https://www.youtube.com/@gkcs) |
| **ByteByteGo** | Visual animated architecture walkthroughs covering API gateways, payments, CDN internals, databases, and cloud infrastructure. | [YouTube – ByteByteGo](https://www.youtube.com/@ByteByteGo) |
| **Tech Dummies (Narendra L)** | Deep-dive HLD walkthroughs for large-scale systems (Netflix, Uber, WhatsApp, distributed logging, search). | [YouTube – Tech Dummies](https://www.youtube.com/@TechDummiesNarendraL) |
| **codeKarle** | End-to-end interview-paced system design mock architectures with clear component trade-offs and capacity estimation. | [YouTube – codeKarle](https://www.youtube.com/@codeKarle) |
| **System Design Interview** | Structured interview-style walkthroughs emphasizing clarifying requirements, data models, bottlenecks, and scaling iterations. | [YouTube – System Design Interview](https://www.youtube.com/@SystemDesignInterview) |
| **sudoCODE** | Low-level and high-level system design fundamentals, concurrency, storage internals, and interview problem breakdowns. | [YouTube – sudoCODE](https://www.youtube.com/@sudoCODE) |
| **Success in Tech** | Concise architectural case studies on social feeds, messaging systems, distributed storage, and interview communication strategy. | [YouTube – Success in Tech](https://www.youtube.com/@SuccessinTech) |

---

## 3. Must-Read Engineering Articles

| Article | Company | Key Architectural Takeaways | Link |
| :--- | :--- | :--- | :--- |
| **How Discord Stores Trillions of Messages** | Discord | Migration from MongoDB $\to$ Cassandra $\to$ ScyllaDB; solving hot partitions, GC pauses, and tail latency with Rust data services and request coalescing. | [Discord Engineering Blog](https://discord.com/blog/how-discord-stores-trillions-of-messages) |
| **Building In-Video Search at Netflix** | Netflix | Multimodal ML embeddings, frame/audio indexing, vector retrieval, and serving low-latency scene-level search across massive video catalogs. | [Netflix TechBlog](https://netflixtechblog.com/) |
| **How Canva Scaled Media Uploads from Zero to 50 Million per Day** | Canva | Presigned S3 uploads, decoupled async ingestion pipelines, idempotent processing workers, and metadata storage scaling. | [Canva Engineering Blog](https://www.canva.dev/blog/engineering/) |
| **How Airbnb Avoids Double Payments in a Distributed Payments System** | Airbnb | End-to-end idempotency keys (`Orpheus`), atomic state transitions, lease locking, and safe retries across external payment gateways. | [Airbnb Tech Blog](https://medium.com/airbnb-engineering/avoiding-double-payments-in-a-distributed-payments-system-2981f6b070bb) |
| **Stripe's Payments APIs: The First 10 Years** | Stripe | Backward-compatible API versioning, idempotency layers, immutable ledger design, and developer-ergonomic payment primitives. | [Stripe Blog](https://stripe.com/blog/payment-api-design) |
| **Real-Time Messaging at Slack** | Slack | Edge WebSocket gateway servers (`Gateway Server`), channel routing (`Channel Server`), consistent hashing, and presence fan-out at millions of concurrent connections. | [Slack Engineering](https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/) |

---

## 4. Must-Read Distributed Systems Papers

| Paper | Authors / Org | Core Idea & Industry Impact | Link |
| :--- | :--- | :--- | :--- |
| **The Log-Structured Merge-Tree (LSM-Tree)** (1996) | O'Neil et al. | Sequential append-only writes (`MemTable` + `WAL` $\to$ immutable `SSTables` + compaction); powers RocksDB, Cassandra, ScyllaDB, LevelDB. | [LSM-Tree Paper (PDF)](https://www.cs.umb.edu/~poneil/lsmtree.pdf) |
| **Paxos: The Part-Time Parliament** (1998) | Leslie Lamport | Foundational fault-tolerant consensus protocol reaching agreement on a single value across asynchronous, unreliable networks. | [Lamport – Paxos](https://lamport.azurewebsites.net/pubs/lamport-paxos.pdf) |
| **The Google File System (GFS)** (2003) | Ghemawat, Gobioff, Leung | Master-chunkserver architecture, 64 MB chunks, 3x replication, append-optimized workloads; inspired HDFS. | [Google Research – GFS](https://research.google/pubs/the-google-file-system/) |
| **MapReduce: Simplified Data Processing on Large Clusters** (2004) | Dean & Ghemawat | Functional `Map` + shuffle/sort + `Reduce` programming model with automatic fault-tolerant task re-execution on commodity hardware. | [Google Research – MapReduce](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/) |
| **Bigtable: A Distributed Storage System for Structured Data** (2006) | Chang et al. (Google) | Sparse, distributed, persistent multi-dimensional sorted map built on GFS + Chubby + SSTables; inspired HBase and Cassandra. | [Google Research – Bigtable](https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/) |
| **The Chubby Lock Service for Loosely-Coupled Distributed Systems** (2006) | Mike Burrows (Google) | Coarse-grained distributed advisory locks, sequencer tokens, and reliable small-file storage backed by Paxos; inspired ZooKeeper/etcd. | [Google Research – Chubby](https://research.google/pubs/the-chubby-lock-service-for-loosely-coupled-distributed-systems/) |
| **Dynamo: Amazon's Highly Available Key-Value Store** (2007) | DeCandia et al. (Amazon) | Consistent hashing, sloppy quorums (`N, R, W`), hinted handoff, vector clocks, and Merkle-tree anti-entropy; inspired DynamoDB, Riak, Cassandra. | [Amazon Science – Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) |
| **ZooKeeper: Wait-Free Coordination for Internet-Scale Systems** (2010) | Hunt et al. (Yahoo!) | Hierarchical namespace (`znodes`), ephemeral nodes, watches, and ZAB atomic broadcast for leader election and configuration management. | [USENIX – ZooKeeper](https://www.usenix.org/legacy/event/atc10/tech/full_papers/Hunt.pdf) |
| **Kafka: A Distributed Messaging System for Log Processing** (2011) | Kreps, Narkhede, Rao (LinkedIn) | Partitioned append-only commit log, sequential disk I/O + OS pagecache + `sendfile` zero-copy, consumer offset tracking. | [Kafka Paper (PDF)](https://notes.stephenholiday.com/Kafka.pdf) |
| **Spanner: Google's Globally-Distributed Database** (2012) | Corbett et al. (Google) | External consistency (linearizability) across global datacenters using **TrueTime** GPS/atomic-clock bounded uncertainty intervals + Paxos groups + 2PC. | [Google Research – Spanner](https://research.google/pubs/spanner-googles-globally-distributed-database/) |

## 5. GeeksforGeeks HLD Guides and Case Studies

### Frameworks and core concepts

- [High-Level Design (HLD) overview](https://www.geeksforgeeks.org/system-design/what-is-high-level-design-learn-system-design/)
- [Complete system design roadmap](https://www.geeksforgeeks.org/system-design/complete-roadmap-to-learn-system-design/)
- [System design concepts for interview preparation](https://www.geeksforgeeks.org/system-design/5-common-system-design-concepts-for-interview-preparation/)
- [How to answer a system design interview problem](https://www.geeksforgeeks.org/system-design/how-to-answer-a-system-design-interview-problem/)
- [How to crack the system design interview round](https://www.geeksforgeeks.org/system-design/how-to-crack-system-design-round-in-interviews/)

### HLD building blocks

- [CAP theorem](https://www.geeksforgeeks.org/system-design/cap-theorem-in-system-design/)
- [Sharding vs. consistent hashing](https://www.geeksforgeeks.org/system-design/sharding-vs-consistent-hashing/)
- [Rate limiting](https://www.geeksforgeeks.org/system-design/rate-limiting-in-system-design/)
- [System design optimization techniques](https://www.geeksforgeeks.org/system-design/optimization-techniques-for-system-design/)
- [Caching strategies for APIs](https://www.geeksforgeeks.org/system-design/caching-strategies-for-api/)
- [Redis vs. Kafka](https://www.geeksforgeeks.org/system-design/redis-vs-kafka/)

### Interview case studies

- [URL shortener / TinyURL](https://www.geeksforgeeks.org/system-design/system-design-url-shortening-service/)
- [Facebook Messenger](https://www.geeksforgeeks.org/system-design/desiging-facebook-messenger-system-design-interview/)
- [Dropbox](https://www.geeksforgeeks.org/system-design/design-dropbox-a-system-design-interview-question/)
- [Twitter / social feed](https://www.geeksforgeeks.org/interview-experiences/design-twitter-a-system-design-interview-question/)
- [Netflix](https://www.geeksforgeeks.org/system-design/system-design-netflix-a-complete-architecture/)
- [Uber](https://www.geeksforgeeks.org/system-design/system-design-of-uber-app-uber-system-architecture/)
- [BookMyShow / ticket booking](https://www.geeksforgeeks.org/system-design/design-bookmyshow-a-system-design-interview-question/)
