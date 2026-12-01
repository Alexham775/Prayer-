# Church membership and prayer sharing — proposed design

Status: design only. No database migration, cloud connection, or production data. The current app uses local browser storage; do not upload its existing requests automatically.

## Data model
Use authenticated user IDs from the identity provider, never a client-supplied actor ID.
- churches(id UUID, name, created_at)
- memberships(church_id, user_id, role [owner, moderator, member], status [pending, active, revoked], joined_at); composite primary key (church_id,user_id).
- invitations(id, church_id, token_hash, expires_at, consumed_at, intended_user_id); server-only access; single-use, short-lived tokens.
- personal_requests(id, owner_id, title, detail, category, status, created_at, updated_at): private by default.
- church_requests(id, church_id, author_id, title, shared_detail, category, status, moderation_status, created_at, updated_at): separate explicitly approved copy, not a pointer granting access to a personal request.
- church_request_updates(id, church_id, request_id, author_id, shared_detail, created_at): composite foreign key (church_id,request_id) to church_requests(church_id,id).
- prayer_preferences(user_id, church_id, request_id, frequency, priority, last_prayed): private per-member settings, composite foreign key to church request.
- membership_audit(id, church_id, actor_id, target_id, action, created_at): restricted administrative metadata, never prayer text or invitation secrets.

Use foreign keys, role/status constraints, unique composite keys, and indexes on membership user/church and request church/status. Personal journals, contact details, outreach drafts and prayer history stay private; church moderators do not gain access to them.

## Authorization contract
Enable row-level security on every exposed table before granting access; default deny. For PostgreSQL/Supabase, use authenticated identity (auth.uid()) and narrowly scoped membership checks. Avoid recursive membership policies; if a SECURITY DEFINER helper is needed, use a fixed empty search_path, fully qualified identifiers, a non-login owner, revoke public execute, and grant only the required role. Never ship service-role credentials to a browser.

| Action | Permission |
| --- | --- |
| Read personal requests/journal/preferences | Owner only |
| Read published church requests and updates | Active membership in that church |
| Read pending church submission | Its author or active moderator/owner of that church |
| Submit church request | Active member; author and church bound server-side |
| Publish/reject submission | Active moderator/owner in same church |
| Edit or withdraw own shared submission | Active author; edits return to pending review |
| Change roles, invite, revoke membership | Authorized server transaction; owner only for role changes |
| Read membership audit | Active owner of same church |

No direct client writes to membership roles/status, invitations, moderation state, audit, author IDs or tenant IDs. Use transactional server operations with explicit authorization and field allowlists; prevent removal/demotion of the final active owner with locking. Every update must enforce both old-row visibility and new-row constraints. No anonymous church list access. Do not rely on hidden UI controls or cached JWT roles for revocation.

## Sharing workflow
1. Create a personal request or compose a church-only submission.
2. Show exact shared text and church audience; obtain explicit confirmation that sharing is appropriate and authorized by the person concerned.
3. Submit for moderation. Exclude private notes, phone numbers and journal entries by default.
4. Moderator publishes; active members can add it to their own rotation without copying private content.
5. Author may withdraw the shared copy. Revocation/withdrawal prevents future server reads immediately; previously seen or exported information cannot be recalled.
6. Keep personal and church status separate. No automatic propagation of personal updates or outreach.

## Required acceptance tests (fictional accounts only)
- Member A in Church A cannot read, insert, update or delete Church B records, even with guessed IDs.
- Pending, revoked and anonymous users cannot read published church requests.
- Moderator cannot read another member's personal requests, journal or contact history.
- Member cannot self-promote, forge author IDs, change tenant IDs, or publish their own submission.
- Cross-tenant update and preference foreign keys reject mismatches.
- Concurrent owner removal cannot leave a church without an owner.
- Expired, reused or wrong-recipient invitation fails; simultaneous redemption succeeds at most once.
- Withdrawal hides request and updates; revoked users cannot read via cached membership claims.
- Private preferences and prayer completion do not appear in church-wide exports.
- Local prototype data is not synced without explicit user selection and consent.

## Implementation order
First create an isolated development database and migration with deny-by-default policies; run adversarial tests as actual authenticated roles (not service role). Then implement invitation and moderation transactions, explicit share UI, and member rotation integration. Add retention/deletion rules, audit review and session/cache invalidation before any real prayer data. No production rollout until authorization tests pass and privacy review is complete.

Open decisions: church owner onboarding, retention periods, moderator review staffing, and whether members can see a church directory. Default to no directory and no public sharing until approved.
