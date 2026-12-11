import React from "react";
import { attendeePlaceholders } from "../../shared/attendee-email-content";
export function PlaceholderHelp() {
  return (
    <p className="small-text">
      Supported placeholders:{" "}
      {attendeePlaceholders.map((key) => `{{${key}}}`).join(", ")}. Student
      details and joining instructions are filled in for the recipient when the
      email is sent.
    </p>
  );
}
