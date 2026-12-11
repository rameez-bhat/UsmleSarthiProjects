import { PlaceholderHelp } from "./PlaceholderHelp";
import React from "react";
import {
  defaultAttendeeMessage,
  renderAttendeeMessage,
} from "../../shared/attendee-email-content";
export function AttendeeEmailEditor({
  value = "",
  onChange,
  inherited = "",
  hostName = "Your host",
  eventTitle = "Your meeting",
}) {
  const preview = renderAttendeeMessage(
    value || inherited || defaultAttendeeMessage,
    {
      student_name: "Student name",
      student_email: "student@example.com",
      host_email: "host@example.com",
      host_name: hostName,
      event_name: eventTitle,
      meeting_time: "Monday, 30 November · 10:30 AM",
      meeting_link: "[Joining link]",
    },
  );
  return (
    <fieldset className="host-schedule-section">
      <legend>Attendee confirmation email</legend>
      <label>
        Custom email message
        <textarea
          rows={6}
          maxLength={5000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={inherited || defaultAttendeeMessage}
        />
      </label>
      <p className="small-text">
        Leave blank to use{" "}
        {inherited ? "the event’s message" : "the SAMAY default"}.
      </p>
      <PlaceholderHelp />
      <button
        type="button"
        className="secondary"
        onClick={() => onChange(defaultAttendeeMessage)}
      >
        Use sample template
      </button>
      <details>
        <summary>Preview attendee email</summary>
        <div className="short-link-panel">
          <strong>SAMAY · Booking confirmation</strong>
          <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.7 }}>{preview}</p>
          <p>
            <strong>Meeting:</strong> {eventTitle}
            <br />
            <strong>With:</strong> {hostName}
            <br />
            <strong>Time:</strong> [Booked date, time and timezone]
          </p>
          <p>[Event and host descriptions appear here when provided.]</p>
          <p>Join meeting · View meeting details · Add to calendar</p>
          <p>
            Thanks &amp; Regards,
            <br />
            USMLE Sarthi Team
          </p>
        </div>
      </details>
      <p className="small-text">
        Edits affect confirmation and reschedule messages for future bookings.
        Joining details, descriptions, questions and calendar buttons are
        included automatically.
      </p>
    </fieldset>
  );
}
