# ANIMATE & DOMINATE 2026 — Google Apps Script Setup

This is a **separate** Apps Script deployment and spreadsheet from Q-Connect.
Nothing here touches the existing Q-Connect integration.

It handles animator team registration, payment screenshot storage, manual
approval, Team ID generation and per-team Drive submission folders.

---

## What GAS does

- `saveLead` — Step 1 team details → `LEADS` tab
- `uploadScreenshot` — payment screenshot → Drive payment folder only
- `savePending` — Step 2 team row → `TEAMS` tab with `PENDING` status
- `get` / `list` / `stats` — read helpers for the website and Sheet
- `approveTeam` — atomically allocates `TEAM-ANIM-2026-001…012` and creates
  `TEAM-ANIM-2026-XXX_<team-slug>` inside the submissions parent folder
- `rejectTeam` — marks an application `REJECTED` and frees a slot
- `saveAudiencePending` - Step audience viewer row to `AUDIENCE` tab with `PENDING` status
- `getAudience` - Fetch a viewer row by `audienceId`
- `listAudience` - Paginated audience list, optional `query`
- `statsAudience` - Confirmed/pending audience counts plus capacity
- `approveAudience` - marks an audience pass `CONFIRMED`
- `rejectAudience` - marks an audience pass `REJECTED` and frees a seat

## What GAS does NOT do

- It never processes payments
- It never auto-verifies screenshots
- It never sends emails (organisers email the Team ID + Drive link manually)

---

## Setup (one-time, ~5 minutes)

### 1. Create a new Google Spreadsheet

Copy its ID from the URL:

```
https://docs.google.com/spreadsheets/d/YOUR_SPREADSHEET_ID/edit
```

### 2. Create two Google Drive folders

| Purpose | Suggested name | Property |
|---|---|---|
| Payment screenshots | `Animate 2026 — Payment Screenshots` | `PAYMENT_FOLDER_ID` |
| Team submissions parent | `Animate 2026 — Team Submissions` | `SUBMISSIONS_FOLDER_ID` |

Copy each folder ID from its URL:
```
https://drive.google.com/drive/folders/YOUR_FOLDER_ID
```

### 3. Open Apps Script

Inside the new sheet: **Extensions → Apps Script**, paste `Code.gs`, save.

### 4. Set Script Properties

**Project Settings → Script Properties**:

| Key | Value |
|---|---|
| `SPREADSHEET_ID` | Spreadsheet ID from step 1 |
| `PAYMENT_FOLDER_ID` | Payment screenshots folder ID |
| `SUBMISSIONS_FOLDER_ID` | Team submissions parent folder ID |
| `GAS_SECRET` | Long random string — must match `ANIMATE_GAS_SECRET` in Vercel |
| `MAX_TEAMS` | `15` |

### 5. Deploy as Web App

**Deploy → New deployment → Web app**

| Setting | Value |
|---|---|
| Execute as | **Me** |
| Who has access | **Anyone** |

Copy the `/exec` URL. After any change, use **Manage deployments → New version**.

### 6. Add Vercel environment variables

| Variable | Value |
|---|---|
| `ANIMATE_GAS_URL` | The `/exec` URL from step 5 |
| `ANIMATE_GAS_SECRET` | The same value as `GAS_SECRET` |

For local dev, add both to `.env.local`.

---

## Sheet schema — TEAMS tab

Created automatically on the first `savePending`.

`Application ID | Team Name | Leader Name | Leader Reg No | Leader Phone |
Leader Email | Member 2 Name | Member 2 Reg | Member 2 Email | Member 3 Name |
Member 3 Reg | Member 3 Email | Member 4 Name | Member 4 Reg | Member 4 Email |
Team Size | Experience | Experience Notes | Amount | Payment Status |
Team Status | Team ID | Drive Folder URL | Screenshot File ID | Submitted At |
Confirmed At`

`LEADS` tab: `Lead ID | Team Name | Leader Name | Leader Reg No | Leader Phone |
Leader Email | Team Size | Members | Experience | Notes | Saved At`

---

## Drive submission structure

```
Animate 2026 — Team Submissions/
  TEAM-ANIM-2026-001_pixel-prophets/
  TEAM-ANIM-2026-002_another-team/
  ...
```

On approval the team's folder is shared with the leader (writer) so they can
upload. The organising team already has access via the parent folder. If the
leader email is not Drive-compatible, the folder falls back to link-sharing
(anyone with the link can edit); organisers can tighten this manually.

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

---

## Approving teams (manual)

There is no in-app admin dashboard. To approve or reject a team, open this
Apps Script project and run the helpers from the editor (or a small temporary
function) with the application ID:

```js
approveTeam("ANIM-2026-000123"); // allocates Team ID + Drive folder, marks CONFIRMED
rejectTeam("ANIM-2026-000123");  // marks REJECTED and frees the slot
```

You can also edit the `TEAMS` tab directly for simple status changes. Email the
Team ID and Drive folder link to the leader manually.

## Notes

- Write actions are idempotent — retrying the same application ID is safe.
- Capacity is enforced on the website (PENDING + CONFIRMED occupy slots) and
  again during approval (`MAX_TEAMS`).
- Approval is serialized with `LockService`, so two simultaneous approvals
  cannot receive the same Team ID.
