export const attendeePlaceholders = [
  "student_name",
  "student_email",
  "host_name",
  "host_email",
  "event_name",
  "meeting_time",
  "meeting_link",
];
export const defaultAttendeeMessage =
  "Thanks for booking {{event_name}}, {{student_name}}!\nI look forward to meeting you. Please review the meeting details below.";
export function renderAttendeeMessage(template, values) {
  return String(template || "").replace(/\{\{([a-z_]+)\}\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key] || "") : match,
  );
}
export function eventAttendeeContent(event, uid) {
  return {
    hostDescription: event.hostDescriptions?.[uid] || "",
    attendeeEmailContent:
      event.hostEmailContents?.[uid] || event.attendeeEmailContent || "",
  };
}
