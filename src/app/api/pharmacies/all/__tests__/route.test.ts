import { describe, expect, it } from "vitest";
import { GET } from "../route";

describe("GET /api/pharmacies/all", () => {
  it("returns every deduplicated pharmacy as a [lat, lon] point inside Finland", async () => {
    const response = GET();
    const body = (await response.json()) as { count: number; points: [number, number][] };

    expect(body.count).toBe(body.points.length);
    expect(body.count).toBeGreaterThan(500);
    for (const [lat, lon] of body.points) {
      expect(lat).toBeGreaterThan(59);
      expect(lat).toBeLessThan(71);
      expect(lon).toBeGreaterThan(19);
      expect(lon).toBeLessThan(32);
    }
  });
});
