export const EST_ZONE = "Etc/GMT+5"; // Fixed UTC-05:00, as requested.
export function bookingDate(ms, zone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export function quickDateBounds(preset, zone, now = Date.now()) {
  const today = bookingDate(now, zone);
  const date = new Date(`${today}T12:00:00Z`);
  const day = (date.getUTCDay() + 6) % 7;
  if (preset === "Today") return [today, today];
  if (preset === "This week" || preset === "Last week") {
    date.setUTCDate(date.getUTCDate() - day - (preset === "Last week" ? 7 : 0));
    const from = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 6);
    return [from, date.toISOString().slice(0, 10)];
  }
  return ["", ""];
}
export function filterHostBookings(
  bookings,
  { preset, eventId, search, from, to, zone },
  now = Date.now(),
) {
  return bookings
    .filter((b) => {
      const date = bookingDate(b.startAt, zone);
      return (
        (!eventId || (b.eventId || b.eventTitle) === eventId) &&
        (!from || date >= from) &&
        (!to || date <= to) &&
        (preset === "Cancelled"
          ? b.status === "cancelled"
          : preset === "All"
            ? ["confirmed", "cancelled"].includes(b.status)
            : b.status === "confirmed") &&
        (preset !== "Upcoming" || (b.endAt || b.startAt) >= now) &&
        (preset !== "Past" || (b.endAt || b.startAt) < now) &&
        `${b.eventTitle || ""} ${b.hostName || ""} ${b.attendeeName || ""} ${b.attendeeEmail || ""} ${(b.participants || []).map((p) => `${p.name} ${p.email}`).join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    })
    .sort((a, b) => a.startAt - b.startAt);
}
