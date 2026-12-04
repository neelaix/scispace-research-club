# ANIMATE & DOMINATE 2026 — Google Apps Script Setup

This is a **separate** Apps Script deployment and spreadsheet from Q-Connect.
Nothing here touches the existing Q-Connect integration.

It handles animator team registration, individual viewer registration, payment
screenshot storage, manual approval, Team/Audience ID generation and per-team
Drive submission folders.

---

## What GAS does

- `saveLead` — Step 1 team details → `LEADS` buffer tab
- `uploadScreenshot` — payment screenshot → Drive payment folder (team + viewer)
- `savePending` — Step 2 team row → `Team_Registrations` with `PENDING` status
- `get` / `list` / `stats` — read helpers for the website and Sheet
- `approveTeam` — atomically allocates `TEAM-ANIM-2026-001…` and creates
  `TEAM-ANIM-2026-XXX_<team-slug>` inside the submissions parent folder
- `rejectTeam` — marks an application `REJECTED` and frees a slot
- `saveAudiencePending` — viewer row → `Individual_Registrations` with `PENDING`
- `getAudience` — fetch a viewer row by `audienceId`
- `listAudience` — paginated audience list, optional `query`
- `statsAudience` — confirmed/pending audience counts plus capacity
- `approveAudience` — marks an audience pass `CONFIRMED`
- `rejectAudience` — marks an audience pass `REJECTED` and frees a seat

## What GAS does NOT do

- It never processes payments
- It never auto-verifies screenshots
- It never sends emails (organisers email IDs + Drive links manually)

---

## Setup (one-time, ~5 minutes)

### 1. Resources (already provisioned for this project)

| Resource | ID |
|---|---|
| Spreadsheet | `1c6gh-A9VQFYk3jp0Pkhnl_xTTl4f5HOBEFk0cjwC-y0` |
| Payment Screenshots folder | `1wKpg6Wal48dVOamr-PCi9Bz_3vkMD5uO` |
| Team Submissions folder | `1qhTOj1CjX3z_gNc0VywzxopLatwFOitf` |

These IDs are written to Script Properties by the `configureAnimateProperties()`
helper below. If you use different resources, update that helper or edit the
Script Properties manually.

### 2. Open Apps Script

Inside the spreadsheet: **Extensions → Apps Script**, paste `Code.gs`, save.

### 3. Configure Script Properties

In the Apps Script editor select **`configureAnimateProperties`** and click
**Run** once (authorise when prompted). This sets:

| Key | Value |
|---|---|
| `SPREADSHEET_ID` | Spreadsheet ID above |
| `PAYMENT_FOLDER_ID` | Payment screenshots folder ID |
| `SUBMISSIONS_FOLDER_ID` | Team submissions parent folder ID |
| `GAS_SECRET` | A strong random secret (generated once, never logged) |
| `MAX_TEAMS` | `15` |
| `MAX_VIEWERS` | `600` |
| `TEAM_SHEET_NAME` | `Team_Registrations` (optional override) |
| `AUDIENCE_SHEET_NAME` | `Individual_Registrations` (optional override) |

Open **Project Settings → Script Properties** to read the generated
`GAS_SECRET` (do not paste it into source, Git, chat, or logs).

### 4. Create the tabs

Select **`initializeSheets`** and click **Run** once. This creates
`Team_Registrations`, `Individual_Registrations` and the internal `LEADS`
buffer with the correct headers. Existing records are never cleared; headers
are only written to missing/empty tabs.

**Critical — existing-tab safety:** if a tab with that name already exists but
its header row differs, the script **refuses to write** and returns a
schema-mismatch error. Point the matching `*_SHEET_NAME` property at a new tab
or migrate the old data manually — it will never overwrite an existing schema.

### 5. Verify access

Select **`verifyConfiguration`** and click **Run**. It performs a read-only
check that the spreadsheet and both Drive folders are reachable (it never
modifies data).

### 6. Deploy as Web App

**Deploy → New deployment → Web app**

| Setting | Value |
|---|---|
| Execute as | **Me** |
| Who has access | **Anyone** |

Copy the `/exec` URL. After any change, use **Manage deployments → New version**.

### 7. Add Vercel environment variables

| Variable | Value |
|---|---|
| `ANIMATE_GAS_URL` | The `/exec` URL from step 6 |
| `ANIMATE_GAS_SECRET` | The same value as `GAS_SECRET` |

For local dev, add both to `.env.local` (never commit it).

---

## Sheet schema — `Team_Registrations`

Created automatically by `initializeSheets` or the first `savePending`.

`Application ID | Team ID | Team Name | Leader Name | Leader Reg No |
Leader Phone | Leader Email | Member 2 Name | Member 2 Reg No |
Member 2 Phone | Member 2 Email | Member 3 Name | Member 3 Reg No |
Member 3 Phone | Member 3 Email | Member 4 Name | Member 4 Reg No |
Member 4 Phone | Member 4 Email | Team Size | Experience | Experience Notes |
Amount | Payment Reference | Screenshot Link | Screenshot File ID |
Payment Verification Status | Registration Status | Drive Folder URL |
Submitted At | Confirmed At`

- `Team ID` is filled only on approval (`TEAM-ANIM-2026-XXX`).
- `Payment Verification Status` starts `PENDING` → `VERIFIED` / `REJECTED`.
- `Registration Status` starts `PENDING` → `CONFIRMED` / `REJECTED`.
- `Screenshot Link` is the Drive URL; `Screenshot File ID` is the raw Drive ID.

## Sheet schema — `Individual_Registrations`

`Audience ID | Full Name | VIT Reg No | Branch | Year | Email | Phone | Amount |
Payment Reference | Screenshot Link | Screenshot File ID |
Payment Verification Status | Registration Status | Submitted At | Confirmed At`

Ids look like `AUD-2026-123456`.

## Internal tab — `LEADS`

`Lead ID | Team Name | Leader Name | Leader Reg No | Leader Phone |
Leader Email | Team Size | Members | Experience | Notes | Saved At`

Used only to preserve Step-1 data if the registrant abandons payment.

---

## Drive submission structure

```
Animate 2026 — Team Submissions/
  TEAM-ANIM-2026-001_pixel-prophets/
  TEAM-ANIM-2026-002_another-team/
  ...
```

On approval the team's folder is shared with the leader (writer) so they can
upload. If the leader email is not Drive-compatible, the folder falls back to
link-sharing (anyone with the link can edit); organisers can tighten it.

Teams upload:
- `TEAM-ID_final.mp4` — final animation, maximum 10 minutes
- `TEAM-ID_synopsis.pdf`
- `TEAM-ID_credits.pdf`

---

## Supported actions (POST body must include `{ secret }`)

| Action | Purpose |
|---|---|
| `saveLead` | Write Step-1 team lead to `LEADS` |
| `uploadScreenshot` | Save screenshot to Drive, returns `{ fileId, fileUrl }` |
| `savePending` | Write PENDING team row (idempotent by application ID) |
| `get` | Fetch a team row by `applicationId` |
| `list` | Paginated list, optional `query` |
| `stats` | Confirmed/pending counts + capacity |
| `approveTeam` | Allocate Team ID + create Drive folder, mark CONFIRMED |
| `rejectTeam` | Mark REJECTED (frees a slot) |
| `saveAudiencePending` | Write PENDING audience row (dedupe + capacity) |
| `getAudience` | Fetch an audience row by `audienceId` |
| `listAudience` | Paginated audience list |
| `statsAudience` | Confirmed/pending audience counts + capacity |
| `approveAudience` | Mark audience pass CONFIRMED |
| `rejectAudience` | Mark audience pass REJECTED (frees a seat) |

---

## Approving registrations (manual)

There is no in-app admin dashboard. Open the Apps Script project and run the
helpers from the editor with the ID, or edit the tabs directly:

```js
approveTeam("ANIM-2026-000123");      // allocates Team ID + Drive folder, marks VERIFIED/CONFIRMED
rejectTeam("ANIM-2026-000123");       // marks REJECTED and frees the slot
approveAudience("AUD-2026-000456");   // marks VERIFIED/CONFIRMED
rejectAudience("AUD-2026-000456");    // marks REJECTED and frees the seat
```

You can also set `Payment Verification Status` and `Registration Status`
directly in the tabs. Email the Team ID and Drive folder link manually.

## Notes

- Write actions are idempotent — retrying the same application ID is safe.
- Capacity is enforced on the website (PENDING + CONFIRMED occupy slots) and
  again inside GAS (`MAX_TEAMS` / `MAX_VIEWERS`).
- Duplicate registration numbers / emails are rejected for non-REJECTED rows.
- Approval is serialized with `LockService`, so two simultaneous approvals
  cannot receive the same Team ID.
