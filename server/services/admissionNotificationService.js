const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');

const CSV_DIR = path.join(__dirname, '..', 'data');
const CSV_FILE_PATH = path.join(CSV_DIR, 'admissions.csv');

const CSV_HEADERS = [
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
  'Photo Uploaded',
  'Aadhar Copy Uploaded',
];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function applicationToRow(app) {
  const submittedAt = app.createdAt
    ? new Date(app.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
    : new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

  return [
    app.application_id,
    submittedAt,
    app.student_name,
    app.dob,
    app.gender,
    app.applied_grade,
    app.blood_group || 'Unknown',
    app.aadhar_number || '',
    app.previous_school || '',
    app.father_name,
    app.father_occupation || '',
    app.mother_name,
    app.mother_occupation || '',
    app.contact_phone,
    app.email,
    app.address,
    app.city,
    app.pin_code,
    app.status || 'Submitted',
    app.interaction_date || '',
    app.admin_remarks || '',
    app.photo_data ? 'Yes' : 'No',
    app.aadhar_copy_data ? app.aadhar_copy_name || 'Yes' : 'No',
  ];
}

function buildAdmissionsCsv(applications) {
  const headerLine = CSV_HEADERS.map(escapeCsvCell).join(',');
  const dataLines = (applications || []).map((app) =>
    applicationToRow(app).map(escapeCsvCell).join(',')
  );
  // UTF-8 BOM ensures Microsoft Excel opens characters cleanly
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}\r\n`;
}

function syncLocalCsvSpreadsheet(applications) {
  try {
    if (!fs.existsSync(CSV_DIR)) {
      fs.mkdirSync(CSV_DIR, { recursive: true });
    }
    const csvContent = buildAdmissionsCsv(applications);
    fs.writeFileSync(CSV_FILE_PATH, csvContent, 'utf8');
    return CSV_FILE_PATH;
  } catch (err) {
    console.warn('[Admissions CSV] Local CSV write skipped:', err.message);
    return null;
  }
}

async function syncToGoogleSheet(application) {
  const sheetId = process.env.GOOGLE_ADMISSIONS_SHEET_ID;
  const serviceEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  // Option A: Direct Google Sheets API v4 via Service Account
  if (
    sheetId &&
    !sheetId.includes('your_sheet_id') &&
    serviceEmail &&
    privateKey
  ) {
    try {
      const auth = new google.auth.JWT(
        serviceEmail,
        null,
        privateKey.replace(/\\n/g, '\n'),
        ['https://www.googleapis.com/auth/spreadsheets']
      );
      const sheets = google.sheets({ version: 'v4', auth });
      const sheetName = process.env.GOOGLE_ADMISSIONS_SHEET_TAB || 'Admissions';

      const existingHeader = await sheets.spreadsheets.values.get({
        spreadsheetId: sheetId.trim(),
        range: `${sheetName}!A1:U1`,
      });

      if (!existingHeader.data.values || existingHeader.data.values.length === 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: sheetId.trim(),
          range: `${sheetName}!A1:U1`,
          valueInputOption: 'USER_ENTERED',
          requestBody: { values: [CSV_HEADERS] },
        });
      }

      const row = applicationToRow(application).map((cell) => {
        const str = String(cell ?? '');
        return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      });

      await sheets.spreadsheets.values.append({
        spreadsheetId: sheetId.trim(),
        range: `${sheetName}!A:U`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [row] },
      });

      return { synced: true, provider: 'google_sheets_api', emailTriggered: false };
    } catch (err) {
      console.warn('[Admissions Sheet] Google Sheets API sync failed:', err.message);
    }
  }

  // Option B: Google Apps Script Web App Webhook (handles Sheet append + optional MailApp email)
  const scriptUrl = process.env.GOOGLE_ADMISSIONS_SCRIPT_URL;
  if (scriptUrl && !scriptUrl.includes('your_admissions_script_id')) {
    try {
      const res = await fetch(scriptUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          secret: process.env.GOOGLE_ADMISSIONS_SCRIPT_SECRET || '',
          notifyEmail: process.env.ADMISSION_NOTIFY_EMAIL || 'sdeducation024@gmail.com',
          application: {
            application_id: application.application_id,
            submitted_at: new Date(application.createdAt || Date.now()).toLocaleString('en-IN', {
              timeZone: 'Asia/Kolkata',
            }),
            student_name: application.student_name,
            dob: application.dob,
            gender: application.gender,
            applied_grade: application.applied_grade,
            blood_group: application.blood_group || 'Unknown',
            aadhar_number: application.aadhar_number || '',
            previous_school: application.previous_school || '',
            father_name: application.father_name,
            father_occupation: application.father_occupation || '',
            mother_name: application.mother_name,
            mother_occupation: application.mother_occupation || '',
            contact_phone: application.contact_phone,
            email: application.email,
            address: application.address,
            city: application.city,
            pin_code: application.pin_code,
            status: application.status || 'Submitted',
            interaction_date: application.interaction_date || '',
            admin_remarks: application.admin_remarks || '',
            photo_data: application.photo_data || '',
            aadhar_copy_data: application.aadhar_copy_data || '',
            aadhar_copy_name: application.aadhar_copy_name || '',
          },
        }),
        redirect: 'follow',
      });
      const data = await res.json();
      if (data && data.success) {
        return {
          synced: true,
          provider: 'google_apps_script',
          emailTriggered: Boolean(data.emailSent),
        };
      }
      console.warn('[Admissions Sheet] Apps Script returned error:', data?.error || data);
    } catch (err) {
      console.warn('[Admissions Sheet] Apps Script webhook failed:', err.message);
    }
  }

  return { synced: false, provider: null, emailTriggered: false };
}

async function syncStatusUpdateToGoogleSheet(application) {
  const scriptUrl = process.env.GOOGLE_ADMISSIONS_SCRIPT_URL;
  if (!scriptUrl || scriptUrl.includes('your_admissions_script_id')) {
    return false;
  }
  try {
    const res = await fetch(scriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_status',
        secret: process.env.GOOGLE_ADMISSIONS_SCRIPT_SECRET || '',
        application: {
          application_id: application.application_id,
          status: application.status,
          interaction_date: application.interaction_date || '',
          admin_remarks: application.admin_remarks || '',
        },
      }),
      redirect: 'follow',
    });
    const data = await res.json();
    return Boolean(data && data.success);
  } catch (err) {
    console.warn('[Admissions Sheet] Status update sync failed:', err.message);
    return false;
  }
}

async function trackFromGoogleSheet({ application_id, verification }) {
  const scriptUrl = process.env.GOOGLE_ADMISSIONS_SCRIPT_URL;
  if (!scriptUrl || scriptUrl.includes('your_admissions_script_id')) {
    return null;
  }
  try {
    const res = await fetch(scriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'track',
        secret: process.env.GOOGLE_ADMISSIONS_SCRIPT_SECRET || '',
        application_id,
        verification,
      }),
      redirect: 'follow',
    });
    const data = await res.json();
    if (data && data.success && data.found && data.application) {
      return data.application;
    }
    return null;
  } catch (err) {
    console.warn('[Admissions Sheet] Sheet track lookup failed:', err.message);
    return null;
  }
}

async function sendAdmissionEmailNotification(application) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const recipient = process.env.ADMISSION_NOTIFY_EMAIL || smtpUser || 'sdeducation024@gmail.com';

  if (!smtpUser || !smtpPass || smtpPass.includes('your_app_password')) {
    console.log('\n============================================================');
    console.log(' [NALANDA ADMISSIONS EMAIL - LOCAL / CONSOLE PREVIEW]');
    console.log(` To:          ${recipient}`);
    console.log(` App ID:      ${application.application_id}`);
    console.log(` Student:     ${application.student_name} (${application.applied_grade})`);
    console.log(` Parent:      ${application.father_name} | ${application.contact_phone}`);
    console.log(' [Tip] Configure SMTP_USER & SMTP_PASS in server/.env for live emails');
    console.log('============================================================\n');
    return { sent: false, reason: 'smtp_not_configured' };
  }

  try {
    const port = Number(process.env.SMTP_PORT) || 465;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
      auth: {
        user: smtpUser.trim(),
        pass: smtpPass.trim(),
      },
    });

    const subject = `New Admission Application: ${application.student_name} (${application.applied_grade}) [${application.application_id}]`;

    const textBody = [
      'NALANDA CONCEPT SCHOOL - NEW ONLINE ADMISSION APPLICATION',
      `Application ID: ${application.application_id}`,
      `Student Name:   ${application.student_name}`,
      `Date of Birth:  ${application.dob}`,
      `Gender:         ${application.gender}`,
      `Applying Grade: ${application.applied_grade}`,
      `Father Name:    ${application.father_name}`,
      `Mother Name:    ${application.mother_name}`,
      `Mobile:         ${application.contact_phone}`,
      `Parent Email:   ${application.email}`,
      `Address:        ${application.address}, ${application.city} - ${application.pin_code}`,
      `Prev School:    ${application.previous_school || 'N/A'}`,
      `Status:         ${application.status || 'Submitted'}`,
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 10px; overflow: hidden;">
        <div style="background: #0a4d2e; color: #ffffff; padding: 18px 24px;">
          <div style="font-size: 11px; letter-spacing: 1.5px; color: #fcd34d; font-weight: bold;">SD EDUCATION &bull; NALANDA CONCEPT SCHOOL</div>
          <h2 style="margin: 4px 0 0; font-size: 20px;">New Online Admission Application</h2>
        </div>
        <div style="padding: 20px 24px; background: #ffffff; color: #1e293b;">
          <p style="margin-top: 0;">A new admission form has been submitted with reference ID <strong style="color: #0a4d2e;">${escapeHtml(application.application_id)}</strong>.</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 6px 0; color: #64748b; width: 160px;"><strong>Student Name:</strong></td><td>${escapeHtml(application.student_name)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Applying For:</strong></td><td><strong>${escapeHtml(application.applied_grade)}</strong></td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Date of Birth:</strong></td><td>${escapeHtml(application.dob)} (${escapeHtml(application.gender)})</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Father's Name:</strong></td><td>${escapeHtml(application.father_name)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Mother's Name:</strong></td><td>${escapeHtml(application.mother_name)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Mobile Number:</strong></td><td>${escapeHtml(application.contact_phone)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Parent Email:</strong></td><td>${escapeHtml(application.email)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Address:</strong></td><td>${escapeHtml(application.address)}, ${escapeHtml(application.city)} - ${escapeHtml(application.pin_code)}</td></tr>
            <tr><td style="padding: 6px 0; color: #64748b;"><strong>Previous School:</strong></td><td>${escapeHtml(application.previous_school || 'N/A')}</td></tr>
          </table>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Nalanda Concept School Admissions" <${smtpUser.trim()}>`,
      to: recipient,
      replyTo: application.email,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return { sent: true, recipient };
  } catch (err) {
    console.warn('[Admissions Email] Failed to send SMTP email:', err.message);
    return { sent: false, reason: 'smtp_error' };
  }
}

async function notifyAndRecordAdmission({ application, allApplications }) {
  let spreadsheetSaved = false;
  try {
    syncLocalCsvSpreadsheet(allApplications);
    spreadsheetSaved = true;
  } catch (err) {
    console.warn('[Admissions CSV] Failed to write local spreadsheet:', err.message);
  }

  const [sheetResult, emailResult] = await Promise.all([
    syncToGoogleSheet(application),
    sendAdmissionEmailNotification(application),
  ]);

  return {
    spreadsheetSaved,
    googleSheetSynced: sheetResult.synced,
    emailSent: emailResult.sent || sheetResult.emailTriggered,
  };
}

module.exports = {
  CSV_FILE_PATH,
  escapeCsvCell,
  buildAdmissionsCsv,
  syncLocalCsvSpreadsheet,
  syncStatusUpdateToGoogleSheet,
  trackFromGoogleSheet,
  notifyAndRecordAdmission,
};
