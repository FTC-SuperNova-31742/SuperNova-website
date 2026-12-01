const SHEET_NAME = "Pit Scouting Data";
const PHOTO_FOLDER_NAME = "SuperNOVA 31742 Pit Scouting Photos";
const SCOUTING_SPREADSHEET_ID = "1uxxjEoRYpS1YpkFnztJhX04xxVE3xNB92xFkl--5Jfc";
const ADMIN_SPREADSHEET_ID = "1ns9RLojmf8AaNKSYVvqHISWrg9uHx3tzrH2rEga8kwM";
const ADMIN_SETTINGS_SHEET = "Settings";
const ADMIN_EVENTS_SHEET = "Events";
const ADMIN_RESOURCES_SHEET = "Resources";
const ADMIN_ANNOUNCEMENTS_SHEET = "Announcements";
const ADMIN_MENTORS_SHEET = "Mentors";
const ADMIN_CONTENT_SHEET = "Page Content";
const ATTENDANCE_SPREADSHEET_ID = "12luOdy6siw4L4tiuxuLVjZjb2iCIlmJ-7I4GuVPgCIw";
const ATTENDANCE_ROSTER_SHEET = "Attendance Roster";
const ATTENDANCE_SESSIONS_SHEET = "Attendance Sessions";
const ATTENDANCE_RECORDS_SHEET = "Attendance Records";
const TEAM_CALENDAR_ID = "bvmsftc@gmail.com";
const ADMIN_PASSWORD = "supernova";
const ADMIN_API_VERSION = "2026-11-29.2";

const EVENT_HEADERS = ["ID", "Title", "Date", "Start Time", "End Time", "Location", "Category", "Visibility", "Calendar Event ID"];
const ANNOUNCEMENT_HEADERS = ["ID", "Title", "Message", "Start Date", "End Date"];
const MENTOR_HEADERS = ["ID", "Name", "Role", "Image", "Description", "Sort Order"];
const CONTENT_HEADERS = ["Page", "Key", "Value"];
const ATTENDANCE_ROSTER_HEADERS = ["Member ID", "Name", "Team ID", "Competition Role", "Permission Slip", "Active"];
const ATTENDANCE_SESSION_HEADERS = ["Session ID", "Session Date"];
const ATTENDANCE_RECORD_HEADERS = ["Session ID", "Member ID", "Status"];
const DEFAULT_MENTORS = [
  ["mentor-1", "Tej Shah", "Head Coach", "assets/mugshots/Tej-Shah.jpg", "Tej Shah manages the entire team through logistics, meeting planning, and team guidance, while also guiding the software department.", 10],
  ["mentor-2", "Yutong Zhu", "Lead Software Mentor", "assets/mugshots/Yutong-Zhu.jpg", "Yutong Zhu guides the software department and teaches Java and block-based programming.", 20],
  ["mentor-3", "Leonardo Luna", "Mechanical Mentor", "assets/mugshots/Leonardo-Luna.jpg", "Leonardo Luna helps the mechanical department with fabrication and assembly of the robot.", 30],
  ["mentor-4", "Max Zamora", "Lead Mechanical Mentor", "assets/mugshots/MaxZAMORA.png", "Max Zamora ensures the mechanical department is well organized and helps with robot design and assembly.", 40],
  ["mentor-5", "Jayden Mendoza", "Lead Media Mentor", "assets/mugshots/Jayden Mendoza.png", "Jayden Mendoza ensures meetings and events are filmed, edits team videos, and also helps the software team.", 50],
  ["mentor-6", "Gavin Cook", "Operations Mentor", "assets/mugshots/Gavin-Cook.png", "Gavin Cook helps in any department where support is needed, especially when teams require additional assistance.", 60],
  ["mentor-7", "Jhon Odle", "Mechanical Mentor", "assets/mugshots/Jhon-Odle.png", "Jhon Odle assists the mechanical team with fabrication, assembly, and robot design, helping students develop their skills.", 70]
];

const HEADERS = [
  "Timestamp",
  "Team Number",
  "Team Name",
  "Game Elements Handled",
  "Scoring & Field Tasks",
  "Endgame Specs & Vision",
  "Extra Specs & Notes",
  "Auto Starting Positions",
  "Auto Actions & Scoring",
  "Auto Path Details",
  "Local Outreach",
  "Global Outreach",
  "Special Details",
  "Photo Permission",
  "Robot Photo",
  "Photo URL",
  "Synced At"
];

function doPost(request) {
  try {
    let data = {};

    if (request.parameter && request.parameter.payload) {
      data = JSON.parse(request.parameter.payload);
    } else if (request.postData && request.postData.contents) {
      data = JSON.parse(request.postData.contents);
    }

    if (data.action) {
      if (!data.admin_token || data.admin_token !== ADMIN_PASSWORD) {
        return jsonResponse({ ok: false, error: "Unauthorized" });
      }
      return handleAdminPost(data.action, data.payload || {});
    }

    const sheet = getOrCreateSheet();
    ensureHeaders(sheet);

    let photoUrl = "";
    if (data.photoBase64) {
      photoUrl = savePhotoToDrive(data);
    }

    const rowValues = [
      data.timestamp || new Date(),
      data.teamNumber || "",
      data.teamName || "",
      data.gameElementsHandled || "",
      data.scoringFieldTasks || "",
      data.endgameSpecsVision || "",
      data.extraSpecs || "",
      data.autoStartingPositions || "",
      data.autoActionsScoring || "",
      data.autoPathDetails || "",
      data.localOutreach || "",
      data.globalOutreach || "",
      data.specialDetails || "",
      data.photoPermission || "",
      data.robotPhoto || "",
      photoUrl,
      new Date()
    ];

    const teamNumber = String(data.teamNumber || "").trim();
    const teamName = String(data.teamName || "").trim();
    const existingRow = findTeamRow(sheet, teamNumber, teamName);

    if (existingRow > 0) {
      sheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return jsonResponse({ ok: true, photoUrl: photoUrl });
  } catch (error) {
    return jsonResponse({ ok: false, error: error.toString() });
  }
}

function doGet(request) {
  const callback = request && request.parameter ? request.parameter.callback : "";
  const action = request && request.parameter ? request.parameter.action : "";
  const type = request && request.parameter ? request.parameter.type : "";

  if ((type || action === "events" || action === "announcements" || action === "attendance")
      && request.parameter.admin_token !== ADMIN_PASSWORD) {
    return jsonpResponse({ ok: false, error: "Unauthorized" }, callback);
  }

  if (action === "settings" || type === "settings") {
    const data = { ok: true, settings: getAdminSettings() };
    return type ? adminJsonpResponse(data, callback) : jsonpResponse(data, callback);
  }

  if (action === "events" || type === "events") {
    return adminJsonpResponse({ ok: true, events: getManageableEvents() }, callback);
  }

  if (action === "attendance" || type === "attendance") {
    return adminJsonpResponse({ ok: true, attendance: getAdminAttendance() }, callback);
  }

  if (action === "public_events") {
    return jsonpResponse({ ok: true, events: getUpcomingPublicEvents() }, callback);
  }

  if (action === "resources" || type === "resources") {
    const data = { ok: true, resources: getAdminResources() };
    return type ? adminJsonpResponse(data, callback) : jsonpResponse(data, callback);
  }

  if (action === "announcements" || type === "announcements") {
    return adminJsonpResponse({ ok: true, announcements: getAdminAnnouncements() }, callback);
  }

  if (action === "public_announcements") {
    return jsonpResponse({ ok: true, announcements: getPublicAnnouncements() }, callback);
  }

  if (action === "mentors" || type === "mentors") {
    const data = { ok: true, mentors: getAdminMentors() };
    return type ? adminJsonpResponse(data, callback) : jsonpResponse(data, callback);
  }

  if (action === "site_content" || type === "site_content") {
    const page = request && request.parameter ? request.parameter.page || "" : "";
    const data = { ok: true, content: getSiteContent(page) };
    return type ? adminJsonpResponse(data, callback) : jsonpResponse(data, callback);
  }

  if (action === "test") {
    const sheet = getOrCreateSheet();
    ensureHeaders(sheet);
    const spreadsheet = SpreadsheetApp.openById(SCOUTING_SPREADSHEET_ID);
    return jsonpResponse({
      ok: true,
      service: "SuperNOVA 31742 Pit Scouting",
      sheetName: SHEET_NAME,
      rowCount: Math.max(sheet.getLastRow() - 1, 0),
      spreadsheetUrl: spreadsheet.getUrl()
    }, callback);
  }

  if (action === "entries") {
    const sheet = getOrCreateSheet();
    ensureHeaders(sheet);
    const lastRow = sheet.getLastRow();

    if (lastRow < 2) {
      return jsonpResponse({ ok: true, entries: [] }, callback);
    }

    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const entries = values
      .filter((row) => row[1] || row[2])
      .map((row) => ({
        entryId: "",
        timestamp: row[0] instanceof Date ? row[0].toLocaleString() : String(row[0] || ""),
        teamNumber: String(row[1] || ""),
        teamName: String(row[2] || ""),
        gameElements: String(row[3] || "").split(/[,;]+/).map((item) => item.trim()).filter(Boolean),
        scoringCaps: String(row[4] || "").split(/[,;]+/).map((item) => item.trim()).filter(Boolean),
        endgameSpecs: String(row[5] || "").split(/[,;]+/).map((item) => item.trim()).filter(Boolean),
        capabilitiesNotes: String(row[6] || ""),
        autoStarts: String(row[7] || "").split(/[,;]+/).map((item) => item.trim()).filter(Boolean),
        autoActions: String(row[8] || "").split(/[,;]+/).map((item) => item.trim()).filter(Boolean),
        autoNotes: String(row[9] || ""),
        localOutreach: String(row[10] || ""),
        globalOutreach: String(row[11] || ""),
        specialInfo: String(row[12] || ""),
        photoPermission: String(row[13] || ""),
        hasPhoto: Boolean(row[15]),
        photoUrl: String(row[15] || ""),
        synced: true,
        syncStatus: "verified"
      }));

    return jsonpResponse({ ok: true, entries: entries }, callback);
  }

  return jsonpResponse({ ok: true, service: "SuperNOVA 31742 Pit Scouting" }, callback);
}

function findTeamRow(sheet, teamNumber, teamName) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;

  const teams = sheet.getRange(2, 2, lastRow - 1, 2).getValues();
  for (let index = 0; index < teams.length; index += 1) {
    if (String(teams[index][0]).trim() === teamNumber && String(teams[index][1]).trim() === teamName) {
      return index + 2;
    }
  }
  return 0;
}

function getOrCreateSheet() {
  const spreadsheet = SCOUTING_SPREADSHEET_ID
    ? SpreadsheetApp.openById(SCOUTING_SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  return sheet;
}

function ensureHeaders(sheet) {
  const existing = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const headersMatch = existing.every((value, index) => value === HEADERS[index]);
  if (!headersMatch) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  }
}

function savePhotoToDrive(data) {
  const folder = getOrCreatePhotoFolder();
  const base64 = data.photoBase64.split(",").pop();
  const mimeType = data.photoMimeType || "image/jpeg";
  const safeName = (data.photoName || `team-${data.teamNumber || "unknown"}-${Date.now()}.jpg`).replace(/[^A-Za-z0-9._-]/g, "-");
  const blob = Utilities.newBlob(Utilities.base64Decode(base64), mimeType, safeName);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function getOrCreatePhotoFolder() {
  const folders = DriveApp.getFoldersByName(PHOTO_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(PHOTO_FOLDER_NAME);
}

function jsonpResponse(data, callback) {
  const json = JSON.stringify(data);
  if (callback) {
    return ContentService
      .createTextOutput(`${callback}(${json})`)
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return jsonResponse(data);
}

function adminJsonResponse(data) {
  return jsonResponse({ ...data, adminApiVersion: ADMIN_API_VERSION });
}

function adminJsonpResponse(data, callback) {
  return jsonpResponse({ ...data, adminApiVersion: ADMIN_API_VERSION }, callback);
}

function getOrCreateAdminSheet(name) {
  const spreadsheet = SpreadsheetApp.openById(ADMIN_SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  return sheet;
}

function getAdminSettings() {
  const sheet = getOrCreateAdminSheet(ADMIN_SETTINGS_SHEET);
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 3, 2).setValues([
      ["Key", "Value"],
      ["scout_password", "31742"],
      ["scout_locked", "FALSE"]
    ]);
  }

  const values = sheet.getLastRow() >= 2
    ? sheet.getRange(1, 1, sheet.getLastRow(), 2).getValues()
    : [];

  const settings = { scout_password: "31742", scout_locked: false };
  values.forEach((row) => {
    if (String(row[0]).trim() === "scout_password") settings.scout_password = String(row[1] || "31742");
    if (String(row[0]).trim() === "scout_locked") settings.scout_locked = String(row[1]).toLowerCase() === "true";
  });
  return settings;
}

function setAdminSetting(key, value) {
  const sheet = getOrCreateAdminSheet(ADMIN_SETTINGS_SHEET);
  if (sheet.getLastRow() < 1) sheet.getRange(1, 1, 1, 2).setValues([["Key", "Value"]]);

  const lastRow = Math.max(sheet.getLastRow(), 2);
  const values = sheet.getRange(1, 1, lastRow, 2).getValues();
  for (let index = 0; index < values.length; index += 1) {
    if (String(values[index][0]).trim() === key) {
      sheet.getRange(index + 1, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

function getAdminSetting(key) {
  const sheet = getOrCreateAdminSheet(ADMIN_SETTINGS_SHEET);
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, 2).setValues([["Key", "Value"]]);
    return "";
  }
  if (sheet.getLastRow() < 2) return "";
  const values = sheet.getRange(1, 1, sheet.getLastRow(), 2).getValues();
  const row = values.find((item) => String(item[0]).trim() === key);
  return row ? String(row[1] || "") : "";
}

function getAdminAttendance() {
  const rosterSheet = getOrCreateAdminSheet(ATTENDANCE_ROSTER_SHEET);
  const sessionsSheet = getOrCreateAdminSheet(ATTENDANCE_SESSIONS_SHEET);
  const recordsSheet = getOrCreateAdminSheet(ATTENDANCE_RECORDS_SHEET);
  ensureSheetHeaders(rosterSheet, ATTENDANCE_ROSTER_HEADERS);
  ensureSheetHeaders(sessionsSheet, ATTENDANCE_SESSION_HEADERS);
  ensureSheetHeaders(recordsSheet, ATTENDANCE_RECORD_HEADERS);

  const members = rosterSheet.getLastRow() < 2
    ? []
    : rosterSheet.getRange(2, 1, rosterSheet.getLastRow() - 1, ATTENDANCE_ROSTER_HEADERS.length).getDisplayValues()
      .filter((row) => row[0] && row[1] && String(row[5]).toLowerCase() !== "false")
      .map((row) => ({
        id: String(row[0]),
        name: String(row[1]),
        teamId: String(row[2] || ""),
        competitionRole: String(row[3] || ""),
        permissionSlip: String(row[4] || "")
      }));
  const sessions = sessionsSheet.getLastRow() < 2
    ? []
    : sessionsSheet.getRange(2, 1, sessionsSheet.getLastRow() - 1, ATTENDANCE_SESSION_HEADERS.length).getDisplayValues()
      .filter((row) => row[0] && row[1])
      .map((row) => ({ id: String(row[0]), date: String(row[1]) }));
  const records = recordsSheet.getLastRow() < 2
    ? []
    : recordsSheet.getRange(2, 1, recordsSheet.getLastRow() - 1, ATTENDANCE_RECORD_HEADERS.length).getDisplayValues()
      .filter((row) => row[0] && row[1])
      .map((row) => ({
        sessionId: String(row[0]),
        memberId: String(row[1]),
        status: normalizeAttendanceStatus(row[2])
      }));

  return {
    members,
    sessions,
    records,
    imported: Boolean(getAdminSetting("attendance_imported_at"))
  };
}

function normalizeAttendanceStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  const statuses = {
    present: "Present",
    absent: "Absent",
    excused: "Excused",
    unmarked: "Unmarked"
  };
  return statuses[status] || "Unmarked";
}

function importAttendanceRoster() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (getAdminSetting("attendance_imported_at")) {
      throw new Error("The attendance roster has already been imported.");
    }

    const rosterSheet = getOrCreateAdminSheet(ATTENDANCE_ROSTER_SHEET);
    const sessionsSheet = getOrCreateAdminSheet(ATTENDANCE_SESSIONS_SHEET);
    const recordsSheet = getOrCreateAdminSheet(ATTENDANCE_RECORDS_SHEET);
    ensureSheetHeaders(rosterSheet, ATTENDANCE_ROSTER_HEADERS);
    ensureSheetHeaders(sessionsSheet, ATTENDANCE_SESSION_HEADERS);
    ensureSheetHeaders(recordsSheet, ATTENDANCE_RECORD_HEADERS);
    if ([rosterSheet, sessionsSheet, recordsSheet].some((sheet) => sheet.getLastRow() > 1)) {
      throw new Error("Attendance data already exists in the admin spreadsheet; the import will not overwrite it.");
    }

    const source = SpreadsheetApp.openById(ATTENDANCE_SPREADSHEET_ID);
    const membersByKey = new Map();
    const sessions = [];
    const records = [];

    source.getSheets().forEach((sourceSheet) => {
      const values = sourceSheet.getDataRange().getDisplayValues();
      const headerIndex = values.findIndex((row) => {
        const headers = row.map(normalizeAttendanceHeader);
        return headers.some((header) => header === "name" || header === "first name")
          && headers.some((header) => header === "comp" || header === "competition" || header === "competition role")
          && headers.some((header) => header.includes("permission") || header.includes("permis"))
          && headers.some((header) => header === "email" || header === "team id" || header === "ftc id");
      });
      if (headerIndex < 0) return;

      const headers = values[headerIndex].map(normalizeAttendanceHeader);
      const nameIndex = headers.findIndex((header) => header === "name" || header === "first name");
      const teamIdIndex = headers.findIndex((header) => header === "team id" || header === "ftc id" || header === "email");
      const roleIndex = headers.findIndex((header) => header === "comp" || header === "competition" || header === "competition role");
      const permissionIndex = headers.findIndex((header) => header.includes("permission") || header.includes("permis"));
      const attendanceIndex = headers.findIndex((header) => header === "attendance" || header === "status");
      const sessionId = `legacy-${Utilities.getUuid()}`;
      const sessionDate = sourceSheet.getName();
      const sessionRecords = [];

      values.slice(headerIndex + 1).forEach((row) => {
        const name = String(row[nameIndex] || "").trim();
        if (!name) return;

        const sourceTeamId = String(row[teamIdIndex] || "").trim();
        const teamId = /^\d{4,10}$/.test(sourceTeamId) ? sourceTeamId : "";
        const memberKey = (teamId || name).toLowerCase();
        let member = membersByKey.get(memberKey);
        if (!member) {
          member = {
            id: `member-${Utilities.getUuid()}`,
            name,
            teamId,
            competitionRole: String(row[roleIndex] || "").trim(),
            permissionSlip: String(row[permissionIndex] || "").trim()
          };
          membersByKey.set(memberKey, member);
        } else {
          member.name = name;
          member.teamId = teamId || member.teamId;
          member.competitionRole = String(row[roleIndex] || "").trim() || member.competitionRole;
          member.permissionSlip = String(row[permissionIndex] || "").trim() || member.permissionSlip;
        }

        sessionRecords.push([sessionId, member.id, normalizeAttendanceStatus(row[attendanceIndex >= 0 ? attendanceIndex : 0])]);
      });

      if (sessionRecords.length) {
        sessions.push([sessionId, sessionDate]);
        records.push(...sessionRecords);
      }
    });

    const members = [...membersByKey.values()];
    if (!members.length || !sessions.length) {
      throw new Error("No roster tabs with the expected name, team ID, competition, and permission columns were found.");
    }

    rosterSheet.getRange(2, 1, members.length, ATTENDANCE_ROSTER_HEADERS.length)
      .setValues(members.map((member) => [
        member.id,
        member.name,
        member.teamId,
        member.competitionRole,
        member.permissionSlip,
        true
      ]));
    sessionsSheet.getRange(2, 1, sessions.length, ATTENDANCE_SESSION_HEADERS.length).setValues(sessions);
    recordsSheet.getRange(2, 1, records.length, ATTENDANCE_RECORD_HEADERS.length).setValues(records);
    setAdminSetting("attendance_imported_at", new Date().toISOString());
    return getAdminAttendance();
  } finally {
    lock.releaseLock();
  }
}

function normalizeAttendanceHeader(value) {
  return String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, " ").trim();
}

function createAttendanceSession(payload) {
  const date = String(payload.date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Choose a valid attendance date.");

  const attendance = getAdminAttendance();
  if (!attendance.members.length) throw new Error("Import the roster before creating an attendance session.");
  if (attendance.sessions.some((session) => session.date === date)) {
    throw new Error("An attendance session already exists for that date.");
  }

  const sessionId = `session-${date}`;
  const sessionsSheet = getOrCreateAdminSheet(ATTENDANCE_SESSIONS_SHEET);
  const recordsSheet = getOrCreateAdminSheet(ATTENDANCE_RECORDS_SHEET);
  sessionsSheet.appendRow([sessionId, date]);
  const rows = attendance.members.map((member) => [sessionId, member.id, "Unmarked"]);
  if (rows.length) {
    recordsSheet.getRange(recordsSheet.getLastRow() + 1, 1, rows.length, ATTENDANCE_RECORD_HEADERS.length).setValues(rows);
  }
  return getAdminAttendance();
}

function saveAttendance(payload) {
  if (!Array.isArray(payload.members) || !Array.isArray(payload.records)) {
    throw new Error("Roster and attendance changes must be provided.");
  }

  const attendance = getAdminAttendance();
  const rosterSheet = getOrCreateAdminSheet(ATTENDANCE_ROSTER_SHEET);
  const existingRows = rosterSheet.getLastRow() < 2
    ? []
    : rosterSheet.getRange(2, 1, rosterSheet.getLastRow() - 1, ATTENDANCE_ROSTER_HEADERS.length).getValues();
  const rosterRowById = new Map(existingRows.map((row, index) => [String(row[0]), index + 2]));
  const submittedIds = new Set();
  const validMembers = new Map();

  payload.members.forEach((member) => {
    const id = String(member.id || "").trim();
    const name = String(member.name || "").trim();
    if (!id || !name || submittedIds.has(id)) throw new Error("Every roster member needs a unique ID and name.");
    submittedIds.add(id);
    validMembers.set(id, {
      id,
      name,
      teamId: String(member.teamId || "").trim(),
      competitionRole: String(member.competitionRole || "").trim(),
      permissionSlip: String(member.permissionSlip || "").trim()
    });
  });

  const sessionId = String(payload.sessionId || "").trim();
  if (!sessionId && payload.records.length) throw new Error("Select an attendance session before saving attendance.");
  if (sessionId && !attendance.sessions.some((session) => session.id === sessionId)) {
    throw new Error("The selected attendance session no longer exists.");
  }

  const recordValues = new Map();
  payload.records.forEach((record) => {
    const memberId = String(record.memberId || "").trim();
    if (!validMembers.has(memberId)) throw new Error("Attendance contains a member who is not in the roster.");
    if (record.sessionId && String(record.sessionId) !== sessionId) {
      throw new Error("Attendance records must match the selected session.");
    }
    if (recordValues.has(memberId)) throw new Error("Attendance contains duplicate member records.");
    const status = String(record.status || "").trim();
    if (!["Present", "Absent", "Excused", "Unmarked"].includes(status)) {
      throw new Error("Choose a valid attendance status.");
    }
    recordValues.set(memberId, status);
  });

  const rowsToAdd = [];
  validMembers.forEach((member) => {
    const rowValues = [member.id, member.name, member.teamId, member.competitionRole, member.permissionSlip, true];
    const rowNumber = rosterRowById.get(member.id);
    if (rowNumber) rosterSheet.getRange(rowNumber, 1, 1, ATTENDANCE_ROSTER_HEADERS.length).setValues([rowValues]);
    else rowsToAdd.push(rowValues);
  });
  if (rowsToAdd.length) {
    rosterSheet.getRange(rosterSheet.getLastRow() + 1, 1, rowsToAdd.length, ATTENDANCE_ROSTER_HEADERS.length).setValues(rowsToAdd);
  }

  if (sessionId) {
    const recordsSheet = getOrCreateAdminSheet(ATTENDANCE_RECORDS_SHEET);
    const storedRecords = recordsSheet.getLastRow() < 2
      ? []
      : recordsSheet.getRange(2, 1, recordsSheet.getLastRow() - 1, ATTENDANCE_RECORD_HEADERS.length).getValues();
    const recordRowByMemberId = new Map();
    storedRecords.forEach((row, index) => {
      if (String(row[0]) === sessionId) recordRowByMemberId.set(String(row[1]), index + 2);
    });

    const rowsToAdd = [];
    recordValues.forEach((status, memberId) => {
      const rowNumber = recordRowByMemberId.get(memberId);
      if (rowNumber) recordsSheet.getRange(rowNumber, 3).setValue(status);
      else rowsToAdd.push([sessionId, memberId, status]);
    });
    if (rowsToAdd.length) {
      recordsSheet.getRange(recordsSheet.getLastRow() + 1, 1, rowsToAdd.length, ATTENDANCE_RECORD_HEADERS.length).setValues(rowsToAdd);
    }
  }

  return getAdminAttendance();
}

function getAdminEventSheet() {
  const sheet = getOrCreateAdminSheet(ADMIN_EVENTS_SHEET);
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, EVENT_HEADERS.length).setValues([EVENT_HEADERS]);
  } else if (sheet.getRange(1, EVENT_HEADERS.length).getValue() !== EVENT_HEADERS[EVENT_HEADERS.length - 1]) {
    sheet.getRange(1, EVENT_HEADERS.length).setValue(EVENT_HEADERS[EVENT_HEADERS.length - 1]);
  }
  return sheet;
}

function getAdminEvents() {
  const sheet = getAdminEventSheet();
  if (sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, EVENT_HEADERS.length).getValues()
    .filter((row) => row[0] || row[1])
    .map((row) => ({
      id: String(row[0] || ""),
      title: String(row[1] || ""),
      date: row[2] instanceof Date ? Utilities.formatDate(row[2], Session.getScriptTimeZone(), "yyyy-MM-dd") : String(row[2] || ""),
      startTime: formatSheetTime(row[3]),
      endTime: formatSheetTime(row[4]),
      location: String(row[5] || ""),
      category: String(row[6] || "Team Meeting"),
      visibility: String(row[7] || "Public"),
      calendarEventId: String(row[8] || "")
    }));
}

function formatSheetTime(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "HH:mm");
  }
  if (typeof value === "number" && value >= 0 && value < 1) {
    const minutes = Math.round(value * 24 * 60);
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  }
  return String(value || "");
}

function getManageableEvents() {
  const adminEvents = getAdminEvents();
  const calendarEvents = getUpcomingCalendarEvents();
  const usedCalendarIds = new Set();
  const eventKeys = new Set();

  const events = adminEvents.map((adminEvent) => {
    const calendarEvent = calendarEvents.find((event) =>
      (adminEvent.calendarEventId && event.calendarEventId === adminEvent.calendarEventId)
      || (!adminEvent.calendarEventId && publicEventKey(event) === publicEventKey(adminEvent))
    );
    if (!calendarEvent) {
      eventKeys.add(publicEventKey(adminEvent));
      return { ...adminEvent, source: "admin" };
    }

    usedCalendarIds.add(calendarEvent.calendarEventId);
    eventKeys.add(publicEventKey(calendarEvent));
    return {
      ...calendarEvent,
      ...adminEvent,
      title: calendarEvent.title,
      date: calendarEvent.date,
      startTime: calendarEvent.startTime,
      endTime: calendarEvent.endTime,
      location: calendarEvent.location,
      calendarEventId: calendarEvent.calendarEventId,
      source: "admin"
    };
  });

  calendarEvents.forEach((event) => {
    if (usedCalendarIds.has(event.calendarEventId) || eventKeys.has(publicEventKey(event))) return;
    eventKeys.add(publicEventKey(event));
    events.push({ ...event, id: `calendar-${event.calendarEventId}`, source: "calendar" });
  });

  return events.sort((first, second) =>
    `${first.date} ${first.startTime || ""}`.localeCompare(`${second.date} ${second.startTime || ""}`)
  );
}

function getUpcomingPublicEvents() {
  const calendarEvents = getUpcomingCalendarEvents();
  const calendarById = new Map(calendarEvents.map((event) => [event.calendarEventId, event]));
  const events = [];
  const knownEvents = new Set();

  getAdminEvents().forEach((adminEvent) => {
    if (adminEvent.visibility === "Team Only") return;
    const calendarEvent = calendarById.get(adminEvent.calendarEventId)
      || calendarEvents.find((event) => publicEventKey(event) === publicEventKey(adminEvent));
    if (adminEvent.calendarEventId && !calendarEvent) return;

    const event = calendarEvent
      ? { ...adminEvent, ...calendarEvent, id: adminEvent.id, category: adminEvent.category, visibility: adminEvent.visibility }
      : adminEvent;
    const key = publicEventKey(event);
    if (knownEvents.has(key)) return;
    knownEvents.add(key);
    events.push(event);
  });

  calendarEvents.forEach((event) => {
    const key = publicEventKey(event);
    if (knownEvents.has(key)) return;
    knownEvents.add(key);
    events.push(event);
  });

  return events;
}

function getUpcomingCalendarEvents() {
  const calendar = getTeamCalendar();
  const startDate = new Date();
  const endDate = new Date(9999, 11, 31, 23, 59, 59);
  const pageSize = 250;
  const events = [];
  let offset = 0;

  while (true) {
    const page = calendar.getEvents(startDate, endDate, { start: offset, max: pageSize });
    page.forEach((event) => {
      if (event.getVisibility() === CalendarApp.Visibility.PRIVATE) return;

      const allDay = event.isAllDayEvent();
      const calendarEventId = String(event.getId());
      events.push({
        id: `calendar-${calendarEventId}`,
        calendarEventId: calendarEventId,
        title: event.getTitle(),
        date: Utilities.formatDate(event.getStartTime(), calendar.getTimeZone(), "yyyy-MM-dd"),
        startTime: allDay ? "" : Utilities.formatDate(event.getStartTime(), calendar.getTimeZone(), "HH:mm"),
        endTime: allDay ? "" : Utilities.formatDate(event.getEndTime(), calendar.getTimeZone(), "HH:mm"),
        location: event.getLocation(),
        category: "Google Calendar",
        visibility: "Public",
        allDay: allDay
      });
    });

    if (page.length < pageSize) break;
    offset += page.length;
  }

  return events;
}

function createOrUpdateCalendarEvent(payload, calendarEventId) {
  const calendar = getTeamCalendar();
  const allDay = !(payload.startTime && payload.endTime);
  if (!payload.title || !payload.date) throw new Error("Event title and date are required");
  if (Boolean(payload.startTime) !== Boolean(payload.endTime)) {
    throw new Error("Enter both event times, or leave both blank for an all-day event");
  }

  const eventDate = Utilities.parseDate(payload.date, calendar.getTimeZone(), "yyyy-MM-dd");
  const existingEvent = calendarEventId ? calendar.getEventById(calendarEventId) : null;
  let event = existingEvent;

  if (allDay) {
    if (event) {
      event.setAllDayDate(eventDate);
      event.setTitle(payload.title);
      event.setLocation(payload.location || "");
    } else {
      event = calendar.createAllDayEvent(payload.title, eventDate, { location: payload.location || "" });
    }
  } else {
    const start = Utilities.parseDate(`${payload.date} ${payload.startTime}`, calendar.getTimeZone(), "yyyy-MM-dd HH:mm");
    const end = Utilities.parseDate(`${payload.date} ${payload.endTime}`, calendar.getTimeZone(), "yyyy-MM-dd HH:mm");
    if (end <= start) throw new Error("The event end time must be after its start time");

    if (event) {
      event.setTime(start, end);
      event.setTitle(payload.title);
      event.setLocation(payload.location || "");
    } else {
      event = calendar.createEvent(payload.title, start, end, { location: payload.location || "" });
    }
  }

  event.setVisibility(payload.visibility === "Team Only" ? CalendarApp.Visibility.PRIVATE : CalendarApp.Visibility.PUBLIC);
  return event;
}

function getTeamCalendar() {
  const calendar = CalendarApp.getCalendarById(TEAM_CALENDAR_ID);
  if (!calendar) {
    throw new Error(`Could not access team calendar ${TEAM_CALENDAR_ID}`);
  }
  return calendar;
}

function publicEventKey(event) {
  return [event.date, event.title, event.location]
    .map((value) => String(value || "").trim().toLowerCase())
    .join("|");
}

function getAdminResources() {
  const sheet = getOrCreateAdminSheet(ADMIN_RESOURCES_SHEET);
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, 5).setValues([["ID", "Title", "URL", "Category", "Description"]]);
  }
  if (sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues()
    .filter((row) => row[0] || row[1])
    .map((row) => ({
      id: String(row[0] || ""),
      title: String(row[1] || ""),
      url: String(row[2] || ""),
      category: String(row[3] || "Software"),
      description: String(row[4] || "")
    }));
}

function getAdminAnnouncements() {
  const sheet = getOrCreateAdminSheet(ADMIN_ANNOUNCEMENTS_SHEET);
  ensureSheetHeaders(sheet, ANNOUNCEMENT_HEADERS);
  if (sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, ANNOUNCEMENT_HEADERS.length).getValues()
    .filter((row) => row[0] || row[1])
    .map((row) => ({
      id: String(row[0] || ""),
      title: String(row[1] || ""),
      message: String(row[2] || ""),
      startDate: formatSheetDate(row[3]),
      endDate: formatSheetDate(row[4])
    }));
}

function getPublicAnnouncements() {
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  return getAdminAnnouncements().filter((announcement) =>
    (!announcement.startDate || announcement.startDate <= today)
    && (!announcement.endDate || announcement.endDate >= today)
  );
}

function getAdminMentors() {
  const sheet = getOrCreateAdminSheet(ADMIN_MENTORS_SHEET);
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, MENTOR_HEADERS.length).setValues([MENTOR_HEADERS]);
    sheet.getRange(2, 1, DEFAULT_MENTORS.length, MENTOR_HEADERS.length).setValues(DEFAULT_MENTORS);
  }
  if (sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, MENTOR_HEADERS.length).getValues()
    .filter((row) => row[0] || row[1])
    .map((row) => ({
      id: String(row[0] || ""),
      name: String(row[1] || ""),
      role: String(row[2] || ""),
      img: String(row[3] || ""),
      description: String(row[4] || ""),
      sortOrder: Number(row[5]) || 0
    }))
    .sort((first, second) => first.sortOrder - second.sortOrder || first.name.localeCompare(second.name));
}

function getSiteContent(page) {
  const sheet = getOrCreateAdminSheet(ADMIN_CONTENT_SHEET);
  ensureSheetHeaders(sheet, CONTENT_HEADERS);
  if (sheet.getLastRow() < 2) return [];

  return sheet.getRange(2, 1, sheet.getLastRow() - 1, CONTENT_HEADERS.length).getValues()
    .filter((row) => row[0] && row[1] && (!page || String(row[0]) === page))
    .map((row) => ({
      page: String(row[0]),
      key: String(row[1]),
      value: String(row[2] || "")
    }));
}

function ensureSheetHeaders(sheet, headers) {
  if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
}

function formatSheetDate(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(value || "");
}

function handleAdminPost(action, payload) {
  if (action === "import_attendance") {
    return adminJsonResponse({ ok: true, attendance: importAttendanceRoster() });
  }

  if (action === "create_attendance_session") {
    return adminJsonResponse({ ok: true, attendance: createAttendanceSession(payload) });
  }

  if (action === "save_attendance") {
    return adminJsonResponse({ ok: true, attendance: saveAttendance(payload) });
  }

  if (action === "update_scout_password") {
    setAdminSetting("scout_password", payload.scout_password || "31742");
    return adminJsonResponse({ ok: true, settings: getAdminSettings() });
  }

  if (action === "update_scout_lock") {
    setAdminSetting("scout_locked", payload.scout_locked ? "TRUE" : "FALSE");
    return adminJsonResponse({ ok: true, settings: getAdminSettings() });
  }

  if (action === "add_event") {
    const sheet = getAdminEventSheet();
    const id = payload.id || `event-${Date.now()}`;
    const calendarEvent = createOrUpdateCalendarEvent(payload, "");
    sheet.appendRow(eventRowValues(id, payload, calendarEvent.getId()));
    return adminJsonResponse({ ok: true, events: getManageableEvents() });
  }

  if (action === "update_event") {
    const sheet = getAdminEventSheet();
    const rowNumber = findRowNumberById(sheet, payload.id);
    const row = rowNumber ? sheet.getRange(rowNumber, 1, 1, EVENT_HEADERS.length).getValues()[0] : null;
    const calendarEventId = String((row && row[8]) || payload.calendarEventId || String(payload.id || "").replace(/^calendar-/, ""));
    const calendarEvent = createOrUpdateCalendarEvent(payload, calendarEventId);
    const id = row ? String(row[0]) : `event-${Date.now()}`;
    const values = eventRowValues(id, payload, calendarEvent.getId());

    if (rowNumber) {
      sheet.getRange(rowNumber, 1, 1, EVENT_HEADERS.length).setValues([values]);
    } else {
      sheet.appendRow(values);
    }

    return adminJsonResponse({ ok: true, events: getManageableEvents() });
  }

  if (action === "delete_event") {
    const sheet = getAdminEventSheet();
    const rowNumber = findRowNumberById(sheet, payload.id);
    const row = rowNumber ? sheet.getRange(rowNumber, 1, 1, EVENT_HEADERS.length).getValues()[0] : null;
    const calendarEventId = String((row && row[8]) || payload.calendarEventId || String(payload.id || "").replace(/^calendar-/, ""));
    if (calendarEventId) {
      const calendarEvent = getTeamCalendar().getEventById(calendarEventId);
      if (calendarEvent) calendarEvent.deleteEvent();
    }
    if (rowNumber) sheet.deleteRow(rowNumber);
    return adminJsonResponse({ ok: true, events: getManageableEvents() });
  }

  if (action === "add_resource") {
    const sheet = getOrCreateAdminSheet(ADMIN_RESOURCES_SHEET);
    if (sheet.getLastRow() < 1) sheet.getRange(1, 1, 1, 5).setValues([["ID", "Title", "URL", "Category", "Description"]]);
    sheet.appendRow([payload.id || `resource-${Date.now()}`, payload.title || "", payload.url || "", payload.category || "Software", payload.description || ""]);
    return adminJsonResponse({ ok: true, resources: getAdminResources() });
  }

  if (action === "delete_resource") {
    const sheet = getOrCreateAdminSheet(ADMIN_RESOURCES_SHEET);
    deleteRowById(sheet, payload.id);
    return adminJsonResponse({ ok: true, resources: getAdminResources() });
  }

  if (action === "add_announcement" || action === "update_announcement") {
    const sheet = getOrCreateAdminSheet(ADMIN_ANNOUNCEMENTS_SHEET);
    ensureSheetHeaders(sheet, ANNOUNCEMENT_HEADERS);
    if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
      throw new Error("Announcement end date must be on or after its start date");
    }
    const id = payload.id || `announcement-${Date.now()}`;
    const values = [id, payload.title || "", payload.message || "", payload.startDate || "", payload.endDate || ""];
    const rowNumber = action === "update_announcement" ? findRowNumberById(sheet, id) : 0;
    if (action === "update_announcement" && !rowNumber) throw new Error("Announcement not found");
    if (rowNumber) sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
    else sheet.appendRow(values);
    return adminJsonResponse({ ok: true, announcements: getAdminAnnouncements() });
  }

  if (action === "delete_announcement") {
    deleteRowById(getOrCreateAdminSheet(ADMIN_ANNOUNCEMENTS_SHEET), payload.id);
    return adminJsonResponse({ ok: true, announcements: getAdminAnnouncements() });
  }

  if (action === "add_mentor" || action === "update_mentor") {
    const sheet = getOrCreateAdminSheet(ADMIN_MENTORS_SHEET);
    ensureSheetHeaders(sheet, MENTOR_HEADERS);
    const id = payload.id || `mentor-${Date.now()}`;
    const values = [
      id,
      payload.name || "",
      payload.role || "",
      payload.img || "",
      payload.description || "",
      Number(payload.sortOrder) || sheet.getLastRow() * 10
    ];
    const rowNumber = action === "update_mentor" ? findRowNumberById(sheet, id) : 0;
    if (action === "update_mentor" && !rowNumber) throw new Error("Mentor not found");
    if (rowNumber) sheet.getRange(rowNumber, 1, 1, values.length).setValues([values]);
    else sheet.appendRow(values);
    return adminJsonResponse({ ok: true, mentors: getAdminMentors() });
  }

  if (action === "delete_mentor") {
    deleteRowById(getOrCreateAdminSheet(ADMIN_MENTORS_SHEET), payload.id);
    return adminJsonResponse({ ok: true, mentors: getAdminMentors() });
  }

  if (action === "save_site_content") {
    saveSiteContent(payload);
    return adminJsonResponse({ ok: true, content: getSiteContent(payload.page) });
  }

  return adminJsonResponse({ ok: false, error: "Unknown action" });
}

function eventRowValues(id, payload, calendarEventId) {
  return [
    id,
    payload.title || "",
    payload.date || "",
    payload.startTime || "",
    payload.endTime || "",
    payload.location || "",
    payload.category || "Team Meeting",
    payload.visibility || "Public",
    calendarEventId || ""
  ];
}

function findRowNumberById(sheet, id) {
  if (!id || sheet.getLastRow() < 2) return 0;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (let index = 0; index < values.length; index += 1) {
    if (String(values[index][0]) === String(id)) return index + 2;
  }
  return 0;
}

function saveSiteContent(payload) {
  const validPages = ["home", "about", "biobuzz", "resources", "contact"];
  if (!validPages.includes(String(payload.page || "")) || !Array.isArray(payload.fields)) {
    throw new Error("Invalid page content");
  }

  const sheet = getOrCreateAdminSheet(ADMIN_CONTENT_SHEET);
  ensureSheetHeaders(sheet, CONTENT_HEADERS);
  payload.fields.forEach((field) => {
    if (!field.key) throw new Error("Content field key is required");
    const lastRow = sheet.getLastRow();
    const rows = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, 2).getValues() : [];
    const index = rows.findIndex((row) => String(row[0]) === payload.page && String(row[1]) === field.key);
    const values = [payload.page, field.key, String(field.value || "")];
    if (index >= 0) sheet.getRange(index + 2, 1, 1, values.length).setValues([values]);
    else sheet.appendRow(values);
  });
}

function deleteRowById(sheet, id) {
  const rowNumber = findRowNumberById(sheet, id);
  if (rowNumber) sheet.deleteRow(rowNumber);
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
