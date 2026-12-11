import { dateInZone } from "./shared/utils";
export function filterBookedSlots(slots, busy, event) {
  const before = Number(event.bufferBefore || 0) * 60000;
  const after = Number(event.bufferAfter || 0) * 60000;
  return slots.filter((slot) => {
    const hostBusy = busy.filter((row) => row.hostUid === slot.hostUid);
    if (
      hostBusy.some(
        (row) => slot.start - before < row.end && row.start < slot.end + after,
      )
    )
      return false;
    const zone = hostBusy[0]?.timezone || slot.timezone || "UTC";
    const date = dateInZone(slot.start, zone);
    const count = hostBusy.filter(
      (row) => dateInZone(row.startAt, zone) === date,
    ).length;
    return !event.dailyLimit || count < Number(event.dailyLimit);
  });
}
