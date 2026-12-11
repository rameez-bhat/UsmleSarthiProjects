import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { monthlyEasternExample, weekdayForDate } from "./weekly-schedule";
import { compileScheduleBlocks } from "./schedule-blocks";
import { HostScheduleOptions } from "./components/HostScheduleOptions";
afterEach(cleanup);
test("December Eastern pattern expands only matching weekdays and supports date exceptions", () => {
  const blocks = monthlyEasternExample("2026-12");
  const result = compileScheduleBlocks(blocks, "host", "America/New_York", 30);
  expect(result.slots).toHaveLength(224);
  for (const slot of result.slots) {
    const day = weekdayForDate(slot.date);
    expect([1, 2, 5, 6, 7]).toContain(day);
    expect(slot.timezone).toBe("America/New_York");
    if (day === 5)
      expect(slot.time >= "18:00" && slot.time < "21:00").toBe(true);
  }
  expect(
    result.slots.filter((s) => s.date === "2026-12-05").map((s) => s.time),
  ).toContain("17:30");
  const changed = compileScheduleBlocks(
    [
      ...blocks,
      {
        dateMode: "single",
        dates: ["2026-12-08"],
        ranges: [{ start: "15:00", end: "16:00" }],
      },
    ],
    "host",
    "America/New_York",
    30,
  );
  expect(
    changed.slots.filter((s) => s.date === "2026-12-08").map((s) => s.time),
  ).toEqual(["15:00", "15:30"]);
});
test("shortcut adds independent weekly blocks with Eastern timezone", () => {
  const onDraftChange = vi.fn();
  render(
    <HostScheduleOptions
      uid="host"
      name="Host"
      timezone="UTC"
      duration={30}
      value={[]}
      onDraftChange={onDraftChange}
    />,
  );
  fireEvent.click(screen.getByText("Quick monthly weekly schedule"));
  fireEvent.change(screen.getByLabelText("Schedule month"), {
    target: { value: "2026-12" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Add this monthly pattern" }),
  );
  expect(screen.getByLabelText("Host schedule time zone").value).toBe(
    "America/New_York",
  );
  expect(onDraftChange.mock.lastCall[1].slots).toHaveLength(224);
});
