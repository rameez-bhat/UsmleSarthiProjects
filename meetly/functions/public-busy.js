import { DateTime } from "luxon";
export function publicBusy(booking, now = Date.now()) {
  if (
    !booking ||
    booking.status !== "confirmed" ||
    !booking.ownerId ||
    !Number.isFinite(booking.startAt) ||
    !Number.isFinite(booking.endAt)
  )
    return null;
  const expiresAt = Math.max(
    booking.lockEnd || booking.endAt,
    DateTime.fromMillis(booking.startAt, { zone: booking.timezone || "UTC" })
      .endOf("day")
      .toMillis(),
  );
  if (expiresAt <= now) return null;
  return {
    expiresAt,
    hostUid: booking.ownerId,
    timezone: booking.timezone || "UTC",
    start: Number.isFinite(booking.lockStart)
      ? booking.lockStart
      : booking.startAt,
    end: Number.isFinite(booking.lockEnd) ? booking.lockEnd : booking.endAt,
    startAt: booking.startAt,
    hostDate: DateTime.fromMillis(booking.startAt, {
      zone: booking.timezone || "UTC",
    }).toISODate(),
  };
}
