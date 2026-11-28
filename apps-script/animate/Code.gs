/**
 * ANIMATE & DOMINATE 2026 — Google Apps Script data backend.
 *
 * This is a SEPARATE deployment + spreadsheet from Q-Connect, so existing
 * Q-Connect integrations are completely untouched.
 *
 * PURPOSE: Manual UPI flow for animator team + audience registration.
 *   1. `saveLead`            — Step 1 team details → LEADS tab.
 *   2. `uploadScreenshot`    — payment screenshot → Drive folder (team + audience).
 *   3. `savePending`         — Step 2 team row → TEAMS tab with PENDING status.
 *   4. `get` / `list` / `stats` — read helpers for the website/admin.
 *   5. `approveTeam`         — atomically allocates a Team ID and creates the
 *                              team's dedicated Drive submission folder.
 *   6. `rejectTeam`          — marks a team application REJECTED (frees a slot).
 *   7. `saveAudiencePending` — audience row → AUDIENCE tab with PENDING status.
 *   8. `getAudience` / `listAudience` / `statsAudience` — audience read helpers.
 *   9. `approveAudience`     — marks an audience pass CONFIRMED.
 *  10. `rejectAudience`      — marks an audience pass REJECTED (frees a seat).
 *
 * SETUP (one-time, ~5 min):
 * 1. Create a NEW Google Spreadsheet. Copy its ID from the URL.
 * 2. Create TWO Google Drive folders:
 *      - Payment screenshots folder  → PAYMENT_FOLDER_ID
 *      - Team submissions parent     → SUBMISSIONS_FOLDER_ID
 * 3. Extensions → Apps Script → paste this file.
 * 4. Project Settings → Script Properties → add:
 *      SPREADSHEET_ID        = <your sheet ID>
 *      PAYMENT_FOLDER_ID     = <payment screenshots folder ID>
 *      SUBMISSIONS_FOLDER_ID = <team submissions parent folder ID>
 *      GAS_SECRET            = <long random string — must match ANIMATE_GAS_SECRET in Vercel>
 *      MAX_TEAMS             = 15 (optional override; defaults to 15)
 *      MAX_VIEWERS           = 600 (optional override; defaults to 600)
 * 5. Deploy → New deployment → Web app
 *      Execute as : Me
 *      Who has access : Anyone
 * 6. Copy the /exec URL → Vercel env ANIMATE_GAS_URL
 *
 * TEAMS tab (auto-created):
 *   Application ID | Team Name | Leader Name | Leader Reg No | Leader Phone |
 *   Leader Email | M2 Name | M2 Reg | M2 Email | M3 Name | M3 Reg | M3 Email |
 *   M4 Name | M4 Reg | M4 Email | Team Size | Experience | Experience Notes |
 *   Amount | Payment Status | Team Status | Team ID | Drive Folder URL |
 *   Screenshot File ID | Submitted At | Confirmed At
 *
 * LEADS tab (auto-created):
 *   Lead ID | Team Name | Leader Name | Leader Reg No | Leader Phone |
 *   Leader Email | Team Size | Members | Experience | Notes | Saved At
 *
 * TEAM_CONTACTS tab (auto-created — existing TEAMS columns are unchanged):
 *   Application ID | M2 Phone | M3 Phone | M4 Phone | Saved At
 *
 * AUDIENCE tab (auto-created):
 *   Audience ID | Full Name | Reg No | Branch | Year | Email | Phone |
 *   Amount | Payment Status | Audience Status | Screenshot File ID |
 *   Submitted At | Confirmed At
 *
 * Drive structure:
 *   SUBMISSIONS_FOLDER_ID/
 *     TEAM-ANIM-2026-001_<team-slug>/
 *     TEAM-ANIM-2026-002_<team-slug>/ ...
 */

// ─── Column map (1-based) ────────────────────────────────────────────────────
var TEAM_COLS = {
  APPLICATION_ID: 1,
  TEAM_NAME: 2,
  LEADER_NAME: 3,
  LEADER_REG: 4,
  LEADER_PHONE: 5,
  LEADER_EMAIL: 6,
  M2_NAME: 7, M2_REG: 8, M2_EMAIL: 9,
  M3_NAME: 10, M3_REG: 11, M3_EMAIL: 12,
  M4_NAME: 13, M4_REG: 14, M4_EMAIL: 15,
  TEAM_SIZE: 16,
  EXPERIENCE: 17,
  EXPERIENCE_NOTES: 18,
  AMOUNT: 19,
  PAYMENT_STATUS: 20,
  TEAM_STATUS: 21,
  TEAM_ID: 22,
  DRIVE_FOLDER_URL: 23,
  SCREENSHOT_FILE_ID: 24,
  SUBMITTED_AT: 25,
  CONFIRMED_AT: 26,
  TOTAL: 26
};

var TEAM_HEADERS = [
  "Application ID", "Team Name", "Leader Name", "Leader Reg No", "Leader Phone",
  "Leader Email", "Member 2 Name", "Member 2 Reg", "Member 2 Email",
  "Member 3 Name", "Member 3 Reg", "Member 3 Email",
  "Member 4 Name", "Member 4 Reg", "Member 4 Email",
  "Team Size", "Experience", "Experience Notes", "Amount",
  "Payment Status", "Team Status", "Team ID", "Drive Folder URL",
  "Screenshot File ID", "Submitted At", "Confirmed At"
];

var LEAD_HEADERS = [
  "Lead ID", "Team Name", "Leader Name", "Leader Reg No", "Leader Phone",
  "Leader Email", "Team Size", "Members", "Experience", "Notes", "Saved At"
];

// Existing TEAMS columns are untouched. Member phones live in a side tab.
var TEAM_CONTACT_HEADERS = [
  "Application ID", "Member 2 Phone", "Member 3 Phone", "Member 4 Phone", "Saved At"
];

var AUDIENCE_COLS = {
  AUDIENCE_ID: 1,
  FULL_NAME: 2,
  REG_NO: 3,
  BRANCH: 4,
  YEAR: 5,
  EMAIL: 6,
  PHONE: 7,
  AMOUNT: 8,
  PAYMENT_STATUS: 9,
  AUDIENCE_STATUS: 10,
  SCREENSHOT_FILE_ID: 11,
  SUBMITTED_AT: 12,
  CONFIRMED_AT: 13,
  TOTAL: 13
};

var AUDIENCE_HEADERS = [
  "Audience ID", "Full Name", "Reg No", "Branch", "Year", "Email", "Phone",
  "Amount", "Payment Status", "Audience Status", "Screenshot File ID",
  "Submitted At", "Confirmed At"
];

var MAX_TEAMS = 15;
var MAX_VIEWERS = 600;

var EXPERIENCE_LEVELS = ["None", "Beginner", "Intermediate", "Advanced"];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function prop_(k, d) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  return (v === null || v === undefined || v === "") ? d : v;
}

function ok_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
function err_(msg) { return ok_({ ok: false, error: msg }); }

function makeSheet_(name, headers) {
  var ss = SpreadsheetApp.openById(prop_("SPREADSHEET_ID", ""));
  var s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(headers);
    s.setFrozenRows(1);
    s.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#160b28")
      .setFontColor("#c4b5fd");
  }
  return s;
}

function teamsSheet_() { return makeSheet_("TEAMS", TEAM_HEADERS); }
function leadsSheet_() { return makeSheet_("LEADS", LEAD_HEADERS); }
function contactsSheet_() { return makeSheet_("TEAM_CONTACTS", TEAM_CONTACT_HEADERS); }
function audienceSheet_() { return makeSheet_("AUDIENCE", AUDIENCE_HEADERS); }

function findTeamRow_(applicationId) {
  var sh = teamsSheet_();
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, TEAM_COLS.APPLICATION_ID, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === applicationId) return i + 2;
  }
  return -1;
}

function findAudienceRow_(audienceId) {
  var sh = audienceSheet_();
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, AUDIENCE_COLS.AUDIENCE_ID, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === audienceId) return i + 2;
  }
  return -1;
}

/** True if any non-rejected team already uses one of these registration numbers. */
function teamRegExists_(regs) {
  var sh = teamsSheet_();
  var last = sh.getLastRow();
  if (last < 2) return false;
  var vals = sh.getRange(2, 1, last - 1, TEAM_COLS.TOTAL).getValues();
  for (var i = 0; i < vals.length; i++) {
    var status = String(vals[i][TEAM_COLS.TEAM_STATUS - 1] || "").toUpperCase();
    if (status === "REJECTED") continue;
    var existing = [
      vals[i][TEAM_COLS.LEADER_REG - 1],
      vals[i][TEAM_COLS.M2_REG - 1],
      vals[i][TEAM_COLS.M3_REG - 1],
      vals[i][TEAM_COLS.M4_REG - 1]
    ];
    for (var j = 0; j < existing.length; j++) {
      var reg = String(existing[j] || "").toUpperCase();
      if (reg && regs.indexOf(reg) >= 0) return true;
    }
  }
  return false;
}

function countTeams_() {
  var sh = teamsSheet_();
  var last = sh.getLastRow();
  var active = 0;
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, TEAM_COLS.TOTAL).getValues();
    for (var i = 0; i < vals.length; i++) {
      var id = String(vals[i][0] || "");
      if (/^ANIM-2026-999\d{3}$/.test(id)) continue; // test rows
      var st = String(vals[i][TEAM_COLS.TEAM_STATUS - 1] || "").toUpperCase();
      if (st !== "REJECTED") active++;
    }
  }
  return active;
}

function countAudience_() {
  var sh = audienceSheet_();
  var last = sh.getLastRow();
  var active = 0;
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, AUDIENCE_COLS.TOTAL).getValues();
    for (var i = 0; i < vals.length; i++) {
      var id = String(vals[i][0] || "");
      if (/^AUD-2026-999\d{3}$/.test(id)) continue; // test rows
      var st = String(vals[i][AUDIENCE_COLS.AUDIENCE_STATUS - 1] || "").toUpperCase();
      if (st !== "REJECTED") active++;
    }
  }
  return active;
}

/** True if any non-rejected audience row already has this reg number or email. */
function audienceExists_(reg, email) {
  var sh = audienceSheet_();
  var last = sh.getLastRow();
  if (last < 2) return false;
  var vals = sh.getRange(2, 1, last - 1, AUDIENCE_COLS.TOTAL).getValues();
  for (var i = 0; i < vals.length; i++) {
    var st = String(vals[i][AUDIENCE_COLS.AUDIENCE_STATUS - 1] || "").toUpperCase();
    if (st === "REJECTED") continue;
    var rReg = String(vals[i][AUDIENCE_COLS.REG_NO - 1] || "").toUpperCase();
    var rEmail = String(vals[i][AUDIENCE_COLS.EMAIL - 1] || "").toLowerCase();
    if ((reg && rReg === reg) || (email && rEmail === email)) return true;
  }
  return false;
}

function slug_(s) {
  return String(s || "team").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "team";
}

function parseMembers_(raw) {
  var out = [];
  if (!raw || typeof raw.length !== "number") return out;
  for (var i = 0; i < raw.length; i++) {
    var m = raw[i] || {};
    out.push({
      fullName: String(m.fullName || "").trim().slice(0, 80),
      registrationNumber: String(m.registrationNumber || "").trim().toUpperCase().slice(0, 20),
      email: String(m.email || "").trim().toLowerCase().slice(0, 254),
      phone: String(m.phone || "").replace(/\D/g, "").slice(0, 15),
      experience: String(m.experience || "").trim()
    });
  }
  return out;
}

function membersSummary_(members) {
  var parts = [];
  for (var i = 0; i < members.length; i++) {
    var m = members[i];
    parts.push("M" + (i + 2) + ": " + m.fullName + " (" + m.registrationNumber + ", " + m.email + ", " + (m.phone || "-") + ", " + m.experience + ")");
  }
  return parts.join(" | ");
}

/**
 * Validates and normalizes a team body. Returns { error } or { team }.
 */
function validateTeam_(body) {
  var teamName = String(body.teamName || "").trim().slice(0, 80);
  if (!/^[a-zA-Z0-9\s.'&()-]{2,80}$/.test(teamName)) return { error: "Enter a valid team name." };

  var leaderName = String(body.leaderName || "").trim().slice(0, 80);
  var leaderReg = String(body.leaderRegNo || "").trim().toUpperCase().slice(0, 20);
  var leaderPhone = String(body.leaderPhone || "").replace(/\D/g, "").slice(0, 15);
  var leaderEmail = String(body.leaderEmail || "").trim().toLowerCase().slice(0, 254);

  if (!/^[a-zA-Z\s.'-]{2,80}$/.test(leaderName)) return { error: "Enter a valid leader name." };
  if (!/^[A-Z0-9-]{5,20}$/.test(leaderReg)) return { error: "Enter a valid leader registration number." };
  if (!/^[0-9]{10}$/.test(leaderPhone)) return { error: "Enter a valid 10-digit phone number." };
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(leaderEmail)) return { error: "Enter a valid leader email address." };

  var members = parseMembers_(body.members);
  if (members.length < 2) return { error: "A team must have at least 3 members (leader + 2)." };
  if (members.length > 3) return { error: "A team can have at most 4 members." };

  var seen = {};
  seen[leaderReg] = true;
  for (var i = 0; i < members.length; i++) {
    var m = members[i];
    if (!/^[a-zA-Z\s.'-]{2,80}$/.test(m.fullName)) return { error: "Enter a valid full name for every member." };
    if (!/^[A-Z0-9-]{5,20}$/.test(m.registrationNumber)) return { error: "Enter a valid registration number for every member." };
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(m.email)) return { error: "Enter a valid email for every member." };
    if (!/^[0-9]{10}$/.test(m.phone)) return { error: "Enter a valid 10-digit phone number for every member." };
    if (EXPERIENCE_LEVELS.indexOf(m.experience) < 0) return { error: "Select an animation experience level for every member." };
    if (seen[m.registrationNumber]) return { error: "Each member must have a different VIT registration number." };
    seen[m.registrationNumber] = true;
  }

  var experienceSummary = String(body.experienceSummary || "").slice(0, 300);
  if (!experienceSummary) {
    var parts = ["Leader:" + String(body.leaderExperience || "None")];
    for (var j = 0; j < members.length; j++) parts.push("M" + (j + 2) + ":" + members[j].experience);
    experienceSummary = parts.join(" | ");
  }

  return {
    team: {
      teamName: teamName,
      leaderName: leaderName,
      leaderReg: leaderReg,
      leaderPhone: leaderPhone,
      leaderEmail: leaderEmail,
      members: members,
      teamSize: members.length + 1,
      experienceSummary: experienceSummary,
      experienceNotes: String(body.experienceNotes || "").trim().slice(0, 500)
    }
  };
}

// ─── ACTION: saveLead (step 1) ───────────────────────────────────────────────
function handleSaveLead_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var v = validateTeam_(body);
    if (!v.team) return err_(v.error);
    var t = v.team;

    var sh = leadsSheet_();
    var last = sh.getLastRow();
    if (last > 1) {
      var vals = sh.getRange(2, 1, last - 1, LEAD_HEADERS.length).getValues();
      for (var i = 0; i < vals.length; i++) {
        var rReg = String(vals[i][3] || "").toUpperCase();
        var rEmail = String(vals[i][5] || "").toLowerCase();
        if (rReg === t.leaderReg && rEmail === t.leaderEmail) {
          return ok_({ ok: true, alreadySaved: true, leadId: String(vals[i][0] || "") });
        }
      }
    }

    var leadId = "ALEAD-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss")
      + "-" + Math.floor(Math.random() * 9000 + 1000);

    sh.appendRow([
      leadId, t.teamName, t.leaderName, t.leaderReg, t.leaderPhone, t.leaderEmail,
      t.teamSize, membersSummary_(t.members), t.experienceSummary, t.experienceNotes, new Date()
    ]);

    return ok_({ ok: true, saved: true, leadId: leadId });
  } finally {
    lock.releaseLock();
  }
}

// ─── ACTION: uploadScreenshot (payment screenshot → Drive only) ─────────────
function handleUploadScreenshot_(body) {
  var folderId = prop_("PAYMENT_FOLDER_ID", "");
  if (!folderId) return err_("Screenshot storage not configured.");

  var id = String(body.applicationId || "");
  if (!/^(ANIM|AUD)-2026-\d{6}$/.test(id)) return err_("Invalid application ID.");

  var mimeType = String(body.mimeType || "").toLowerCase();
  if (["image/jpeg", "image/png", "image/webp", "image/jpg"].indexOf(mimeType) < 0) {
    return err_("Screenshot must be JPG, PNG or WebP.");
  }

  var data = String(body.dataBase64 || "");
  if (!data) return err_("Missing screenshot data.");
  if (data.length > 7 * 1024 * 1024) return err_("Screenshot must be 5MB or smaller.");

  var rawName = String(body.fileName || "payment-screenshot").replace(/[^\w\-. ]+/g, "").slice(0, 80);
  if (!rawName) rawName = "payment-screenshot";
  if (!/\.(jpe?g|png|webp)$/i.test(rawName)) {
    rawName += (mimeType.indexOf("png") >= 0 ? ".png" : mimeType.indexOf("webp") >= 0 ? ".webp" : ".jpg");
  }
  var fileName = id + "_" + rawName;

  try {
    var blob = Utilities.newBlob(Utilities.base64Decode(data), mimeType, fileName);
    var folder = DriveApp.getFolderById(folderId);
    var file = folder.createFile(blob);
    return ok_({ ok: true, saved: true, fileId: file.getId(), fileUrl: file.getUrl(), fileName: fileName });
  } catch (ex) {
    return err_("Could not save screenshot: " + ex.message);
  }
}

// ─── ACTION: savePending (step 2) ────────────────────────────────────────────
function handleSavePending_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var id = String(body.applicationId || "");
    if (!/^ANIM-2026-\d{6}$/.test(id)) return err_("Invalid application ID.");
    if (findTeamRow_(id) > 0) return ok_({ ok: true, alreadySaved: true, applicationId: id });

    var v = validateTeam_(body);
    if (!v.team) return err_(v.error);
    var t = v.team;

    var regs = [t.leaderReg];
    for (var ri = 0; ri < t.members.length; ri++) regs.push(t.members[ri].registrationNumber);
    if (teamRegExists_(regs)) return err_("This registration number is already registered for a team.");

    if (countTeams_() >= MAX_TEAMS) return err_("All " + MAX_TEAMS + " team slots are filled.");

    var m2 = t.members[0] || {};
    var m3 = t.members[1] || {};
    var m4 = t.members[2] || {};

    teamsSheet_().appendRow([
      id, t.teamName, t.leaderName, t.leaderReg, t.leaderPhone, t.leaderEmail,
      m2.fullName || "", m2.registrationNumber || "", m2.email || "",
      m3.fullName || "", m3.registrationNumber || "", m3.email || "",
      m4.fullName || "", m4.registrationNumber || "", m4.email || "",
      t.teamSize, t.experienceSummary, t.experienceNotes,
      Number(body.amount) || 200,
      "PENDING", "PENDING", "", "", String(body.screenshotFileId || ""),
      new Date(), ""
    ]);

    // Member phones are stored in a side tab so the TEAMS columns stay intact.
    contactsSheet_().appendRow([
      id, m2.phone || "", m3.phone || "", m4.phone || "", new Date()
    ]);

    return ok_({ ok: true, saved: true, applicationId: id });
  } finally {
    lock.releaseLock();
  }
}

// ─── ACTION: get ─────────────────────────────────────────────────────────────
function rowToTeam_(v) {
  return {
    applicationId: String(v[TEAM_COLS.APPLICATION_ID - 1] || ""),
    teamName: String(v[TEAM_COLS.TEAM_NAME - 1] || ""),
    leaderName: String(v[TEAM_COLS.LEADER_NAME - 1] || ""),
    leaderRegNo: String(v[TEAM_COLS.LEADER_REG - 1] || ""),
    leaderPhone: String(v[TEAM_COLS.LEADER_PHONE - 1] || ""),
    leaderEmail: String(v[TEAM_COLS.LEADER_EMAIL - 1] || ""),
    teamSize: Number(v[TEAM_COLS.TEAM_SIZE - 1] || 0),
    experienceSummary: String(v[TEAM_COLS.EXPERIENCE - 1] || ""),
    experienceNotes: String(v[TEAM_COLS.EXPERIENCE_NOTES - 1] || ""),
    amount: Number(v[TEAM_COLS.AMOUNT - 1] || 0),
    paymentStatus: String(v[TEAM_COLS.PAYMENT_STATUS - 1] || ""),
    teamStatus: String(v[TEAM_COLS.TEAM_STATUS - 1] || ""),
    teamId: String(v[TEAM_COLS.TEAM_ID - 1] || ""),
    driveFolderUrl: String(v[TEAM_COLS.DRIVE_FOLDER_URL - 1] || ""),
    screenshotFileId: String(v[TEAM_COLS.SCREENSHOT_FILE_ID - 1] || ""),
    submittedAt: v[TEAM_COLS.SUBMITTED_AT - 1],
    confirmedAt: v[TEAM_COLS.CONFIRMED_AT - 1]
  };
}

function handleGet_(body) {
  var id = String(body.applicationId || "");
  if (!/^ANIM-2026-\d{6}$/.test(id)) return err_("Invalid application ID.");
  var r = findTeamRow_(id);
  if (r < 0) return err_("Application not found.");
  var v = teamsSheet_().getRange(r, 1, 1, TEAM_COLS.TOTAL).getValues()[0];
  var team = rowToTeam_(v);
  team.ok = true;
  return ok_(team);
}

// ─── ACTION: list ────────────────────────────────────────────────────────────
function handleList_(body) {
  var q = String(body.query || "").toLowerCase();
  var page = Math.max(1, Number(body.page || 1));
  var limit = Math.min(50, Math.max(1, Number(body.limit || 25)));
  var sh = teamsSheet_();
  var last = sh.getLastRow();
  var rows = [];
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, TEAM_COLS.TOTAL).getValues();
    for (var i = vals.length - 1; i >= 0; i--) {
      var v = vals[i];
      if (q && [v[0], v[1], v[2], v[3], v[20], v[21]].join(" ").toLowerCase().indexOf(q) < 0) continue;
      rows.push(rowToTeam_(v));
    }
  }
  return ok_({ ok: true, rows: rows.slice((page - 1) * limit, page * limit), total: rows.length, page: page });
}

// ─── ACTION: stats ───────────────────────────────────────────────────────────
function handleStats_() {
  var sh = teamsSheet_();
  var last = sh.getLastRow();
  var confirmed = 0, pending = 0, rejected = 0;
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, TEAM_COLS.TOTAL).getValues();
    for (var i = 0; i < vals.length; i++) {
      var id = String(vals[i][0] || "");
      if (/^ANIM-2026-999\d{3}$/.test(id)) continue; // test rows
      var st = String(vals[i][TEAM_COLS.TEAM_STATUS - 1] || "").toUpperCase();
      if (st === "CONFIRMED") confirmed++;
      else if (st === "REJECTED") rejected++;
      else pending++;
    }
  }
  var capacity = MAX_TEAMS;
  return ok_({
    ok: true,
    confirmed: confirmed,
    pending: pending,
    rejected: rejected,
    capacity: capacity,
    registered: confirmed + pending,
    teamsLeft: Math.max(0, capacity - confirmed - pending)
  });
}

// ─── ACTION: approveTeam (generate Team ID + Drive folder) ──────────────────
function handleApproveTeam_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var id = String(body.applicationId || "");
    if (!/^ANIM-2026-\d{6}$/.test(id)) return err_("Invalid application ID.");

    var r = findTeamRow_(id);
    if (r < 0) return err_("Application not found.");

    var sh = teamsSheet_();
    var row = sh.getRange(r, 1, 1, TEAM_COLS.TOTAL).getValues()[0];
    var team = rowToTeam_(row);

    if (team.teamStatus === "REJECTED") return err_("This application was rejected and cannot be approved.");
    if (team.teamId && team.driveFolderUrl) {
      return ok_({
        ok: true, alreadyApproved: true, teamId: team.teamId,
        driveFolderUrl: team.driveFolderUrl, teamName: team.teamName, leaderEmail: team.leaderEmail
      });
    }

    var parentId = prop_("SUBMISSIONS_FOLDER_ID", "");
    if (!parentId) return err_("Submission folder not configured.");

    var maxTeams = MAX_TEAMS;

    // Allocate next sequential Team ID from existing rows.
    var last = sh.getLastRow();
    var maxSeq = 0;
    if (last > 1) {
      var ids = sh.getRange(2, TEAM_COLS.TEAM_ID, last - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        var match = String(ids[i][0] || "").match(/^TEAM-ANIM-2026-(\d{3})$/);
        if (match) maxSeq = Math.max(maxSeq, Number(match[1]));
      }
    }
    if (maxSeq >= maxTeams) return err_("All " + maxTeams + " team slots are filled.");

    var seq = maxSeq + 1;
    var teamId = "TEAM-ANIM-2026-" + ("00" + seq).slice(-3);
    var folderName = teamId + "_" + slug_(team.teamName);

    var parent = DriveApp.getFolderById(parentId);
    var folder = parent.createFolder(folderName);

    // Grant the team leader upload access; fall back to a link-shared folder
    // when the email is not a Drive-compatible Google account.
    try {
      if (team.leaderEmail) folder.addEditor(team.leaderEmail);
    } catch (shareEx) {
      try {
        folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
      } catch (fallbackEx) {
        // Folder still exists for organisers; they can share it manually.
      }
    }

    // Payment Status | Team Status | Team ID | Drive Folder URL
    sh.getRange(r, TEAM_COLS.PAYMENT_STATUS, 1, 4).setValues([[
      "PAYMENT_SUCCESS", "CONFIRMED", teamId, folder.getUrl()
    ]]);
    sh.getRange(r, TEAM_COLS.CONFIRMED_AT).setValue(new Date());

    return ok_({
      ok: true,
      teamId: teamId,
      driveFolderUrl: folder.getUrl(),
      folderName: folderName,
      teamName: team.teamName,
      leaderEmail: team.leaderEmail
    });
  } catch (ex) {
    return err_("Could not approve team: " + ex.message);
  } finally {
    lock.releaseLock();
  }
}

// ─── ACTION: rejectTeam ──────────────────────────────────────────────────────
function handleRejectTeam_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var id = String(body.applicationId || "");
    if (!/^ANIM-2026-\d{6}$/.test(id)) return err_("Invalid application ID.");
    var r = findTeamRow_(id);
    if (r < 0) return err_("Application not found.");

    var sh = teamsSheet_();
    var existingId = sh.getRange(r, TEAM_COLS.TEAM_ID).getValue();
    if (existingId) return err_("Approved teams cannot be rejected.");

    sh.getRange(r, TEAM_COLS.TEAM_STATUS).setValue("REJECTED");
    return ok_({ ok: true, rejected: true, applicationId: id });
  } finally {
    lock.releaseLock();
  }
}

// ─── AUDIENCE / VIEWERS ──────────────────────────────────────────────────────
function validateViewer_(body) {
  var fullName = String(body.fullName || "").trim().slice(0, 80);
  var registrationNumber = String(body.registrationNumber || "").trim().toUpperCase().slice(0, 20);
  var branch = String(body.branch || "").trim().slice(0, 80);
  var year = String(body.year || "").trim();
  var email = String(body.email || "").trim().toLowerCase().slice(0, 254);
  var phone = String(body.phone || "").replace(/\D/g, "").slice(0, 15);

  if (!/^[a-zA-Z\s.'-]{2,80}$/.test(fullName)) return { error: "Enter a valid full name." };
  if (!/^[A-Z0-9-]{5,20}$/.test(registrationNumber)) return { error: "Enter a valid registration number." };
  if (!/^[a-zA-Z0-9\s.'&()-]{2,80}$/.test(branch)) return { error: "Enter a valid branch." };
  if (!/^[1-4]$/.test(year)) return { error: "Select your year of study." };
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) return { error: "Enter a valid email address." };
  if (!/^[0-9]{10}$/.test(phone)) return { error: "Enter a valid 10-digit phone number." };

  return {
    viewer: {
      fullName: fullName,
      registrationNumber: registrationNumber,
      branch: branch,
      year: year,
      email: email,
      phone: phone
    }
  };
}

function handleSaveAudiencePending_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var id = String(body.audienceId || "");
    if (!/^AUD-2026-\d{6}$/.test(id)) return err_("Invalid audience ID.");
    if (findAudienceRow_(id) > 0) return ok_({ ok: true, alreadySaved: true, audienceId: id });

    var v = validateViewer_(body);
    if (!v.viewer) return err_(v.error);
    var viewer = v.viewer;

    if (audienceExists_(viewer.registrationNumber, viewer.email))
      return err_("This registration number or email is already registered for the audience.");
    if (countAudience_() >= MAX_VIEWERS)
      return err_("All " + MAX_VIEWERS + " audience seats are booked.");

    audienceSheet_().appendRow([
      id, viewer.fullName, viewer.registrationNumber, viewer.branch, viewer.year,
      viewer.email, viewer.phone, Number(body.amount) || 50,
      "PENDING", "PENDING", String(body.screenshotFileId || ""), new Date(), ""
    ]);

    return ok_({ ok: true, saved: true, audienceId: id });
  } finally {
    lock.releaseLock();
  }
}

function rowToViewer_(v) {
  return {
    audienceId: String(v[AUDIENCE_COLS.AUDIENCE_ID - 1] || ""),
    fullName: String(v[AUDIENCE_COLS.FULL_NAME - 1] || ""),
    registrationNumber: String(v[AUDIENCE_COLS.REG_NO - 1] || ""),
    branch: String(v[AUDIENCE_COLS.BRANCH - 1] || ""),
    year: String(v[AUDIENCE_COLS.YEAR - 1] || ""),
    email: String(v[AUDIENCE_COLS.EMAIL - 1] || ""),
    phone: String(v[AUDIENCE_COLS.PHONE - 1] || ""),
    amount: Number(v[AUDIENCE_COLS.AMOUNT - 1] || 0),
    paymentStatus: String(v[AUDIENCE_COLS.PAYMENT_STATUS - 1] || ""),
    audienceStatus: String(v[AUDIENCE_COLS.AUDIENCE_STATUS - 1] || ""),
    screenshotFileId: String(v[AUDIENCE_COLS.SCREENSHOT_FILE_ID - 1] || ""),
    submittedAt: v[AUDIENCE_COLS.SUBMITTED_AT - 1],
    confirmedAt: v[AUDIENCE_COLS.CONFIRMED_AT - 1]
  };
}

function handleGetAudience_(body) {
  var id = String(body.audienceId || body.applicationId || "");
  if (!/^AUD-2026-\d{6}$/.test(id)) return err_("Invalid audience ID.");
  var r = findAudienceRow_(id);
  if (r < 0) return err_("Audience registration not found.");
  var v = audienceSheet_().getRange(r, 1, 1, AUDIENCE_COLS.TOTAL).getValues()[0];
  var viewer = rowToViewer_(v);
  viewer.ok = true;
  return ok_(viewer);
}

function handleListAudience_(body) {
  var q = String(body.query || "").toLowerCase();
  var page = Math.max(1, Number(body.page || 1));
  var limit = Math.min(50, Math.max(1, Number(body.limit || 25)));
  var sh = audienceSheet_();
  var last = sh.getLastRow();
  var rows = [];
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, AUDIENCE_COLS.TOTAL).getValues();
    for (var i = vals.length - 1; i >= 0; i--) {
      var v = vals[i];
      if (q && [v[0], v[1], v[2], v[5], v[8], v[9]].join(" ").toLowerCase().indexOf(q) < 0) continue;
      rows.push(rowToViewer_(v));
    }
  }
  return ok_({ ok: true, rows: rows.slice((page - 1) * limit, page * limit), total: rows.length, page: page });
}

function handleStatsAudience_() {
  var sh = audienceSheet_();
  var last = sh.getLastRow();
  var confirmed = 0, pending = 0, rejected = 0;
  if (last > 1) {
    var vals = sh.getRange(2, 1, last - 1, AUDIENCE_COLS.TOTAL).getValues();
    for (var i = 0; i < vals.length; i++) {
      var id = String(vals[i][0] || "");
      if (/^AUD-2026-999\d{3}$/.test(id)) continue; // test rows
      var st = String(vals[i][AUDIENCE_COLS.AUDIENCE_STATUS - 1] || "").toUpperCase();
      if (st === "CONFIRMED") confirmed++;
      else if (st === "REJECTED") rejected++;
      else pending++;
    }
  }
  return ok_({
    ok: true,
    confirmed: confirmed,
    pending: pending,
    rejected: rejected,
    capacity: MAX_VIEWERS,
    registered: confirmed + pending,
    seatsLeft: Math.max(0, MAX_VIEWERS - confirmed - pending)
  });
}

function handleApproveAudience_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var id = String(body.audienceId || body.applicationId || "");
    if (!/^AUD-2026-\d{6}$/.test(id)) return err_("Invalid audience ID.");
    var r = findAudienceRow_(id);
    if (r < 0) return err_("Audience registration not found.");

    var sh = audienceSheet_();
    var row = sh.getRange(r, 1, 1, AUDIENCE_COLS.TOTAL).getValues()[0];
    var viewer = rowToViewer_(row);
    if (viewer.audienceStatus === "REJECTED") return err_("This audience registration was rejected.");

    sh.getRange(r, AUDIENCE_COLS.PAYMENT_STATUS, 1, 2).setValues([["PAYMENT_SUCCESS", "CONFIRMED"]]);
    sh.getRange(r, AUDIENCE_COLS.CONFIRMED_AT).setValue(new Date());
    return ok_({ ok: true, audienceId: id, fullName: viewer.fullName, email: viewer.email, status: "CONFIRMED" });
  } finally {
    lock.releaseLock();
  }
}

function handleRejectAudience_(body) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var id = String(body.audienceId || body.applicationId || "");
    if (!/^AUD-2026-\d{6}$/.test(id)) return err_("Invalid audience ID.");
    var r = findAudienceRow_(id);
    if (r < 0) return err_("Audience registration not found.");

    var sh = audienceSheet_();
    var status = String(sh.getRange(r, AUDIENCE_COLS.AUDIENCE_STATUS).getValue() || "").toUpperCase();
    if (status === "CONFIRMED") return err_("Confirmed audience passes cannot be rejected.");

    sh.getRange(r, AUDIENCE_COLS.AUDIENCE_STATUS).setValue("REJECTED");
    return ok_({ ok: true, audienceId: id, rejected: true });
  } finally {
    lock.releaseLock();
  }
}

// ─── Entry point ─────────────────────────────────────────────────────────────
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = prop_("GAS_SECRET", "");
    if (!secret || String(body.secret || "") !== secret) return err_("Unauthorized.");
    switch (String(body.action || "")) {
      case "saveLead":         return handleSaveLead_(body);
      case "uploadScreenshot": return handleUploadScreenshot_(body);
      case "savePending":      return handleSavePending_(body);
      case "get":              return handleGet_(body);
      case "list":             return handleList_(body);
      case "stats":            return handleStats_();
      case "approveTeam":      return handleApproveTeam_(body);
      case "rejectTeam":       return handleRejectTeam_(body);
      case "saveAudiencePending": return handleSaveAudiencePending_(body);
      case "getAudience":      return handleGetAudience_(body);
      case "listAudience":     return handleListAudience_(body);
      case "statsAudience":    return handleStatsAudience_();
      case "approveAudience":  return handleApproveAudience_(body);
      case "rejectAudience":   return handleRejectAudience_(body);
      default:                 return err_("Unknown action.");
    }
  } catch (ex) {
    return err_("Server error: " + ex.message);
  }
}

function doGet() { return ok_({ ok: true, service: "animate-dominate-2026" }); }
