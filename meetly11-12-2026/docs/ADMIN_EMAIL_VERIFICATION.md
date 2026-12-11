# Admin email verification

Administration → Manage a host or user → select account → Verify email → Confirm verification.

Only a verified Admin, CustomerSupport or SuperAdmin may act. Managed sessions are blocked. The server checks the current UsersRoles role and active Firebase Auth account, records actor, target, email and timestamps in scheduler_audit, then sets Firebase Authentication emailVerified. This affects the shared account across sites, not separate profile fields. Ask the user to sign out and sign in again.

Replace backend scheduler.cjs with existing-functions/scheduler.cjs, preserving local customizations. Deploy schedulerAdminVerifyEmail and Hosting. No new indexes or rules.
