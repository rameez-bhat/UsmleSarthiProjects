import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Modal } from "./components/Modal";
import { formatScheduleTime, savedHostTimezone } from "./host-schedule-display";
vi.mock("./components/HostSlotEditor", () => ({
  HostSlotEditor: (props) => (
    <div data-testid="host-editor">{props.hostUids.join(",")}</div>
  ),
}));
vi.mock("./components/UserPicker", () => ({
  UserPicker: () => <div>Host picker should not appear</div>,
}));
afterEach(cleanup);
test("focused group host editor excludes other host selectors and event settings", () => {
  render(
    <Modal
      modal={{
        type: "event",
        focusHostUid: "host-b",
        event: {
          id: "event",
          title: "Topic",
          eventKind: "group",
          schedulingMode: "host-slots",
          location: "google-meet",
          duration: 30,
          hostSlots: [],
          teamHostUids: ["host-b", "host-c"],
        },
      }}
      close={vi.fn()}
      saveEvent={vi.fn()}
      loading={false}
      organizer={{ uid: "owner", name: "Owner" }}
      hostTimezone="UTC"
    />,
  );
  expect(screen.getByTestId("host-editor").textContent).toBe("host-b");
  expect(screen.queryByText("Host picker should not appear")).toBeNull();
  expect(screen.queryByLabelText("Meeting schedule")).toBeNull();
  expect(screen.getByRole("button", { name: "Save host slots" })).toBeTruthy();
});
test("preview uses AM/PM and saved host timezone precedes organizer timezone", () => {
  expect(formatScheduleTime("00:00")).toBe("12:00 AM");
  expect(formatScheduleTime("15:30")).toBe("3:30 PM");
  expect(
    savedHostTimezone("b", { b: "America/New_York" }, [], "Asia/Kolkata"),
  ).toBe("America/New_York");
  expect(
    savedHostTimezone(
      "b",
      {},
      [{ hostUid: "b", timezone: "America/Chicago" }],
      "Asia/Kolkata",
    ),
  ).toBe("America/Chicago");
});
