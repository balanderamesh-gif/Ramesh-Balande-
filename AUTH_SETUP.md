# Advocate Guide Authentication

This repository started as a static HTML site. This change adds a Supabase-powered email/password account UI for the website and a shared backend contract for the future Android client.

## Current implementation status

- Website registration, email confirmation, sign-in, password reset, session restore, and sign-out UI are implemented in `auth.js`.
- The website client uses Supabase Auth with PKCE and the Supabase JS SDK.
- `auth-config.js` contains placeholders only. Authentication will remain disabled until a real Supabase project URL and publishable key are configured.
- `supabase/schema.sql` defines a minimal free-member profile table with Row Level Security.
- No Android project exists in this repository yet. Android setup instructions are in `ANDROID_AUTH.md`.
- No credentials, service-role keys, SMTP passwords, or user passwords are committed.

## Configure Supabase

1. Create a Supabase project.
2. In Authentication > Sign In / Providers > Email, enable email/password and keep email confirmation enabled.
3. Configure the Site URL and allowed Redirect URLs for the exact website origin (for example, your deployed HTTPS domain and your local development origin).
4. Configure a production SMTP provider before launch. The built-in email sender is rate-limited and best-effort.
5. Run `supabase/schema.sql` in the Supabase SQL Editor.
6. Copy the Project URL and publishable key from the Supabase project Connect/API settings into `auth-config.js`. The publishable key is intended for clients; never use a secret/service_role key here.
7. Deploy the site over HTTPS and test registration, verification, login, password recovery, session restore, and logout.

## Security

- Supabase Auth stores/verifies passwords; this repository never stores raw passwords.
- Supabase issues signed JWT access tokens and refresh tokens; the SDK manages the session lifecycle.
- The browser SDK persists the session in browser storage. Protect the site against XSS: avoid untrusted HTML injection, keep dependencies updated, and deploy a restrictive Content Security Policy. For higher-assurance production use, move to a server-rendered/backend-for-frontend design with HttpOnly, Secure, SameSite cookies.
- The publishable/anon key is not a secret. Database security depends on RLS.
- Never expose the Supabase secret/service_role key in website or Android code.
- Add rate limits, CAPTCHA/bot protection, and custom SMTP before public launch.
- Keep the profile table's RLS enabled. Test that one user cannot read or update another user's profile.

## Request flow

1. Client calls Supabase Auth signUp/signInWithPassword.
2. Supabase Auth validates credentials and, for signup, sends an email confirmation.
3. The user confirms the email through the configured redirect.
4. The SDK completes the PKCE flow and stores the session.
5. Requests to protected Supabase tables carry the user's JWT.
6. Postgres evaluates RLS policies using auth.uid(); a user can access only their own profile.
7. Sign-out clears the local session; refresh tokens can no longer be used from that client session.

## Free access policy

All successfully registered users receive `membership_tier = 'free'`. There is no payment gateway or premium role in this implementation. Do not use client-editable metadata to grant administrative privileges.

## Important limitations

This repository change is a code foundation, not a live deployment. It cannot authenticate until a Supabase project is created and configured. The repository currently has no Android source, so the Android app itself must be created separately and configured with the same Supabase project. Domain ownership, SMTP setup, Play Store account, signing keys, and deployment approvals are external prerequisites.
