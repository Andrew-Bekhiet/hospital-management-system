import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getLocalDateParts,
  getWeekBounds,
  isoWeekdayOfDate,
  localDateTimeToUtc,
} from "../src/utils/cairo_time.js";

describe("Africa/Cairo timezone utilities", () => {
  it("converts winter local time (+02:00) to UTC", () => {
    const utc = localDateTimeToUtc("2026-12-14", "09:00:00");
    assert.equal(utc.toISOString(), "2026-12-14T07:00:00.000Z");
  });

  it("converts summer DST local time (+03:00) to UTC", () => {
    const utc = localDateTimeToUtc("2026-07-06", "09:00:00");
    assert.equal(utc.toISOString(), "2026-07-06T06:00:00.000Z");
  });

  it("computes ISO weekday and Monday-Sunday week bounds", () => {
    assert.equal(isoWeekdayOfDate("2026-12-14"), 1);
    assert.equal(isoWeekdayOfDate("2026-12-16"), 3);
    assert.deepEqual(getWeekBounds("2026-12-16"), {
      startDate: "2026-12-14",
      endDate: "2026-12-20",
    });
  });

  it("extracts local Cairo date parts from a UTC timestamp", () => {
    const parts = getLocalDateParts(new Date("2026-12-14T22:30:00.000Z"));
    assert.equal(parts.dateString, "2026-12-15");
    assert.equal(parts.timeString, "00:30:00");
    assert.equal(parts.isoWeekday, 2);
  });
});
