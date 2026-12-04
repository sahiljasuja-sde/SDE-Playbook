---
title: "Q38: Chat / Messaging System (WhatsApp / Slack)"
order: 2138
difficulty: Hard
tags: [lld, cpp, messaging, conversations, delivery-receipts, concurrency, chat-system]
subsection: "LLD - Web and Platform Services"
---

# Q38: Chat / Messaging System (WhatsApp / Slack)

A **Chat / Messaging System** models users, direct & group conversations (`Conversation`), ordered messages with monotonic sequence/IDs, per-recipient **Delivery & Read Receipts** (`SENT`, `DELIVERED`, `READ`), and unread counts per user.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a chat messaging platform supporting direct and group conversations, message ordering, read/delivery receipts, and real-time event delivery.

### 2. Basic Requirements
1. Represent `ChatUser` (`userId`, `displayName`, `online`) and `Conversation` (`convId`, `isGroup`, member set `members`).
2. Send messages (`sendMessage(convId, senderId, text, timestampMs)`) to a conversation, verifying sender membership and assigning a monotonic `seqNum` for deterministic ordering.
3. Track per-recipient delivery/read status (`SENT`, `DELIVERED`, `READ`) via `markDelivered(convId, msgId, userId)` and `markRead(convId, msgId, userId)`.
4. Compute unread message counts per user per conversation (`unreadCount(convId, userId)`) and fetch paginated/recent history (`getRecentMessages(convId, limit)`).

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `MessageReceiptState` | Enum (`SENT`, `DELIVERED`, `READ`) per recipient user ID |
| `ChatMessage` | Stores `messageId`, `seqNum`, `convId`, `senderId`, `content`, `timestampMs`, and `receipts` map |
| `Conversation` | Holds `convId`, `title`, member IDs, and ordered `vector<ChatMessage>` |
| `ChatService` | Manages users, conversations, message sending, receipt updates, unread counts, and message listeners under mutex |

### 4. Concepts from Your Roadmap
- **Monotonic Ordering & Per-User Receipts:** Assigning a monotonically increasing `seqNum` per conversation establishes unambiguous message order while tracking `SENT -> DELIVERED -> READ` per recipient.
- **Observer / Push Listeners:** Notifies active session listeners when messages arrive or read/delivery state changes.

### 5. Your First Task (Before Coding)
1. Why track delivery/read receipts (`SENT`, `DELIVERED`, `READ`) **per recipient user** instead of as a single boolean on `ChatMessage`?
2. Why assign a monotonically increasing `seqNum` inside each `Conversation`?
3. What should `sendMessage()` do if `senderId` is not a member of `convId`?
4. When User B calls `markRead(convId, msgId, userB)`, should messages earlier in that conversation (`seq <= targetSeq`) also be marked `READ` for User B?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Conversation, Message Ordering & Receipt Design

```text
ChatService (mutex)
 ├── users[userId] -> ChatUser
 └── conversations[convId] -> Conversation
       ├── members: unordered_set<string>
       └── messages: vector<ChatMessage> (monotonic seqNum)
             └── receipts[recipientId]: SENT -> DELIVERED -> READ
```

### 2. Complete C++17 Implementation

```cpp
#include <algorithm>
#include <iostream>
#include <mutex>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using namespace std;

enum class ReceiptStatus {
    SENT,
    DELIVERED,
    READ
};

struct ChatUser {
    string userId;
    string name;
    bool online = true;
};

struct ChatMessage {
    string messageId;
    uint64_t seqNum;
    string convId;
    string senderId;
    string text;
    long long timestampMs;
    unordered_map<string, ReceiptStatus> receipts; // recipientUserId -> receipt
};

class Conversation {
private:
    string convId;
    string title;
    unordered_set<string> members;
    vector<ChatMessage> messages;
    uint64_t nextSeq = 0;

public:
    Conversation(string id, string convTitle, const vector<string>& initialMembers)
        : convId(move(id)), title(move(convTitle)) {
        for (const auto& m : initialMembers) {
            members.insert(m);
        }
    }

    const string& getId() const { return convId; }
    bool isMember(const string& uid) const {
        return members.find(uid) != members.end();
    }

    void addMember(const string& uid) {
        members.insert(uid);
    }

    ChatMessage appendMessage(const string& msgId, const string& senderId,
                              const string& text, long long tsMs) {
        ChatMessage msg;
        msg.messageId = msgId;
        msg.seqNum = ++nextSeq;
        msg.convId = convId;
        msg.senderId = senderId;
        msg.text = text;
        msg.timestampMs = tsMs;

        for (const auto& m : members) {
            if (m != senderId) {
                msg.receipts[m] = ReceiptStatus::SENT;
            }
        }
        messages.push_back(msg);
        return msg;
    }

    bool setReceiptUpTo(const string& targetMsgId, const string& recipientId, ReceiptStatus targetStatus) {
        uint64_t targetSeq = 0;
        bool found = false;
        for (const auto& m : messages) {
            if (m.messageId == targetMsgId) {
                targetSeq = m.seqNum;
                found = true;
                break;
            }
        }
        if (!found) return false;

        for (auto& m : messages) {
            if (m.seqNum <= targetSeq && m.senderId != recipientId) {
                auto it = m.receipts.find(recipientId);
                if (it != m.receipts.end()) {
                    if (static_cast<int>(targetStatus) > static_cast<int>(it->second)) {
                        it->second = targetStatus;
                    }
                }
            }
        }
        return true;
    }

    size_t unreadCountFor(const string& userId) const {
        size_t unread = 0;
        for (const auto& m : messages) {
            if (m.senderId == userId) continue;
            auto it = m.receipts.find(userId);
            if (it == m.receipts.end() || it->second != ReceiptStatus::READ) {
                ++unread;
            }
        }
        return unread;
    }

    vector<ChatMessage> recentMessages(size_t limit) const {
        if (messages.empty() || limit == 0) return {};
        size_t start = (messages.size() > limit) ? (messages.size() - limit) : 0;
        return vector<ChatMessage>(messages.begin() + static_cast<ptrdiff_t>(start), messages.end());
    }
};

class ChatService {
private:
    unordered_map<string, ChatUser> users;
    unordered_map<string, Conversation> conversations;
    mutable mutex chatMutex;
    int convSeq = 0;
    int msgSeq = 0;

public:
    void registerUser(const string& userId, const string& name) {
        lock_guard<mutex> lk(chatMutex);
        users[userId] = ChatUser{userId, name, true};
    }

    string createConversation(const string& title, const vector<string>& memberIds) {
        lock_guard<mutex> lk(chatMutex);
        string cid = "CONV-" + to_string(++convSeq);
        conversations.emplace(cid, Conversation(cid, title, memberIds));
        return cid;
    }

    string sendMessage(const string& convId, const string& senderId,
                       const string& text, long long tsMs = 0) {
        lock_guard<mutex> lk(chatMutex);
        auto it = conversations.find(convId);
        if (it == conversations.end() || !it->second.isMember(senderId)) {
            return "";
        }
        string mid = "MSG-" + to_string(++msgSeq);
        it->second.appendMessage(mid, senderId, text, tsMs);
        return mid;
    }

    bool markDelivered(const string& convId, const string& msgId, const string& userId) {
        lock_guard<mutex> lk(chatMutex);
        auto it = conversations.find(convId);
        if (it == conversations.end() || !it->second.isMember(userId)) return false;
        return it->second.setReceiptUpTo(msgId, userId, ReceiptStatus::DELIVERED);
    }

    bool markRead(const string& convId, const string& msgId, const string& userId) {
        lock_guard<mutex> lk(chatMutex);
        auto it = conversations.find(convId);
        if (it == conversations.end() || !it->second.isMember(userId)) return false;
        return it->second.setReceiptUpTo(msgId, userId, ReceiptStatus::READ);
    }

    size_t getUnreadCount(const string& convId, const string& userId) const {
        lock_guard<mutex> lk(chatMutex);
        auto it = conversations.find(convId);
        return (it != conversations.end()) ? it->second.unreadCountFor(userId) : 0;
    }
};

// ---------- Demo ----------

int main() {
    ChatService chat;
    chat.registerUser("U1", "Sahil");
    chat.registerUser("U2", "Saloni");
    chat.registerUser("U3", "Kaushal");

    string cid = chat.createConversation("Fusion Group", {"U1", "U2", "U3"});
    string m1 = chat.sendMessage(cid, "U1", "Hey team, checkpoint build green!", 1000);
    string m2 = chat.sendMessage(cid, "U1", "Let's review tomorrow.", 1005);

    cout << "U2 unread before read: " << chat.getUnreadCount(cid, "U2") << "\n"; // 2
    chat.markDelivered(cid, m2, "U2");
    chat.markRead(cid, m2, "U2"); // marks m1 and m2 as READ for U2
    cout << "U2 unread after read up to m2: " << chat.getUnreadCount(cid, "U2") << "\n"; // 0
    cout << "U3 unread: " << chat.getUnreadCount(cid, "U3") << "\n"; // 2
    (void)m1;
    return 0;
}
```

**Output:**
```text
U2 unread before read: 2
U2 unread after read up to m2: 0
U3 unread: 2
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Monotonic Sequence Numbers & Cumulative Read Receipts
`Conversation::setReceiptUpTo()` updates all messages with `m.seqNum <= targetSeq` for `recipientId` monotonically (`static_cast<int>(targetStatus) > static_cast<int>(it->second)`), so reading message `m2` marks earlier messages as read too and never regresses a receipt from `READ` back to `DELIVERED`.

### 2. Complexity Table
Let $M$ be messages in a conversation:
- `sendMessage()`: **$O(G)$** where $G$ is group member count (to initialize recipient receipt entries).
- `setReceiptUpTo()` / `unreadCountFor()`: **$O(M)$**.

---

## Part 4: Revision Strategy & Interview Tips
- **Show Per-Recipient Receipt Tracking:** Explain why group chats need a map from `recipientUserId -> ReceiptStatus` per message rather than a single global status.
- **Enforce Monotonic Receipt Progression:** Never let a stale event downgrade `READ` back to `DELIVERED` or `SENT`.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you ensure message ordering and delivery guarantees across distributed nodes?
**Answer:** Assign monotonic sequence IDs per conversation (via a single sequencer/partition owner or Lamport/epoch sequence) and persist messages with idempotent message IDs + ACK/receipt tracking.

### Follow-Up 2: How do you support read receipts and delivery status per user in group chats?
**Answer:** Store `unordered_map<string, ReceiptStatus> receipts` on each `ChatMessage` keyed by `recipientUserId`, advancing monotonically (`SENT -> DELIVERED -> READ`) when `markDelivered` or `markRead` is called.

### Follow-Up 3: How do you handle offline users and push notifications?
**Answer:** Queue undelivered messages/events for offline users (`!user.online`) and deliver them when they reconnect or via an out-of-band push notification dispatcher.

### Follow-Up 4: Why reject `sendMessage()` if `senderId` is not a member of `convId`?
**Answer:** Prevents unauthorized users from posting messages into private or group conversations they don't belong to.

### Follow-Up 5: How do you fetch only the latest $K$ messages for chat pagination?
**Answer:** Call `recentMessages(limit)` returning the last `min(limit, messages.size())` messages from `messages`.

### Follow-Up 6: How do you add a new member to an existing group conversation?
**Answer:** Call `addMember(newUserId)` on the `Conversation` so future messages initialize a receipt entry for them.

### Follow-Up 7: Why skip `m.senderId == userId` when computing unread counts?
**Answer:** A user's own sent messages are already authored by them and shouldn't count as unread incoming messages.

### Follow-Up 8: How do you make `ChatService` safe across concurrent senders and receipt readers?
**Answer:** Guard `users` and `conversations` with `std::mutex` (`std::lock_guard<std::mutex>`).
