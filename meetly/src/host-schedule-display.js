export function formatScheduleTime(value) {
  const [hour, minute] = String(value || "")
    .split(":")
    .map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return value || "";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}
export function savedHostTimezone(uid, selections, slots, fallback) {
  return (
    selections?.[uid] ||
    slots.find((slot) => slot.hostUid === uid && slot.timezone)?.timezone ||
    fallback ||
    "UTC"
  );
}
