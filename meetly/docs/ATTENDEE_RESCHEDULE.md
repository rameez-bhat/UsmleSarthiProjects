# Reschedule a group attendee

Open Calendar, select the attendee's booking, then choose Reschedule attendee.
Choose another available date and time with the same host, and confirm the reschedule.
The original booking ID, attendee identity, answers and notes are retained. Other
bookings are untouched. Existing availability, booking notice, rescheduling window,
transactional conflict checks and calendar/email sync apply. The original time stays
reserved until the replacement is successfully confirmed.

This applies to individual attendee bookings made through group host booking links.
Shared meetings with a participants roster are excluded from this button; this update
does not split a shared meeting or move its whole roster.

## Update

Frontend: use the updated source, retaining your working Firebase/environment settings.

```sh
npm run build
firebase deploy --only hosting:usmlesarthischeduling --project usmlesarthi-residency-match
```

Existing shared backend: copy existing-functions/scheduler.cjs into the existing
backend functions/scheduler.cjs, retaining your unrelated functions and local settings.
Then run from that backend project:

```sh
firebase deploy --only functions:schedulerReschedule --project usmlesarthi-residency-match
```

The standalone ESM functions/index.js has the same permission update. No database
migration is required. This package has not been deployed to the live project.

Validation: production build, 116 backend tests and 10 focused frontend tests pass.
The full existing frontend suite has 23 failures; all 23 also reproduce against the
unmodified December 3 source archive. Live calendar/email integration needs a check
after deployment.
