# Hosted adult signup

The hosted app uses one-time email codes and activates new accounts only after Stripe Identity reports verified adult eligibility. The existing local login remains available when hosted mode is off.

The hosted database initializer applies the additive schema upgrade before the server starts. The hosting service needs these environment variables:

| Variable | Value |
| --- | --- |
| `SERVE_FRONTEND` | `true` to serve the React build and require hosted sign-in |
| `PUBLIC_APP_URL` | The application's HTTPS URL for returning from Stripe |
| `RESEND_API_KEY` | Server-side sending key |
| `SIGN_IN_FROM` | Email address on a verified sending domain |
| `STRIPE_IDENTITY_SECRET` | Live Stripe key permitted to create and redact Identity verification sessions |
| `STRIPE_IDENTITY_RESULTS_KEY` | Live restricted Stripe key with Identity Verification Results and Recent Detailed Verification Results read access |
| `DATABASE_URL` | Private PostgreSQL connection string |
| `JWT_SECRET` | Unique server secret of at least 32 characters |

Use an app origin controlled by SKYNZ. Do not place secrets in frontend variables. Without the providers configured, hosted signup is closed and the original password endpoints return HTTP 410.

Stripe processes the ID and matching selfie on its hosted page. SKYNZ reads the verified date of birth in memory to compute the 18+ result and requests redaction of the completed Stripe session. SKYNZ does not fetch document or selfie files. Review redaction errors and incomplete sessions in Stripe. Email codes expire after 15 minutes, are single-use, and are stored as keyed digests while pending.
