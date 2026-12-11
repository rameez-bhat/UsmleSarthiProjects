import { PhoneContact } from "../components/PhoneContact";
import React, { useState } from "react";
import { PageTitle } from "../components/PageTitle";
import { fmt, time } from "../shared/utils";
import { Clock, RefreshCw, Download, CalendarDays } from "lucide-react";
import { MeetingEmails } from "../components/MeetingEmails";
import {
  EST_ZONE,
  bookingDate,
  quickDateBounds,
  filterHostBookings,
} from "../booking-view";
export function Bookings({
  bookings,
  zone = "UTC",
  cancel,
  download,
  retry,
  reschedule,
  viewAttendee,
}) {
  const [preset, setPreset] = useState("Upcoming"),
    [search, setSearch] = useState(""),
    [eventId, setEventId] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [selected, setSelected] = useState(null);
  const filtered = filterHostBookings(bookings, {
    preset,
    eventId,
    search,
    from,
    to,
    zone,
  });
  const events = [
    ...new Map(
      bookings.map((b) => [b.eventId || b.eventTitle, b.eventTitle]),
    ).entries(),
  ];
  const b = filtered.find((item) => item.id === selected);
  const quick = (value) => {
    setPreset(value);
    const [a, z] = quickDateBounds(value, zone);
    setFrom(a);
    setTo(z);
  };
  return (
    <>
      <PageTitle
        eyebrow="YOUR SCHEDULE"
        title="Calendar"
        text={`Meeting list shown in ${zone}. Open a booking to compare host time with EST (UTC−5).`}
      />
      <div className="meeting-filter-bar">
        <label>
          Event
          <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="">All events</option>
            {events.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search
          <input
            placeholder="Search meetings or attendees…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          From date
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPreset("Date range");
            }}
          />
        </label>
        <label>
          Through date
          <input
            type="date"
            min={from || undefined}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPreset("Date range");
            }}
          />
        </label>
      </div>
      <div className="meeting-presets">
        <div className="tabs">
          {[
            "Today",
            "Upcoming",
            "This week",
            "Last week",
            "Past",
            "Cancelled",
            "All",
          ].map((item) => (
            <button
              key={item}
              className={preset === item ? "selected" : ""}
              onClick={() => quick(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <span>Displaying {filtered.length} meetings</span>
      </div>
      <div className={`host-meeting-layout ${b ? "has-selection" : ""}`}>
        <section className="host-meeting-list" aria-label="Filtered meetings">
          {!filtered.length && (
            <div className="empty">
              <CalendarDays size={32} />
              <h2>No meetings match these filters.</h2>
            </div>
          )}
          {filtered.map((item, index) => {
            const date = bookingDate(item.startAt, zone);
            const previous = index
              ? bookingDate(filtered[index - 1].startAt, zone)
              : "";
            return (
              <React.Fragment key={item.id}>
                {date !== previous && (
                  <h3 className="meeting-day-heading">
                    {new Intl.DateTimeFormat("en-US", {
                      timeZone: zone,
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(item.startAt))}
                  </h3>
                )}
                <button
                  type="button"
                  className={`host-meeting-row ${selected === item.id ? "is-selected" : ""}`}
                  onClick={() => setSelected(item.id)}
                  aria-pressed={selected === item.id}
                  aria-label={`${item.eventTitle} hosted by ${item.hostName || "Host"} with ${item.attendeeName || "Invitees"}`}
                >
                  <strong>{item.eventTitle}</strong>
                  <span>
                    {" "}
                    hosted by {item.hostName || "Host"} with{" "}
                    {item.attendeeName ||
                      item.participants?.map((p) => p.name).join(", ") ||
                      "Invitees"}
                  </span>
                  <small>
                    {time(item.startAt, zone)} – {time(item.endAt, zone)} ·{" "}
                    {item.status}
                  </small>
                </button>
              </React.Fragment>
            );
          })}
        </section>
        {b && (
          <aside
            className="host-booking-detail"
            aria-label="Selected booking details"
          >
            <button
              type="button"
              className="secondary"
              onClick={() => setSelected(null)}
            >
              Close details
            </button>
            <h2>{b.eventTitle}</h2>
            <p>
              With {b.hostName || "Host"}
              {b.hostEmail ? ` (${b.hostEmail})` : ""}
            </p>
            <div className="booking-zone-times">
              <p>
                <strong>Host time · {b.timezone || zone}</strong>
                <br />
                {fmt(b.startAt, b.timezone || zone, { year: "numeric" })} ·{" "}
                {time(b.startAt, b.timezone || zone)} –{" "}
                {time(b.endAt, b.timezone || zone)}
              </p>
              <p>
                <strong>EST · UTC−5</strong>
                <br />
                {fmt(b.startAt, EST_ZONE, { year: "numeric" })} ·{" "}
                {time(b.startAt, EST_ZONE)} – {time(b.endAt, EST_ZONE)}
              </p>
            </div>
            {b.cancellationReason && (
              <p className="booking-detail-note">
                <strong>Cancellation reason:</strong> {b.cancellationReason}
              </p>
            )}
            <h3>Attendee details</h3>
            <p>
              {b.attendeeName}
              <br />
              {b.attendeeEmail}
            </p>
            {b.participants?.map((p) => (
              <p key={p.uid || p.email}>
                {p.name} · {p.email} · {p.response || "invited"}
              </p>
            ))}
            {b.notes && (
              <p className="booking-detail-note">
                <strong>Note:</strong> {b.notes}
              </p>
            )}
            {b.answers?.map((answer, i) => (
              <p key={i}>
                <strong>{b.questionLabels?.[i] || `Question ${i + 1}`}:</strong>{" "}
                {answer}
              </p>
            ))}
            {b.hostDescription && (
              <p className="booking-detail-note">
                <strong>Host description:</strong> {b.hostDescription}
              </p>
            )}
            <div className="booking-actions">
              <MeetingEmails booking={b} />
              {b.status === "confirmed" && (
                <PhoneContact instructions={b.meetingUrl || b.locationValue} />
              )}
              {b.status === "confirmed" &&
                /^https:\/\//i.test(b.meetingUrl || b.locationValue || "") && (
                  <a
                    className="primary"
                    href={b.meetingUrl || b.locationValue}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Join meeting
                  </a>
                )}
              <button className="secondary" onClick={() => viewAttendee(b)}>
                View attendee details
              </button>
              <span
                className={
                  "badge " + (b.status === "cancelled" ? "neutral" : "")
                }
              >
                {b.status}
              </span>
              {b.syncStatus === "synced" && (
                <small className="muted">
                  {b.externalIds?.google
                    ? "Google Calendar synced"
                    : b.externalIds?.microsoft
                      ? "Outlook calendar synced"
                      : "No external calendar appointment linked"}
                </small>
              )}
              {b.syncStatus === "error" ? (
                <button className="danger-text" onClick={() => retry(b)}>
                  <RefreshCw size={14} />
                  Retry calendar sync
                </button>
              ) : b.syncStatus === "pending" ? (
                <small className="muted">Calendar sync pending</small>
              ) : null}
              <button className="text-button" onClick={() => download(b)}>
                <Download size={15} />
                Calendar file
              </button>
              {reschedule && b.status === "confirmed" && b.startAt > Date.now() &&
                !b.participants?.length && (
                  <button className="secondary" onClick={() => reschedule(b)}>
                    Reschedule attendee
                  </button>
                )}
              {b.status === "confirmed" && b.startAt > Date.now() && (
                <button className="danger-text" onClick={() => cancel(b)}>
                  Cancel
                </button>
              )}
            </div>
          </aside>
        )}
      </div>
    </>
  );
}
