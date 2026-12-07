import { describe, it, expect } from "vitest";
import { checkWordLimit, entitlementForTier, subscriptionIsCurrent } from "@/lib/ai/entitlement";
import { FREE_TIER_WORD_LIMIT } from "@/lib/gating";

describe("audit entitlement", () => {
  it("gives paid tiers an unlimited word budget", () => {
    for (const tier of ["student", "professional", "institutional", "Pro", "Pro Test", "Business", "Enterprise"]) {
      const entitlement = entitlementForTier(tier);
      expect(entitlement.isPro).toBe(true);
      expect(entitlement.wordLimit).toBe(Infinity);
    }
  });

  it("limits the free plan and rejects unknown plans", () => {
    expect(entitlementForTier("Free").wordLimit).toBe(FREE_TIER_WORD_LIMIT);
    expect(() => entitlementForTier("unknown")).toThrow("Unknown Formatly subscription plan");
  });

  it("allows exactly the limit and rejects one word past it", () => {
    const free = entitlementForTier("free");
    expect(checkWordLimit(word(FREE_TIER_WORD_LIMIT), free).allowed).toBe(true);
    expect(checkWordLimit(word(FREE_TIER_WORD_LIMIT + 1), free).allowed).toBe(false);
  });

  it("counts words the same way the editor does", () => {
    const free = entitlementForTier("free");
    expect(checkWordLimit("  one   two \n three  ", free).wordCount).toBe(3);
  });

  it("accepts active periods and rejects expired or invalid periods", () => {
    const now = Date.parse("2026-12-08T12:00:00Z");
    expect(subscriptionIsCurrent("2026-12-09T12:00:00Z", now)).toBe(true);
    expect(subscriptionIsCurrent("2026-12-07T12:00:00Z", now)).toBe(false);
    expect(() => subscriptionIsCurrent("invalid", now)).toThrow();
  });
});

function word(count: number): string {
  return Array.from({ length: count }, () => "word").join(" ");
}
