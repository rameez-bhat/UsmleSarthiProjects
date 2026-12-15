# Sarthi Streaming — Phase 1

React / TypeScript / Firebase. Existing project: usmlesarthi-residency-match. Named database: sarthistreaming, region us-central1.

## Local setup

1. Copy `.env.example` to `.env.local` and enter your existing Firebase web app configuration.
2. Run `npm install`, `npm run dev`. Use `/admin` for the admin workspace.
3. Run `npm run format` and `npm run build` before deployment.
4. In `functions`, run `npm install` and `npm run build`.

## Deployment

Use `firebase use usmlesarthi-residency-match` and configure a dedicated Hosting target `streaming` using `firebase target:apply hosting streaming YOUR_HOSTING_SITE_ID`.
Deploy only the streaming function with `firebase deploy --only functions:streamingAdmin` and the dedicated hosting target with `firebase deploy --only hosting:streaming`. The named database rules deny direct client access; review firebase.json before deploying rules and never overwrite default database rules.

## Authorization and limitations

Administrator authorization temporarily requires the trusted custom claim `streamingAdmin: true`. A trusted administrator must provision it using Admin SDK while preserving existing claims. Do not set it from the browser. Existing UsersRoles structure and user document ID to Auth UID mapping must be confirmed before replacing this gate. User listing reads only the first 100 records from default Users; filtering is local. Groups and grants are also limited to 100 in the admin list. Viewer group access is checked on the server. Manual grants support multiple groups and revocation. No subscriptions, external grant API, video upload, playback, video-group membership editor or analytics yet. No live Firebase testing performed. No secrets included.

## Multi-provider upgrade

Keep your existing frontend .env and Firebase hosting target mapping. Run `npm ci` in root and functions. Create a new random encryption secret once: `openssl rand -hex 32 | firebase functions:secrets:set STREAMING_CONFIG_ENCRYPTION_KEY --data-file=- --project usmlesarthi-residency-match`. Never rotate/delete this secret without migrating encrypted credentials. Keep both existing Bunny secrets. Deploy only `functions:sarthistreaming:streamingAdmin`, then build and deploy `hosting:streaming`. Existing Firestore rules deny all client access; retain them. Settings saves encrypted credentials in StreamingSettings/providers. Admin and SuperAdmin can change settings; CustomerSupport cannot. Disable means no new uploads; existing playback remains available. Bunny settings fall back to existing secrets and library. Do not change library/account/signing settings to a different account if existing videos depend on them. Mux requires API token ID/secret and signing key ID/private key (PEM or base64 PEM). Cloudflare requires account ID, Stream API token, and customer code (without customer- prefix). Enable signed playback on Bunny library. Mux and Cloudflare new uploads are signed-only. Cloudflare direct multipart uploads limited to 200 MB in this implementation; Mux uses direct PUT, Bunny uses TUS. Refresh encoding status manually in Videos; import remains Bunny-only. No live provider tests performed.
