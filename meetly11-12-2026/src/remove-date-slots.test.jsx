import React, { useState } from "react";
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { HostSlotEditor } from "./components/HostSlotEditor";
vi.mock("./firebase", () => ({ live: false }));
vi.mock("./components/HostScheduleOptions", () => ({
  HostScheduleOptions: () => null,
}));
afterEach(cleanup);
test("removing a saved date removes all its times and keeps other dates", () => {
  const changed = vi.fn();
  function Editor() {
    const [value, setValue] = useState([
      { hostUid: "a", date: "2027-01-10", time: "09:00" },
      { hostUid: "a", date: "2027-01-10", time: "10:00" },
      { hostUid: "b", date: "2027-01-10", time: "11:00" },
      { hostUid: "a", date: "2027-01-11", time: "09:00" },
    ]);
    return (
      <HostSlotEditor
        hostUids={[]}
        value={value}
        onChange={(next) => {
          changed(next);
          setValue(next);
        }}
      />
    );
  }
  render(<Editor />);
  fireEvent.click(
    screen.getByRole("button", { name: "Remove all slots for 2027-01-10" }),
  );
  expect(changed).toHaveBeenLastCalledWith([
    { hostUid: "a", date: "2027-01-11", time: "09:00" },
  ]);
  expect(
    screen.getByRole("button", { name: "Remove all slots for 2027-01-11" }),
  ).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Remove all slots for 2027-01-11" }),
  );
  expect(changed).toHaveBeenLastCalledWith([]);
  expect(
    screen.queryByRole("region", { name: "Saved appointments" }),
  ).toBeNull();
});
