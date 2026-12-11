import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { Bookings } from "./components/Bookings";
vi.mock("./components/MeetingEmails", () => ({ MeetingEmails: () => null }));
afterEach(cleanup);
const booking = { id: "attendee-one", eventId: "group", eventTitle: "Group interview", hostName: "Host", attendeeName: "Student", attendeeEmail: "student@example.com", startAt: Date.now() + 86400000, endAt: Date.now() + 90000000, status: "confirmed" };
test("host reschedules the selected attendee with their original booking details", () => {
 const reschedule = vi.fn();
 render(<Bookings bookings={[booking]} reschedule={reschedule} zone="UTC" />);
 fireEvent.click(screen.getByRole("button", { name: /Group interview hosted/ }));
 fireEvent.click(screen.getByRole("button", { name: "Reschedule attendee" }));
 expect(reschedule).toHaveBeenCalledWith(booking);
});
test("shared participant meetings do not offer moving the entire roster as one attendee", () => {
 render(<Bookings bookings={[{ ...booking, participants: [{ uid: "one", name: "One" }, { uid: "two", name: "Two" }] }]} reschedule={vi.fn()} zone="UTC" />);
 fireEvent.click(screen.getByRole("button", { name: /Group interview hosted/ }));
 expect(screen.queryByRole("button", { name: "Reschedule attendee" })).toBeNull();
});
