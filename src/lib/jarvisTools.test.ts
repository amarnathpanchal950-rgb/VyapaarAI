import { describe, expect, it } from "vitest";
import { evaluateMathExpression, getCurrentDateTime } from "./jarvisTools";

describe("jarvisTools", () => {
  it("evaluates arithmetic expressions safely", () => {
    expect(evaluateMathExpression("2 + 3 * 4")).toBe(14);
    expect(evaluateMathExpression("(100 - 25) / 5")).toBe(15);
    expect(evaluateMathExpression("2 ^ 5")).toBe(32);
    expect(() => evaluateMathExpression("process.exit(1)")).toThrow();
    expect(() => evaluateMathExpression("10 / 0")).toThrow();
  });

  it("returns formatted current date and time", () => {
    const dt = getCurrentDateTime("Asia/Kolkata");
    expect(dt.timeZone).toBe("Asia/Kolkata");
    expect(dt.formatted.length).toBeGreaterThan(10);
  });
});
