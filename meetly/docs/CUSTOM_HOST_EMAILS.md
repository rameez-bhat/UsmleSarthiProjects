# Event and host-specific attendee emails

## Organizer

Open event Settings to edit the attendee confirmation message for that event. Use Use sample template to load editable text, and Preview attendee email to review it. For a group, open a host's Manage slots screen: Description for this host and the host-specific email editor appear above that host's schedule. Each host may have different content. A blank host message inherits the event message; a blank event message uses SAMAY's default.

## Delegated host

Hosts who have permission to manage their own slots can edit their description and attendee message from Manage your slots. Their server endpoint updates only their own entries. General event text and other hosts' text remain unchanged.

## Email behavior

The selected host's description and chosen message are copied into new booking snapshots. The email includes the general event description and that host's description, plus meeting time, joining instructions, questions/answers and calendar buttons. Custom text replaces the normal introductory confirmation/reschedule text; reminders, cancellations and invitation wording keep their normal messages. The custom editor supports plain text and line breaks, not raw HTML. Placeholders: {{student_name}}, {{host_name}}, {{event_name}}, {{meeting_time}}, {{meeting_link}}.

Existing bookings are not backfilled. Previously queued or delivered mail is unchanged. No email is sent while editing or previewing a template. Saving without a schedule change does not itself send an email.

## Deployment

Copy existing-functions/scheduler.cjs to the existing backend functions/scheduler.cjs, preserving any separate local customizations (including your WhatsApp-only phoneInstructions if changed locally). Keep the existing index export.

firebase deploy --only functions:schedulerSaveEvent,functions:schedulerSaveOwnSlots,functions:schedulerBook,functions:schedulerReschedule,functions:schedulerSyncBooking,functions:schedulerReminders,functions:schedulerRegistration --project usmlesarthi-residency-match

Build and deploy Hosting too.
