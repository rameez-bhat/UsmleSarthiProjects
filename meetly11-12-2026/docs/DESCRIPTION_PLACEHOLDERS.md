# Placeholders in custom emails and descriptions

Supported in custom attendee email messages, event descriptions and per-host descriptions:
{{student_name}}, {{student_email}}, {{host_name}}, {{host_email}}, {{event_name}}, {{meeting_time}}, {{meeting_link}}.

Email values come from the actual recipient and booked host. Group recipients get their own student email rather than another attendee's details. Rendered values are escaped in HTML and retain line breaks. Cancellation emails do not resolve meeting_link to a joining URL. Unknown placeholders remain unchanged.

The public booking page resolves known host and event placeholders, the selected time, and the signed-in visitor's own identity where available. Guest student placeholders and private meeting links remain literal placeholders until email rendering after booking. Descriptions saved before this release also gain support when a subsequent email uses those stored templates; delivered emails are not changed.

Example host description:
Hello {{student_name}} ({{student_email}}).
Your host is {{host_name}}. Contact: {{host_email}}.
We will discuss {{event_name}} at {{meeting_time}}.

Replace your existing backend functions/scheduler.cjs with existing-functions/scheduler.cjs, preserving separate local customizations. Deploy:

firebase deploy --only functions:schedulerSyncBooking,functions:schedulerReminders,functions:schedulerRegistration --project usmlesarthi-residency-match

Deploy Hosting too. No new database fields, migrations, indexes or rules are required.
