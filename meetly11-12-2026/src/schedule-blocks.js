import { weekdayForDate } from "./weekly-schedule";
import { hostScheduleOptions } from "./host-schedule-options";
export function compileScheduleBlocks(
  blocks,
  hostUid,
  timezone,
  duration,
  minDate = "",
) {
  const byDate = new Map();
  for (const block of blocks) {
    const dirty =
      block.dateMode === "range"
        ? !!(block.from || block.to)
        : block.dates.some(Boolean);
    if (!dirty) continue;
    const selectedDates =
      block.dateMode === "range"
        ? [block.from, block.to]
        : block.dateMode === "single"
          ? block.dates.slice(0, 1)
          : block.dates;
    if (minDate && selectedDates.some((date) => date && date < minDate))
      throw new Error("Choose today or a future date for new appointments.");
    if (!block.ranges.length)
      throw new Error("Add at least one time range to each schedule block.");
    const [first, ...rest] = block.ranges;
    const rows = hostScheduleOptions(
      {
        hostUid,
        timezone,
        dateMode: block.dateMode,
        dates: block.dates,
        from: block.from,
        to: block.to,
        timeMode: "range",
        times: [first.start],
        endTime: first.end,
        extraTimeRanges: rest,
        extraRanges: [],
      },
      duration,
    );
    const selectedRows =
      block.dateMode === "range" && Array.isArray(block.weekdays)
        ? rows.filter((row) =>
            block.weekdays.includes(weekdayForDate(row.date)),
          )
        : rows;
    if (block.dateMode === "range" && block.weekdays?.length === 0)
      throw new Error("Choose at least one weekday for this block.");
    const dates = [...new Set(selectedRows.map((row) => row.date))];
    for (const date of dates)
      byDate.set(
        date,
        selectedRows.filter((row) => row.date === date),
      );
  }
  return {
    slots: [...byDate.values()].flat(),
    replaceDates: [...byDate.keys()],
  };
}
export function mergeScheduleDrafts(saved, drafts) {
  return [
    ...saved.filter(
      (slot) =>
        !drafts.some(
          (draft) =>
            draft.hostUid === slot.hostUid &&
            draft.replaceDates?.includes(slot.date),
        ),
    ),
    ...drafts.flatMap((draft) => draft.slots || []),
  ];
}
