import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  within,
} from "@testing-library/react";
import { DateRangeCalendar } from "./components/DateRangeCalendar";
import { HostScheduleOptions } from "./components/HostScheduleOptions";
import { compileScheduleBlocks } from "./schedule-blocks";
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
test("past calendar dates are disabled while today is selectable", () => {
  const change = vi.fn();
  render(
    <DateRangeCalendar
      from=""
      to=""
      initialMonth="2026-11"
      minDate="2026-11-26"
      onChange={change}
      label="Dates"
    />,
  );
  expect(
    screen.getByRole("button", { name: "Dates 2026-11-25" }).disabled,
  ).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Dates 2026-11-26" }));
  expect(change).toHaveBeenCalledWith("2026-11-26", "");
  expect(
    screen.getByRole("button", { name: "Dates previous month" }).disabled,
  ).toBe(true);
});
test("new schedule block remembers the last browsed month", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
  render(
    <HostScheduleOptions
      uid="host"
      name="Host"
      timezone="UTC"
      duration={30}
      value={[]}
      onDraftChange={vi.fn()}
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Host block 1 next month" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add schedule block" }));
  expect(
    within(screen.getByRole("region", { name: "Host block 2" })).getByText(
      "December 2026",
    ),
  ).toBeTruthy();
  expect(screen.getAllByLabelText("From date")[0].min).toBe("2026-11-26");
});
test("typed past dates are rejected too", () => {
  const block = {
    dateMode: "single",
    dates: ["2026-11-25"],
    ranges: [{ start: "10:00", end: "11:00" }],
  };
  expect(() =>
    compileScheduleBlocks([block], "host", "UTC", 30, "2026-11-26"),
  ).toThrow(/today or a future date/);
});
