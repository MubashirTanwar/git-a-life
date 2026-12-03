import { describe, expect, it } from "vitest";
import { influencerTier } from "@/lib/copy/deck";

describe("influencer ladder", () => {
  it.each([[0, null], [9, null], [10, "Influencer"], [49, "Influencer"], [50, "Thought Leader™"], [250, "Main Character"]])("%i referrals → %s", (n, t) => {
    expect(influencerTier(n)).toBe(t);
  });
});
