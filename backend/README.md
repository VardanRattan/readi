# Local email OTP authentication

The workspace API requires a valid email OTP session. Add only trusted addresses
to `AUTH_ALLOWED_EMAILS`; all allowlisted addresses share this local workspace
and its SQLite data.

1. Copy `.env.example` to `.env.local`.
2. Generate an `AUTH_SECRET` locally with
   `python -c 'import secrets; print(secrets.token_urlsafe(32))'` and put it in
   `.env.local`.
3. Keep provider SMTP credentials in `.env.local` only. For a fully local
   development flow, point SMTP at a local mail sink such as Mailpit; no email
   service credentials are needed in that setup.
4. Start the backend from this directory with
   `uvicorn app.main:app --host 127.0.0.1 --port 8002 --env-file .env.local`.

The OTP is six digits, expires after ten minutes, is single-use, and is limited
to five sends per address per hour and five verification attempts. Sessions are
stored as hashes in the local database and sent as HttpOnly, SameSite=Lax
cookies. Set `AUTH_COOKIE_SECURE=true` when serving the frontend over HTTPS.
When using a tunnel, add its exact frontend origin to `CORS_ALLOWED_ORIGINS`.
SMTP settings are intentionally not supplied; do not put real credentials in
source control or send them through chat.