import { describe, expect, it } from "vitest";
import { stripTrailingBackslash } from "./trailingBackslash";

describe("stripTrailingBackslash", () => {
  it("leaves normal paths alone", () => {
    expect(stripTrailingBackslash("/seasons")).toBeNull();
    expect(stripTrailingBackslash("/")).toBeNull();
    expect(stripTrailingBackslash("/blog/a%5Cb")).toBeNull();
  });

  it("strips an encoded or raw trailing backslash", () => {
    expect(stripTrailingBackslash("/seasons%5C")).toBe("/seasons");
    expect(stripTrailingBackslash("/lab%5c")).toBe("/lab");
    expect(stripTrailingBackslash("/demo\\")).toBe("/demo");
    expect(stripTrailingBackslash("/seasons%5C%5C")).toBe("/seasons");
  });

  it("falls back to the root", () => {
    expect(stripTrailingBackslash("/%5C")).toBe("/");
  });
});
