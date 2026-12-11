import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { HostScheduleOptions } from "./components/HostScheduleOptions";
afterEach(cleanup);
const availability = {
  timezone: "UTC",
  schedule: { 1: [{ start: "10:00", end: "11:00" }] },
};
async function setup() {
  const change = vi.fn();
  render(
    <HostScheduleOptions
      uid="host"
      name="Host"
      timezone="UTC"
      duration={30}
      value={[]}
      onDraftChange={change}
      availability={availability}
    />,
  );
  fireEvent.change(screen.getByLabelText("Date selection"), {
    target: { value: "single" },
  });
  fireEvent.change(screen.getByLabelText("Date 1"), {
    target: { value: "2026-12-07" },
  });
  await screen.findByRole("alertdialog");
  return change;
}
test("confirm includes exceptions and cancel retains only available slots", async () => {
  const change = await setup();
  fireEvent.click(screen.getByRole("button", { name: "Yes, add these slots" }));
  await waitFor(() => expect(change.mock.lastCall[1].slots).toHaveLength(5));
  expect(
    change.mock.lastCall[1].slots.filter((s) => s.availabilityOverride),
  ).toHaveLength(3);
  cleanup();
  const cancel = await setup();
  fireEvent.click(
    screen.getByRole("button", { name: "Cancel — use available times" }),
  );
  await waitFor(() => expect(cancel.mock.lastCall[1].error).toBe(""));
  expect(cancel.mock.lastCall[1].slots.map((s) => s.time)).toEqual([
    "10:00",
    "10:30",
  ]);
  expect(
    cancel.mock.lastCall[1].slots.some((s) => s.availabilityOverride),
  ).toBe(false);
});
