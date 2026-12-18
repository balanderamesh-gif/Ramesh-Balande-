# Android authentication integration (Kotlin)

The Android application is not present in this repository yet. When the Android Studio project is created, connect it to the SAME Supabase project used by the website.

## Dependencies

Use the current stable versions from the official Supabase Kotlin installation guide:
https://supabase.com/docs/reference/kotlin/installing

Add the Supabase BOM and the Auth module, plus the required Ktor Android client engine. Keep dependency versions aligned with the official guide rather than copying an old pinned version.

## Client configuration

Use the Supabase Project URL and publishable key only. Do not embed the secret/service_role key in the APK. A publishable key is not a user credential; RLS and JWT validation protect database access.

## Flow

- Sign up with email/password and set emailRedirectTo to an app-owned HTTPS App Link or a verified deep link.
- Require email confirmation in the Supabase Auth settings.
- Sign in with email/password after verification.
- Let the Supabase Kotlin SDK persist and refresh the session using its supported storage configuration.
- On sign-out, call Supabase Auth signOut and clear app-local account state.
- Use the same user UUID and profile row as the website; the database RLS policy scopes profile access to auth.uid().

## Android acceptance tests

1. Register on web, verify email, then sign in on Android with the same credentials.
2. Register on Android, verify email, then sign in on web.
3. Reset password on web and verify the new password works on Android.
4. Sign out on either client and verify that client no longer accesses protected data.
5. Confirm user A cannot read or update user B's profile.
6. Verify unverified email cannot access authenticated features.

Follow the official Android Kotlin quickstart:
https://supabase.com/docs/guides/getting-started/quickstarts/kotlin
