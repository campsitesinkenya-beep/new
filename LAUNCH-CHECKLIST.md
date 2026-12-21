# Campsites in Kenya release checks

## Verified on 20 December 2026

- The connected production database received the launch controls migration. Rolled-back database tests covered partial refund revocation, settlement replay and restricted access. Application tables have RLS enabled. Eleven managed auth tables without RLS had no direct client read grants. Review security definer grants and repeat with two real accounts before launch.
- No secret or committed environment file was identified in the commits reviewed. This was a limited search. No keys were rotated. Audit all branches and hosting logs, revoke and replace any exposed secret.
- The app has no model endpoint. AI throttles, response handling and provider caps were not tested or configured.

## Release gates

1. Set SUPABASE_PUBLISHABLE_KEY in HCode. Check the Auth redirect allowlist, token refresh, reset expiry and reuse. Enable leaked password protection and check provider limits. App throttles are per instance. Test origin handling behind HCode. Validate direct storage writes separately from gateway signature checks.
2. Test logged-out and fresh private sessions, different account IDs, admin denial, repeat submissions, empty screens and account deletion including storage cleanup and backup retention. Review privacy and terms with the operator.
3. Rehearse signup through checkout in test mode. Check signed webhook delivery, failed charges, duplicate callbacks, full and partial refunds. Reconcile missed events against Paystack. A live purchase requires cardholder participation.
4. Test a low-end Android and iPhone Safari, metadata and X previews. Verify campsite views, WhatsApp clicks and booking requests against dashboard counts. Check SPF, DKIM, DMARC, SMTP and inbox delivery.
5. Assign an operator for server logs and failed Actions notifications. Enable the uptime workflow on the default branch and simulate an outage in staging. Verify backups in Supabase and restore to an isolated project. Record restore time and validate row counts and access policies.
6. Keep the previous compatible HCode build ready. Rehearse a timed rollback under five minutes in staging. Pause new checkouts if affected, restore the known safe build with matching configuration, retain database refund protections, check health, search, sign-in and webhook reconciliation. Use a forward fix if the previous build lacks these safeguards.
7. Divide monthly hosting, database, storage, egress, email, monitoring and payment fees by monthly active users. Measure traffic and model higher volume using contracted rates before scaling.
