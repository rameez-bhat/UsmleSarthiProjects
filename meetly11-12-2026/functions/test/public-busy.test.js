import test from "node:test";
import assert from "node:assert/strict";
import { publicBusy } from "../public-busy.js";
const start = Date.UTC(2026, 11, 1, 9);
const booking = {
  ownerId: "host",
  startAt: start,
  endAt: start + 1200000,
  lockStart: start - 600000,
  lockEnd: start + 1800000,
  status: "confirmed",
  timezone: "UTC",
  attendeeEmail: "private@example.com",
  notes: "PRIVATE",
  meetingUrl: "SECRET",
};
test("public projection contains busy timing only and preserves buffers", () => {
  const row = publicBusy(booking, start - 1);
  assert.equal(row.start, booking.lockStart);
  assert.equal(row.end, booking.lockEnd);
  assert.deepEqual(
    Object.keys(row).sort(),
    [
      "expiresAt",
      "hostUid",
      "timezone",
      "start",
      "end",
      "startAt",
      "hostDate",
    ].sort(),
  );
  assert.equal(publicBusy({ ...booking, status: "cancelled" }, start), null);
  assert.equal(publicBusy(booking, start + 86400000), null);
  assert.ok(
    publicBusy(booking, start + 3600000),
    "retain today's past bookings to enforce the daily limit",
  );
});
