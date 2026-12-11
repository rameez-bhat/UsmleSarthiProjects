# Confirm slots outside availability

When the schedule builder contains complete date/time selections outside the host's saved Availability, it displays a confirmation dialog. Yes includes those times as event-specific exceptions; Cancel keeps only the times within Availability. Editing the candidate schedule or loaded Availability requires a new confirmation. Clicking outside the dialog does not close it.

Publishing still requires Save. Google calendar checks, existing booking conflicts, permissions and cancellation rules are unchanged. Confirming an exception does not change the host's weekly Availability. Each approved row stores availabilityOverride: true; normalized server slots preserve this flag. SaveEvent and delegated SaveOwnSlots permit these explicit exceptions. Booking from a public page cannot create exceptions.

Update existing-functions/scheduler.cjs in the existing backend functions folder and deploy schedulerSaveEvent and schedulerSaveOwnSlots. Build/deploy Hosting too. No database migration required. Existing rows remain unchanged.
