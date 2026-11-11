import { assert, describe, it } from "@effect/vitest";
import { Schema } from "effect";

import { inflate } from "./fixtures/inflate.ts";
import over from "./fixtures/manifest-over.json" with { type: "json" };
import under from "./fixtures/manifest-under.json" with { type: "json" };
import { BUDGET, Manifest, initialFiles, report } from "./check.ts";

/**
 * Chunk sizes the fixture manifests are measured against.
 */
const sizes = new Map([
  ["assets/entry.js", 100_000],
  ["assets/heavy.js", 300_001],
  ["assets/lazy.js", 900_000],
  ["assets/shared.js", 50_000],
]);

/**
 * The initial bytes of a fixture manifest under the chunk sizes above.
 */
const measure = (manifest: typeof Manifest.Encoded): number =>
  initialFiles(Schema.decodeSync(Manifest)(manifest)).reduce(
    (sum, file) => sum + (sizes.get(file) ?? 0),
    0,
  );

describe("bundle budget", () => {
  it("fixture inflates by at least 500 kB", () => {
    assert.isAtLeast(inflate.length, 500_000);
  });

  it("counts the entry and its static imports once, skips lazy chunks and CSS", () => {
    assert.strictEqual(measure(under), 150_000);
    assert.isAtMost(measure(under), BUDGET);
  });

  it("flags a manifest whose static closure exceeds the budget", () => {
    assert.strictEqual(measure(over), 450_001);
    assert.isAbove(measure(over), BUDGET);
  });

  it("prints the measured bytes beside the budget", () => {
    assert.strictEqual(report(1), "web initial JavaScript: 1 B (budget 450000 B)");
  });
});
