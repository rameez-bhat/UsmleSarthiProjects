import test from "node:test";
import assert from "node:assert/strict";
import {
  eventAttendeeContent,
  renderAttendeeMessage,
} from "../../shared/attendee-email-content.js";
test("each host receives only their own message and description with event fallback", () => {
  const event = {
    attendeeEmailContent: "General",
    hostDescriptions: { a: "A", b: "B" },
    hostEmailContents: { a: "Host A" },
  };
  assert.deepEqual(eventAttendeeContent(event, "a"), {
    hostDescription: "A",
    attendeeEmailContent: "Host A",
  });
  assert.deepEqual(eventAttendeeContent(event, "b"), {
    hostDescription: "B",
    attendeeEmailContent: "General",
  });
  assert.equal(
    renderAttendeeMessage("Hello {{student_name}}", {
      student_name: "Student",
    }),
    "Hello Student",
  );
});
