# Booking summary, host calendar and cancellation reasons

## Student booking page

The selected host summary shows the event title, host name and email from that event's public host contact map. Missing emails are omitted instead of printing undefined. The selected host's description appears below it. Times use AM/PM. PublicPage and PublicEvent resolve only participating hosts' scheduler profiles; no default Users profiles or private booking details are exposed.

## Host Calendar (Bookings menu)

Event, attendee/meeting search and inclusive From/Through date filters work together. Today, Upcoming, This week (Monday–Sunday), Last week, Past, Cancelled and All presets are available. Meetings are grouped by date in a compact chronological list. Selecting a row opens a side details panel, stacking below the list on mobile. Existing attendee-detail, email-status, joining, calendar-file, cancellation and sync-retry actions are retained.

The list's dates use the signed-in host profile's timezone. Selected details show the booking's saved host timezone and equivalent fixed EST (UTC−05:00, Etc/GMT+5). This is deliberately fixed standard time, not daylight-adjusted America/New_York. Both are formatted in 12-hour AM/PM.

## Host cancellation

A signed-in assigned host or organizer must enter a nonblank reason. The server requires it and records reason, actor, UTC timestamp and original event time in the audit log. Attendee cancellation emails state the host cancelled and include the reason, escaped as plain text. Such host cancellation notices are sent to attendees even if ordinary meeting email toggles are disabled. Joining buttons are omitted.

The existing sync job deletes the linked Google/Outlook/Zoom resource through the connected host account. Cancellation notification is queued before external cleanup so a provider failure does not suppress it; deterministic mail IDs prevent duplicate notices on retry. Calendar errors remain visible and retryable. The SAMAY booking remains in Cancelled history and its public slot reservation is released immediately. It is not deleted from audit history.

## Deployment

Replace backend functions/scheduler.cjs with existing-functions/scheduler.cjs, preserving separate local customizations. Deploy:

firebase deploy --only functions:schedulerPublicPage,functions:schedulerPublicEvent,functions:schedulerCancel,functions:schedulerSyncBooking --project usmlesarthi-residency-match

Deploy Hosting too. No new indexes or collections are needed beyond previous releases. Existing calendar integrations must remain connected for external deletion. No live booking was cancelled and no email was sent during implementation.
