import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { Bookings } from "./components/Bookings";
import { Modal } from "./components/Modal";
import { EST_ZONE, filterHostBookings, quickDateBounds } from "./booking-view";
import { time } from "./shared/utils";
vi.mock("./components/MeetingEmails", () => ({ MeetingEmails: () => null }));
afterEach(cleanup);
const start = Date.UTC(2026, 11, 1, 18);
const bookings = [
  {
    id: "one",
    eventId: "a",
    eventTitle: "Mock 2027",
    hostName: "Host",
    timezone: "America/Phoenix",
    attendeeName: "Student One",
    attendeeEmail: "one@example.com",
    startAt: start,
    endAt: start + 2700000,
    status: "confirmed",
  },
  {
    id: "two",
    eventId: "b",
    eventTitle: "Orientation",
    hostName: "Host",
    timezone: "America/Phoenix",
    attendeeName: "Student Two",
    startAt: start + 86400000,
    endAt: start + 89100000,
    status: "confirmed",
  },
];
test("event and date filters combine and EST stays UTC minus five in summer", () => {
  expect(
    filterHostBookings(
      bookings,
      {
        preset: "All",
        eventId: "a",
        search: "one",
        from: "2026-12-01",
        to: "2026-12-01",
        zone: "America/Phoenix",
      },
      start - 1,
    ),
  ).toHaveLength(1);
  expect(quickDateBounds("This week", "UTC", Date.UTC(2026, 10, 30))).toEqual([
    "2026-11-30",
    "2026-12-06",
  ]);
  expect(time(Date.UTC(2026, 6, 1, 18), EST_ZONE).toLowerCase()).toContain(
    "01:00 pm",
  );
});
test("clicking a booking opens host time and fixed EST details", () => {
  render(
    <Bookings
      bookings={bookings}
      zone="America/Phoenix"
      cancel={vi.fn()}
      download={vi.fn()}
      retry={vi.fn()}
      viewAttendee={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "All" }));
  fireEvent.change(screen.getByLabelText("Event"), { target: { value: "a" } });
  expect(
    screen.queryByRole("button", { name: /Orientation hosted/ }),
  ).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: /Mock 2027 hosted by Host/ }),
  );
  expect(screen.getByText("Host time · America/Phoenix")).toBeTruthy();
  expect(screen.getByText("EST · UTC−5")).toBeTruthy();
});
test("host cancellation requires a nonblank reason before confirmation", () => {
  const action = vi.fn();
  render(
    <Modal
      modal={{
        type: "confirm",
        title: "Cancel?",
        body: "Meeting",
        requireReason: true,
        action,
      }}
      close={vi.fn()}
      loading={false}
    />,
  );
  const button = screen.getByRole("button", { name: "Cancel meeting" });
  expect(button.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Cancellation reason"), {
    target: { value: "Host unavailable" },
  });
  fireEvent.click(button);
  expect(action).toHaveBeenCalledWith("Host unavailable");
});
