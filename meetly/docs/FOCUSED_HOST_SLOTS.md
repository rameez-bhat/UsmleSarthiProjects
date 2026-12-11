# Focused group host slot editor

Opening Manage slots from a group host tile now hides the host picker and general event controls, including other hosts' locations, audience, questions and notification settings. Only that host's saved appointments and schedule builder are shown. The normal full event editor remains available through Group settings.

Preview times display in 12-hour AM/PM format. Time values remain HH:mm internally for scheduling calculations. A host's selected schedule timezone is saved per event in hostScheduleTimezones. Older events fall back to the timezone of that host's saved slots, then their Availability timezone, then the organizer/default timezone. Changing the schedule timezone applies to newly added choices; existing saved appointments keep their own timezone.

Update backend functions/scheduler.cjs from existing-functions/scheduler.cjs. Deploy schedulerSaveEvent and schedulerSaveOwnSlots, then build/deploy Hosting. Preserve any separate local backend customizations when replacing the bundle. Existing events require no migration.
