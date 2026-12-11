import React from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { HostSlotEditor } from "./components/HostSlotEditor";
const { api } = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("./firebase", () => ({ live: true, api }));
vi.mock("./host-availability-direct", () => ({
  loadHostAvailability: async () => ({}),
}));
vi.mock("./user-search-direct", () => ({
  selectedUsersDirect: async () => ({ users: [] }),
}));
vi.mock("./components/HostScheduleOptions", () => ({
  HostScheduleOptions: () => <div>Slot builder</div>,
}));
afterEach(cleanup);
const props = {
  hostUids: ["a"],
  value: [],
  onChange: vi.fn(),
  organizer: { uid: "a", name: "Pawan" },
};
test("disconnected host cannot open the slot builder", async () => {
  api.mockResolvedValue({ hosts: [{ uid: "a", connected: false }] });
  render(<HostSlotEditor {...props} />);
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Pawan: please connect your Google Calendar",
  );
  expect(screen.queryByText("Slot builder")).toBeNull();
});
test("connected host can open the slot builder", async () => {
  api.mockResolvedValue({ hosts: [{ uid: "a", connected: true }] });
  render(<HostSlotEditor {...props} />);
  expect(await screen.findByText("Slot builder")).toBeTruthy();
});
