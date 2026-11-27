import { describe, expect, it } from "vitest";
import { describeOpenStatus } from "../format";

// 27 Nov 2026 14:00 in Helsinki (UTC+2)
const NOW = new Date("2026-11-27T12:00:00Z");

describe("describeOpenStatus", () => {
  it("says when an open pharmacy closes today", () => {
    expect(describeOpenStatus(true, "2026-11-27T19:00:00Z", NOW)).toBe("Open until 21:00");
  });

  it("says when a closed pharmacy opens tomorrow", () => {
    expect(describeOpenStatus(false, "2026-11-28T07:00:00Z", NOW)).toBe("Closed, opens 09:00 tomorrow");
  });

  it("names the weekday when the change is further away", () => {
    expect(describeOpenStatus(false, "2026-11-30T07:00:00Z", NOW)).toBe("Closed, opens 09:00 Mon");
  });

  it("falls back to plain open/closed without a next change", () => {
    expect(describeOpenStatus(true, null, NOW)).toBe("Open now");
    expect(describeOpenStatus(false, null, NOW)).toBe("Closed now");
  });

  it("says hours are unknown when there is no data", () => {
    expect(describeOpenStatus(null, null, NOW)).toBe("Hours unknown");
  });
});
