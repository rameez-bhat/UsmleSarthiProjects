import { test, expect } from "vitest";
import { filterBookedSlots } from "./booked-slot-filter";
const minute = 60000,
  start = Date.UTC(2026, 11, 1, 9);
const slot = (offset, uid = "host") => ({
  hostUid: uid,
  start: start + offset * minute,
  end: start + (offset + 20) * minute,
  timezone: "UTC",
});
const busy = {
  hostUid: "host",
  start,
  end: start + 40 * minute,
  startAt: start,
  timezone: "UTC",
};
test("SAMAY bookings hide overlapping slots before selection across event links", () => {
  expect(
    filterBookedSlots(
      [slot(0), slot(20), slot(40), slot(0, "other")],
      [busy],
      {},
    ),
  ).toEqual([slot(40), slot(0, "other")]);
  expect(filterBookedSlots([slot(40)], [busy], { bufferBefore: 10 })).toEqual(
    [],
  );
  expect(filterBookedSlots([slot(0)], [], {})).toEqual([slot(0)]);
});
test("daily limit hides otherwise free times for a fully booked host", () => {
  expect(filterBookedSlots([slot(120)], [busy], { dailyLimit: 1 })).toEqual([]);
});
