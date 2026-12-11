/**
 * Google Apps Script Web App for Nalanda Concept School Admissions (Option B)
 *
 * Setup:
 * 1. Open your Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file and save.
 * 3. (Optional security) Set EXPECTED_SECRET below to match GOOGLE_ADMISSIONS_SCRIPT_SECRET in server/.env.
 * 4. Click Deploy -> New deployment (or Manage deployments -> Edit -> New version) -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Authorize Google Sheets, Gmail, and Google Drive permissions when prompted.
 */

const EXPECTED_SECRET = '';
const SHEET_NAME = 'Admissions';
const DRIVE_FOLDER_NAME = 'Nalanda Admissions Documents';

const HEADERS = [
  'Application ID',
  'Submitted At',
  'Student Name',
  'Date of Birth',
  'Gender',
  'Applied Grade',
  'Blood Group',
  'Aadhar Number',
  'Previous School',
  'Father Name',
  'Father Occupation',
  'Mother Name',
  'Mother Occupation',
  'Contact Phone',
  'Email',
  'Address',
  'City',
  'PIN Code',
  'Status',
  'Interaction Schedule',
  'Admin Remarks',
  'Photo Link',
  'Aadhar Copy Link',
];

function getOrCreateAdmissionsSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    if (sheet.getName() === 'Sheet1' && sheet.getLastRow() === 0) {
      sheet.setName(SHEET_NAME);
    }
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e6f4ea');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateDriveFolder() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function saveDataUriToDrive(folder, dataUri, baseName) {
  if (!dataUri || typeof dataUri !== 'string') return '';
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return '';

  const mimeType = match[1];
  const base64Body = match[2];
  const extMap = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
  };
  const ext = extMap[mimeType.toLowerCase()] || 'bin';
  const bytes = Utilities.base64Decode(base64Body);
  const blob = Utilities.newBlob(bytes, mimeType, baseName + '.' + ext);
  const file = folder.createFile(blob);
  return file.getUrl();
}

function safeCell(value) {
  const str = String(value == null ? '' : value);
  return /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
}

function digitsOnly(value) {
  return String(value == null ? '' : value).replace(/\D/g, '');
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (EXPECTED_SECRET && payload.secret !== EXPECTED_SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, error: 'Unauthorized secret' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = getOrCreateAdmissionsSheet();
    const action = payload.action || 'submit';
    const app = payload.application || {};

    if (action === 'track') {
      const appId = String(payload.application_id || '').trim().toUpperCase();
      const verification = String(payload.verification || '').trim();
      const verifyDigits = digitsOnly(verification).slice(-10);
      const lastRow = sheet.getLastRow();

      if (appId && verification && lastRow >= 2) {
        const rows = sheet.getRange(2, 1, lastRow - 1, 21).getValues();
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const rowId = String(row[0] || '').trim().toUpperCase();
          if (rowId === appId) {
            const rowDob = String(row[3] || '').trim();
            const rowPhone = digitsOnly(row[13]).slice(-10);
            const phoneOk = verifyDigits.length >= 10 && rowPhone === verifyDigits;
            const dobOk = rowDob === verification;
            if (phoneOk || dobOk) {
              return ContentService.createTextOutput(
                JSON.stringify({
                  success: true,
                  found: true,
                  application: {
                    application_id: rowId,
                    student_name: String(row[2] || ''),
                    applied_grade: String(row[5] || ''),
                    status: String(row[18] || 'Submitted'),
                    interaction_date: String(row[19] || ''),
                    admin_remarks: String(row[20] || ''),
                  },
                })
              ).setMimeType(ContentService.MimeType.JSON);
            }
          }
        }
      }

      return ContentService.createTextOutput(
        JSON.stringify({ success: true, found: false })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'update_status') {
      const appId = String(app.application_id || '').trim().toUpperCase();
      if (!appId) {
        return ContentService.createTextOutput(
          JSON.stringify({ success: false, error: 'Missing application_id' })
        ).setMimeType(ContentService.MimeType.JSON);
      }

      const lastRow = sheet.getLastRow();
      let updatedRow = false;
      if (lastRow >= 2) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0] || '').trim().toUpperCase() === appId) {
            const rowNum = i + 2;
            sheet.getRange(rowNum, 19).setValue(safeCell(app.status || 'Submitted'));
            sheet.getRange(rowNum, 20).setValue(safeCell(app.interaction_date || ''));
            sheet.getRange(rowNum, 21).setValue(safeCell(app.admin_remarks || ''));
            updatedRow = true;
            break;
          }
        }
      }

      return ContentService.createTextOutput(
        JSON.stringify({ success: true, updatedRow: updatedRow })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // Save Photo & Aadhar Copy to Google Drive (if provided)
    let photoUrl = '';
    let aadharCopyUrl = '';
    try {
      if (app.photo_data || app.aadhar_copy_data) {
        const folder = getOrCreateDriveFolder();
        const filePrefix = (app.application_id || 'NCS') + '_' + String(app.student_name || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
        if (app.photo_data) {
          photoUrl = saveDataUriToDrive(folder, app.photo_data, filePrefix + '_Photo');
        }
        if (app.aadhar_copy_data) {
          aadharCopyUrl = saveDataUriToDrive(folder, app.aadhar_copy_data, filePrefix + '_Aadhar');
        }
      }
    } catch (driveErr) {
      Logger.log('Drive upload warning: ' + driveErr.message);
    }

    // Default action: 'submit' — append row and send notification email
    sheet.appendRow([
      safeCell(app.application_id),
      safeCell(app.submitted_at || new Date().toLocaleString('en-IN')),
      safeCell(app.student_name),
      safeCell(app.dob),
      safeCell(app.gender),
      safeCell(app.applied_grade),
      safeCell(app.blood_group || 'Unknown'),
      safeCell(app.aadhar_number),
      safeCell(app.previous_school),
      safeCell(app.father_name),
      safeCell(app.father_occupation),
      safeCell(app.mother_name),
      safeCell(app.mother_occupation),
      safeCell(app.contact_phone),
      safeCell(app.email),
      safeCell(app.address),
      safeCell(app.city),
      safeCell(app.pin_code),
      safeCell(app.status || 'Submitted'),
      safeCell(app.interaction_date || ''),
      safeCell(app.admin_remarks || ''),
      safeCell(photoUrl || (app.photo_data ? 'Uploaded in Portal' : '')),
      safeCell(aadharCopyUrl || (app.aadhar_copy_data ? 'Uploaded in Portal' : '')),
    ]);

    const notifyEmail = String(payload.notifyEmail || '').trim();
    let emailSent = false;
    if (notifyEmail) {
      const subject =
        'New Admission Application: ' +
        (app.student_name || 'Applicant') +
        ' (' +
        (app.applied_grade || '') +
        ') [' +
        (app.application_id || '') +
        ']';
      const body =
        'New Online Admission Application Received\n\n' +
        'Application ID:  ' + (app.application_id || '') + '\n' +
        'Student Name:    ' + (app.student_name || '') + '\n' +
        'DOB / Gender:    ' + (app.dob || '') + ' / ' + (app.gender || '') + '\n' +
        'Applied Grade:   ' + (app.applied_grade || '') + '\n' +
        'Aadhar Number:   ' + (app.aadhar_number || '') + '\n' +
        'Father Name:     ' + (app.father_name || '') + '\n' +
        'Mother Name:     ' + (app.mother_name || '') + '\n' +
        'Contact Phone:   ' + (app.contact_phone || '') + '\n' +
        'Email:           ' + (app.email || '') + '\n' +
        'Address:         ' + (app.address || '') + ', ' + (app.city || '') + ' - ' + (app.pin_code || '') + '\n' +
        'Previous School: ' + (app.previous_school || 'N/A') + '\n' +
        'Photo Drive URL: ' + (photoUrl || 'Saved in portal') + '\n' +
        'Aadhar Copy URL: ' + (aadharCopyUrl || 'Saved in portal') + '\n\n' +
        'Recorded automatically in your Admissions Google Sheet.';

      MailApp.sendEmail({
        to: notifyEmail,
        subject: subject,
        body: body,
        replyTo: app.email || undefined,
      });
      emailSent = true;
    }

    return ContentService.createTextOutput(
      JSON.stringify({
        success: true,
        emailSent: emailSent,
        photoUrl: photoUrl,
        aadharCopyUrl: aadharCopyUrl,
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, error: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
