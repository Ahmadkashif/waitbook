import { expect, it } from "vitest";
import { readPlace } from "@/engine/cases";

it("never takes \"not in the US\" for being in the US", () => {
  for (const s of ["not in US", "Not in the U.S.", "non-US", "outside the US", "consular", "overseas"]) expect(readPlace(s), s).toBe("abroad");
  for (const s of ["in US", "USA", "AOS", "I-485"]) expect(readPlace(s), s).toBe("inside");
  for (const s of ["", "Mexico City"]) expect(readPlace(s), s).toBe("unknown");
});
