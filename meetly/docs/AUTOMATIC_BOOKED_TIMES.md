# Hide SAMAY bookings before a student selects a slot

The booking calendar now loads scheduler_public_busy directly from the calendly Firestore database, filters booked/buffered intervals before rendering, and subscribes to booking changes. No interval refresh and no Google Calendar call is needed to hide a SAMAY booking. Busy times apply across all events for the selected host. Cancellations release times; reschedules move the busy interval. Daily host booking limits are also applied. A rescheduling student ignores their own current booking.

The new collection contains only host UID, timing, timezone and expiry information, never attendee details, notes, meeting links or private booking tokens. Book and Reschedule write this projection in the reservation transaction; Cancel removes it. A new schedulerBookingBusy trigger maintains other booking changes and reads the latest source document so delayed events cannot restore a stale booking.

Existing current/upcoming bookings are initialized once per host when schedulerPublicPage/schedulerPublicEvent runs. This first initialization can take longer on hosts with a large booking history. Future initial loads read the public collection directly. schedulerReminders removes expired projections in batches; today's completed meetings remain for accurate daily limits.

## Required rules (user-managed)

Within your calendly database rules, allow public reads of scheduler_public_busy, with all browser writes denied. For example:

match /scheduler_public_busy/{id} {
  allow read: if true;
  allow write: if false;
}

Keep scheduler_busy_initialized server-only. Do NOT expose scheduler_bookings. The frontend reports a load error if public busy reads are denied; it will not silently display known-stale choices. Existing scheduler_public_events rules remain required. No composite index is added: the public query uses only hostUid, and initialization uses only ownerId. Automatic single-field indexing must remain enabled for those fields and expiresAt.

## Deployment

Copy existing-functions/scheduler.cjs to your existing backend functions/scheduler.cjs, preserving separate local customizations, then deploy:

firebase deploy --only functions:schedulerBook,functions:schedulerReschedule,functions:schedulerCancel,functions:schedulerSaveEvent,functions:schedulerPublicPage,functions:schedulerPublicEvent,functions:schedulerBookingBusy,functions:schedulerReminders --project usmlesarthi-residency-match

Deploy Hosting too. Open the host's booking page once after deployment to initialize existing bookings. Ensure the new public read rule is in place before testing.

The final external calendar and transaction checks still run when selecting/submitting a time, to catch external changes and concurrent bookings. External Google-only events are not cached by this feature. No live booking or email was created during testing.
