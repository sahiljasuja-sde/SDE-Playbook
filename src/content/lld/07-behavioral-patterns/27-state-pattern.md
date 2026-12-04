---
title: State Pattern
order: 1027
difficulty: Intermediate
tags: [lld, cpp, design-patterns, behavioral, state, state-machine]
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Pattern: State

**State** allows an object to alter its behavior dynamically when its **internal state changes**, encapsulating state-specific behavior and transitions inside dedicated state objects so the context class avoids large `if/else` or `switch` state tables.

In simple words:
Instead of writing huge state checks inside `MediaPlayer` or `VendingMachine`, give each state (`IdleState`, `PlayingState`, `PausedState`) its own class that handles actions and transitions to the next state.

---

### 1. Real-Life Example: Music / Media Player Controls

Consider a media player with two states—**Paused** and **Playing**—and a `pressPlayPause()` button:
- When **Paused**, pressing Play/Pause **starts playback** and transitions the player to **Playing**.
- When **Playing**, pressing Play/Pause **pauses playback** and transitions the player to **Paused**.

The exact same button press triggers different actions and next states depending on the current state object.

---

### 2. How State Works in C++

Let's implement a `MediaPlayer` context with `PausedState` and `PlayingState` classes managing transitions cleanly.

```cpp
#include <iostream>
#include <memory>
#include <string>
using namespace std;

class MediaPlayer; // Forward declaration

class PlayerState {
public:
    virtual void pressPlayPause(MediaPlayer& player) = 0;
    virtual string name() const = 0;
    virtual ~PlayerState() = default;
};

class MediaPlayer {
private:
    unique_ptr<PlayerState> state;
    string track;

public:
    MediaPlayer(string trackName, unique_ptr<PlayerState> initialState);

    void setState(unique_ptr<PlayerState> nextState) {
        state = move(nextState);
        cout << "  [State -> " << state->name() << "]\n";
    }

    const string& getTrack() const { return track; }

    void pressPlayPause() {
        state->pressPlayPause(*this);
    }
};

class PlayingState : public PlayerState {
public:
    string name() const override { return "PLAYING"; }
    void pressPlayPause(MediaPlayer& player) override;
};

class PausedState : public PlayerState {
public:
    string name() const override { return "PAUSED"; }
    void pressPlayPause(MediaPlayer& player) override {
        cout << "[Player] Resuming track: " << player.getTrack() << "\n";
        player.setState(make_unique<PlayingState>());
    }
};

void PlayingState::pressPlayPause(MediaPlayer& player) {
    cout << "[Player] Pausing track: " << player.getTrack() << "\n";
    player.setState(make_unique<PausedState>());
}

MediaPlayer::MediaPlayer(string trackName, unique_ptr<PlayerState> initialState)
    : state(move(initialState)), track(move(trackName)) {}

int main() {
    MediaPlayer player("Synthwave Mix", make_unique<PausedState>());

    player.pressPlayPause(); // PAUSED -> PLAYING
    player.pressPlayPause(); // PLAYING -> PAUSED
    player.pressPlayPause(); // PAUSED -> PLAYING

    return 0;
}
```

**Output:**
```text
[Player] Resuming track: Synthwave Mix
  [State -> PLAYING]
[Player] Pausing track: Synthwave Mix
  [State -> PAUSED]
[Player] Resuming track: Synthwave Mix
  [State -> PLAYING]
```

---

### 3. Understand the Important Parts

#### A. State Encapsulates Both Behavior and Next-State Rules
When a new state is added (such as `BufferingState`), its behavior and transitions live inside its own class rather than scattering new branches across every method of the context.

#### B. When a Simple Enum Is Enough
If there are only 2–3 states with tiny logic and no complex state-specific fields, a `switch` over an `enum class` is often simpler and cleaner (KISS). Use the **State pattern** when states grow rich behavior, per-state rules, or numerous transitions (ATM, elevator, order workflow, connection lifecycle).

---

### 4. What Happens Internally?

```text
MediaPlayer::pressPlayPause()
  └── delegates to current `state->pressPlayPause(*this)`
        ├── if PausedState:  resumes & calls player.setState(make_unique<PlayingState>())
        └── if PlayingState: pauses  & calls player.setState(make_unique<PausedState>())
```

---

### 5. State Pattern vs. Simple Enum Switch

| Approach | Best When | Trade-off |
| :--- | :--- | :--- |
| **State Pattern** | Rich state behavior, many states/transitions, per-state data | More classes and forward declarations/wiring |
| **Enum + Switch/Guard** | Small state machine with simple transitions | Can become a large switch as states & actions multiply |

---

### 6. Interview Answer

> *"The State pattern models an object's internal lifecycle states as separate state classes behind a common interface, delegating state-dependent actions to the active state object and transitioning state cleanly as events occur. It keeps complex state machines modular in designs like ATMs, elevators, or orders, though a simple `enum class` works fine for tiny state sets."*

**The Key Idea:** Encapsulate state-specific behavior and transitions in state objects instead of sprawling conditional state checks.
