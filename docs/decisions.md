# Decisions

Short record of product and technical decisions, newest first. Each one says what we chose and why.

## 2026-12-06: Password reset links verify on Save

The reset email links to `/reset-password?token_hash=…&type=recovery`. The page uses the code only when the person
presses Save, so mail apps that open links to scan them can't use it up, and the link works in any browser. Links
that Supabase already signed in from (the default email) still work.

## 2026-12-05: Every household activity is a notification

- **The bell lists everything that happens:** a share sent or confirmed, the provider paid, a new bill, a chore
  given to someone or finished, and housemates joining or leaving. The database makes these with triggers, so every
  screen and function is covered. The person who did it isn't notified.
- **Filters:** All, Activity, Reminders (Remind, bills 2 days before, chores on the day) and Requests (join
  requests, admin only). Unread counts show on the filters. Tapping a notification marks it read and opens the bill
  or chore; **Mark all as read** clears the rest. Opening the bell no longer marks everything read.
- **Activity never shows on Home.** Home keeps its cards for join requests and Remind only, and the bell's dot.
- **Only Remind is emailed.** Activity stays in the app.

## 2026-12-03: Emails (Phase 7)

Emails go through Resend from two Supabase Edge Functions. The Resend key and sender address are Supabase
function secrets (`RESEND_API_KEY`, `EMAIL_FROM`), never in the repo. Sign-up and password emails use Resend as
Supabase Auth's custom SMTP.

- **Send invite emails each address its own invite**: single use, 7 days, made by `create_email_invite`. Any member
  can invite, up to 20 email invites per household per day (Resend's free plan sends 100 a day in total). Joining
  still needs the admin's approval.
- **An email invite also lets that address sign up**, without adding it to `allowed_signups` by hand.
- **Reminder emails:** bills 2 days before they're due (to everyone who hasn't sent or paid; the payer is reminded
  to pay the provider), chores on the morning they're due, and an email whenever the payer taps Remind. Nothing goes
  out before 8 am in the household's time zone. Profile's Notifications, Bill reminders and Chore reminders switches
  control them.
- **Each email goes out once.** `reminders_sent` records it before sending, and the record is removed if Resend
  fails so the next run tries again.
- **pg_cron wakes the worker every 5 minutes**, and a Remind wakes it straight away. The worker only accepts calls
  carrying a secret that was generated inside the database vault.
- **Every reminder email has a one-click "turn off all emails" link** (`/unsubscribe`, no sign-in needed). It
  switches Notifications off, and the person can turn them back on in Profile.
- **Not yet emailed:** join requests and decisions, and "email this report". They stay in the app for now.

## 2026-12-01: v6 design update

Follows `docs/design/v6-screen-map.pdf`. Where its tables and its newer screenshots disagree, the screenshots and the
"Changes since" section win. The v6.4 style guide it mentions wasn't available, so colours were sampled from the screenshots.

- Cooler grey palette, solid sheets (grey surface, white cards), simplified bill cards.
- Invite and Reports are pages with their own address, and the calendar is part of Schedule's address, so the
  phone's Back button closes them.
- **Font choice is saved on the phone**, not in the database, so this update needs no migration.
- **Kept although the design doesn't show them:** the theme picker (Profile > Settings), resetting the invite link,
  removing a housemate, and join requests and reminders on Home.
- **Placeholders, as in the prototype:** editing the household shows a toast. "Send to email" on a report waits for
  Phase 7, and "Send invites" opens the person's own email app until then.

## 2026-11-22: v5 redesign

The app now follows the v5 prototype, screen map and style guide in `docs/design/`. All earlier features stay.

- **Two-step payments.** A housemate taps Pay, sends the e-Transfer, and marks it **Sent**. The person who paid
  the bill then **confirms** it, and only then is it **Paid**. The payer can also mark someone paid directly, or
  undo either step. A bill's split can't be edited once anyone has sent or paid, and such a bill can't be deleted.
- **Reminders are in the app for now.** The payer can remind people who haven't paid, at most once per person
  per bill per day. Reminders appear in a bell on Home and arrive live. Emails come in Phase 7, and so does
  "email this report".
- **Four tabs:** Home, Schedule (bills and chores by period, with a calendar), Household and Profile. A + button
  adds a bill or a chore. Old links (`/bills`, `/calendar`, `/chores`) redirect.
- **Reports** (Household → Reports) cover personal or household payments for a month or a date range, with a
  CSV download. Payments are grouped by the bill's due date.
- **Sign-up** now starts with intro slides and a privacy step, and asks for the person's e-Transfer details after
  sign-up. Profiles gain a full name, one `etransfer` field (email or phone) and the date privacy was accepted.
- **Themes** are Forest (default), Night and Lilac. Saved old names are mapped (lime/sage → Forest, midnight →
  Night, pop → Lilac).
- **Left out for now:** Apple/Google sign-in, and photo avatars (initials for now).

**Why additive:** the migration only adds columns, functions and a `notifications` table, so the current live app
keeps working until this branch is merged. The old profile columns (`etransfer_email`, `phone`, `bank_name`) and
old theme names can be removed after that.

## 2026-10-31: Live updates, receipts and the installable app (Phase 6)

- **Live updates use private broadcast channels**, not "postgres changes". The database sends a tiny
  "this table changed" message to `household:<id>` (and `user:<id>` for join decisions); the app then re-reads
  through normal RLS-protected queries. Only members can listen, so no data from other households ever reaches
  a phone. The app still re-checks every 60 seconds and when it comes back on screen, as a backup.
- **Receipts** live in a private `receipts` bucket (5 MB, photos and PDFs). Photos are shrunk on the phone first.
  Housemates can view them through 60-second links. Deleting or un-paying a bill doesn't remove the file yet.
- **Monthly bills** are created by a nightly database job (06:15 UTC), as well as when the app opens.
- **Installable app without the vite-plugin-pwa package:** a hand-written manifest, icons and a service worker
  that caches nothing (stale balances offline would be worse than a spinner). Avoids a new dependency.

## 2026-10-24: Joining a household needs the admin's approval

**Decision**

- Whoever creates a household is its owner, shown in the app as **Admin**.
- Anyone with an invite link, QR code or typed code can **ask** to join, but must sign up or log in first.
- The admin sees each request on the dashboard (a card on Home and the bell) and approves or declines it.
  Approving adds the person as a member. A declined person sees "Request declined" once.
- One household per person, 8 members max, one pending request per person (a new request replaces the old one).
- Invite links last 7 days. Any member can share the link; only the admin can reset it (which kills the old link).
- The admin can remove a housemate. An admin who leaves must pick the next admin; the last person leaving closes
  the household.

**Why:** an invite link can be forwarded. Approval means only people the admin recognises get in, and the
request shows the person's name and email so the admin can tell who it is.

**Changes from the plan (section 8):** `accept_invite` became `request_to_join` + `decide_join_request`. Because every
join is approved, a link no longer needs a tight use limit (it allows 50 requests, as a spam guard).

**Later**

- Email notifications for new requests and decisions arrive with custom email in Phase 7 (needs a domain).
  Since Phase 6, requests and approvals show up instantly through Realtime.
- The Email tab on the invite screen opens the person's own email app with the link filled in.

## 2026-10-24: Phase 1 ports the prototype as-is

UI/UX changes the team has planned come after the port, on top of the React components. Signed-in people see
their real household with empty bills and chores until Phases 4–5; `/demo` shows the full prototype with sample
data for design review.

## 2026-10-23: Invite-only signups and email confirmation off

Signups are limited to emails in `allowed_signups` (a Before User Created hook). Email confirmation is off until
custom SMTP exists, because Supabase's built-in email only reaches the Supabase team.
