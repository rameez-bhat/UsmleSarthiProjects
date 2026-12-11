export const scheduleWeekdays = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [7, "Sun"],
];
export function weekdayForDate(date) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day || 7;
}
export function monthlyEasternExample(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))
    throw new Error("Choose a month.");
  const [year, number] = month.split("-").map(Number);
  const from = `${month}-01`;
  const to = `${month}-${new Date(Date.UTC(year, number, 0)).getUTCDate()}`;
  return [
    { weekdays: [1, 2], ranges: [{ start: "10:00", end: "14:00" }] },
    { weekdays: [5], ranges: [{ start: "18:00", end: "21:00" }] },
    { weekdays: [6, 7], ranges: [{ start: "10:00", end: "18:00" }] },
  ].map((pattern) => ({
    dateMode: "range",
    dates: [""],
    from,
    to,
    ...pattern,
  }));
}
