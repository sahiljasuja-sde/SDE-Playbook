---
title: "DRY, KISS, YAGNI, and SOLID Reference"
order: 1016
difficulty: Beginner
tags: [lld, cpp, design-principles, solid, clean-code]
subsection: "LLD - Everyday Design Principles"
---

# DRY, KISS, YAGNI, and SOLID Reference

These principles are decision aids, not a requirement to add abstractions to every design.

## DRY, KISS, and YAGNI

- **DRY — Don't Repeat Yourself:** Keep each piece of domain knowledge authoritative in one place. Similar-looking code is not automatically the same business rule.
- **KISS — Keep It Simple:** Prefer the clearest design that meets the stated requirements.
- **YAGNI — You Aren't Gonna Need It:** Avoid speculative extension points and features until a real requirement justifies them.

These ideas balance one another: premature reuse can violate YAGNI, while duplicated business rules can violate DRY. Extract shared behavior when the domain meaning is genuinely shared.

## SOLID

| Principle | Design question |
| --- | --- |
| **Single Responsibility (SRP)** | Does this type have one coherent reason to change? |
| **Open/Closed (OCP)** | Can a real variation be added without editing stable policy code? |
| **Liskov Substitution (LSP)** | Does every implementation preserve the contract clients rely on? |
| **Interface Segregation (ISP)** | Do clients depend only on operations they use? |
| **Dependency Inversion (DIP)** | Does high-level policy depend on a stable abstraction rather than a concrete detail? |

## Example: inject a policy at a real variation point

```cpp
class PricingRule {
public:
    virtual ~PricingRule() = default;
    virtual int finalPriceCents(int basePriceCents) const = 0;
};

class NoDiscount final : public PricingRule {
public:
    int finalPriceCents(int basePriceCents) const override {
        return basePriceCents;
    }
};

class CheckoutService {
public:
    explicit CheckoutService(const PricingRule& pricing) : pricing_(pricing) {}

    int totalCents(int basePriceCents) const {
        return pricing_.finalPriceCents(basePriceCents);
    }

private:
    const PricingRule& pricing_;
};
```

The policy abstraction is useful when pricing genuinely varies and is independently testable. For a single fixed formula, a simple function may be clearer and better aligned with KISS and YAGNI.

## Common pitfalls

- DRY does not mean merging unrelated rules that merely look alike.
- OCP does not justify building a plugin framework before there is a second implementation.
- An implementation that rejects behavior promised by its base contract violates LSP.
- DIP is most useful at unstable boundaries such as storage, payments, notifications, and external services.

