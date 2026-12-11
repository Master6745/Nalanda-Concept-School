const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { PassThrough } = require('node:stream');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret_key_for_nalanda_concept_school_12345';

const { createApp } = require('../server');
process.env.GOOGLE_ADMISSIONS_SCRIPT_URL = '';
process.env.GOOGLE_ADMISSIONS_SHEET_ID = '';
const { sanitizeValue } = require('../middleware/security');
const { isSafeImageInput, escapeRegex } = require('../utils/validation');
const { escapeCsvCell } = require('../services/admissionNotificationService');
const { maskEmail, sendPasswordResetOtpEmail } = require('../services/emailOtpService');

const app = createApp();

/**
 * In-process HTTP request runner for Express (avoids TCP port binding in restricted sandboxes)
 */
function dispatch(method, url, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(socket);
    req.method = method.toUpperCase();
    req.url = url;
    req.headers = {};
    for (const [k, v] of Object.entries(headers)) {
      req.headers[k.toLowerCase()] = v;
    }

    let payloadBuf = null;
    if (body !== undefined) {
      const serialized = typeof body === 'string' ? body : JSON.stringify(body);
      payloadBuf = Buffer.from(serialized, 'utf8');
      if (!req.headers['content-type']) {
        req.headers['content-type'] = 'application/json';
      }
      req.headers['content-length'] = String(payloadBuf.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(socket);
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = JSON.parse(rawBody);
      } catch {
        json = null;
      }
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        text: rawBody,
        json,
      });
    };

    res.on('error', reject);
    app(req, res);

    if (payloadBuf) {
      req.push(payloadBuf);
    }
    req.push(null);
  });
}

test('sanitizeValue strips MongoDB operators and prototype keys recursively', () => {
  const dirty = {
    username: { $ne: '' },
    nested: { 'a.b': 1, ok: 'yes', __proto__: { polluted: true } },
    arr: [{ $gt: 0, safe: 42 }],
  };
  const clean = sanitizeValue(dirty);
  assert.deepEqual(clean, {
    username: {},
    nested: { ok: 'yes' },
    arr: [{ safe: 42 }],
  });
});

test('validation helpers reject SVG data URIs and escape regex characters', () => {
  assert.equal(isSafeImageInput('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageInput('javascript:alert(1)'), false);
  assert.equal(isSafeImageInput('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageInput('https://images.unsplash.com/photo.jpg'), true);
  assert.equal(escapeRegex('Grade 5 (A).*'), 'Grade 5 \\(A\\)\\.\\*');
});

test('health endpoint sets Helmet security headers and hides X-Powered-By', async () => {
  const res = await dispatch('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.json.status, 'online');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});

test('CORS rejects disallowed origins', async () => {
  const res = await dispatch('GET', '/api/health', {
    headers: { Origin: 'https://evil.example.com' },
  });
  assert.equal(res.status, 403);
});

test('CORS allows configured Vite origin', async () => {
  const res = await dispatch('GET', '/api/health', {
    headers: { Origin: 'http://localhost:5173' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
});

test('login rejects NoSQL operator objects cleanly with 400', async () => {
  const res = await dispatch('POST', '/api/auth/login', {
    body: { username: { $ne: '' }, password: 'student123' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.json.success, false);
});

test('student login succeeds in dev local mode and accesses student dashboard, but is blocked from admin routes', async () => {
  const loginRes = await dispatch('POST', '/api/auth/login', {
    body: { username: 'NCS-2026-4891', password: 'student123', role: 'student' },
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.json.success, true);
  assert.ok(loginRes.json.token);

  const dashRes = await dispatch('GET', '/api/student/dashboard', {
    headers: { Authorization: `Bearer ${loginRes.json.token}` },
  });
  assert.equal(dashRes.status, 200);

  const adminRes = await dispatch('GET', '/api/admin/stats', {
    headers: { Authorization: `Bearer ${loginRes.json.token}` },
  });
  assert.equal(adminRes.status, 403);
});

test('student photo endpoint rejects unsafe SVG data URIs', async () => {
  const token = jwt.sign(
    { id: 'usr_001', username: 'aarav.sharma', role: 'student' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );
  const res = await dispatch('POST', '/api/student/photo', {
    headers: { Authorization: `Bearer ${token}` },
    body: { photo: 'data:image/svg+xml;base64,PHN2Zz4=' },
  });
  assert.equal(res.status, 400);
});

test('teacher token is blocked from strict admin routes and allowed on teacher routes', async () => {
  const teacherToken = jwt.sign(
    { id: 'tch_001', username: 'teacher@nalandaschool.edu', role: 'teacher' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );

  const teachersListRes = await dispatch('GET', '/api/admin/teachers', {
    headers: { Authorization: `Bearer ${teacherToken}` },
  });
  assert.equal(teachersListRes.status, 403);

  const paymentRes = await dispatch('POST', '/api/admin/payments', {
    headers: { Authorization: `Bearer ${teacherToken}` },
    body: { student_id: 'NCS-2026-4891', amount: 1000 },
  });
  assert.equal(paymentRes.status, 403);

  const publishRes = await dispatch('POST', '/api/admin/results/publish-subject', {
    headers: { Authorization: `Bearer ${teacherToken}` },
    body: {
      examination: 'Term 1 Conceptual Assessment 2026',
      subjectName: 'Mathematics',
      maxMarks: 100,
      marksData: [{ admission_number: 'NCS-2026-4891', obtained_marks: 95 }],
    },
  });
  assert.equal(publishRes.status, 200);
});

test('admin routes reject negative payments and malformed ObjectIds', async () => {
  const adminToken = jwt.sign(
    { id: 'usr_admin', username: 'admin@nalandaschool.edu', role: 'admin' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );

  const negPay = await dispatch('POST', '/api/admin/payments', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { student_id: 'NCS-2026-4891', amount: -500 },
  });
  assert.equal(negPay.status, 400);

  const badNoticeToggle = await dispatch('PATCH', '/api/notices/not-an-object-id/toggle', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(badNoticeToggle.status, 400);

  const badLeaveUpdate = await dispatch('PATCH', '/api/admin/leaves/not-an-object-id', {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { status: 'Approved' },
  });
  assert.equal(badLeaveUpdate.status, 400);
});

test('/api/auth/me rejects missing or forged tokens and verifies valid admin tokens', async () => {
  const noAuth = await dispatch('GET', '/api/auth/me');
  assert.equal(noAuth.status, 401);

  const forged = await dispatch('GET', '/api/auth/me', {
    headers: { Authorization: 'Bearer fake.jwt.token' },
  });
  assert.equal(forged.status, 401);

  const validAdminToken = jwt.sign(
    { id: 'usr_admin', username: 'admin@nalandaschool.edu', role: 'admin' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );
  const validRes = await dispatch('GET', '/api/auth/me', {
    headers: { Authorization: `Bearer ${validAdminToken}` },
  });
  assert.equal(validRes.status, 200);
  assert.equal(validRes.json.user.role, 'admin');
});

test('admissions submit, track, and admin review flow works end-to-end with validation and RBAC', async () => {
  const samplePhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/';
  const sampleAadharCopy = 'data:application/pdf;base64,JVBERi0xLjQKJcOkw7zDtsOf';

  // Reject missing Aadhar, photo, or Aadhar copy
  const missingDocsSubmit = await dispatch('POST', '/api/admissions', {
    body: {
      student_name: 'Riya Kumari',
      dob: '2016-05-10',
      gender: 'Female',
      applied_grade: 'Grade 4',
      father_name: 'Sri Manoj Kumar',
      mother_name: 'Smt. Anita Devi',
      contact_phone: '9876543210',
      email: 'manoj@example.com',
      address: 'Rajgir',
      city: 'Nalanda',
      pin_code: '803116',
      declaration_accepted: true,
    },
  });
  assert.equal(missingDocsSubmit.status, 400);

  // Reject unsafe SVG Aadhar copy
  const unsafeAadharCopy = await dispatch('POST', '/api/admissions', {
    body: {
      student_name: 'Riya Kumari',
      dob: '2016-05-10',
      gender: 'Female',
      applied_grade: 'Grade 4',
      aadhar_number: '123456789012',
      father_name: 'Sri Manoj Kumar',
      mother_name: 'Smt. Anita Devi',
      contact_phone: '9876543210',
      email: 'manoj@example.com',
      address: 'Rajgir',
      city: 'Nalanda',
      pin_code: '803116',
      photo_data: samplePhoto,
      aadhar_copy_data: 'data:image/svg+xml;base64,PHN2Zz4=',
      declaration_accepted: true,
    },
  });
  assert.equal(unsafeAadharCopy.status, 400);

  // Valid submission
  const submitRes = await dispatch('POST', '/api/admissions', {
    body: {
      student_name: 'Riya Kumari',
      dob: '2016-05-10',
      gender: 'Female',
      applied_grade: 'Grade 4',
      aadhar_number: '123456789012',
      father_name: 'Sri Manoj Kumar',
      mother_name: 'Smt. Anita Devi',
      contact_phone: '9876543210',
      email: 'manoj@example.com',
      address: 'Station Road, Rajgir',
      city: 'Nalanda',
      pin_code: '803116',
      photo_data: samplePhoto,
      aadhar_copy_data: sampleAadharCopy,
      aadhar_copy_name: 'riya-aadhar.pdf',
      declaration_accepted: true,
    },
  });
  assert.equal(submitRes.status, 201);
  assert.equal(submitRes.json.success, true);
  assert.equal(submitRes.json.notifications.spreadsheetSaved, true);
  const appId = submitRes.json.application.application_id;
  assert.match(appId, /^NCS-2026-\d{4,5}$/);

  // Track fails with wrong verification
  const wrongTrack = await dispatch('POST', '/api/admissions/track', {
    body: { application_id: appId, verification: '1111111111' },
  });
  assert.equal(wrongTrack.status, 404);

  // Track succeeds with registered phone
  const okTrack = await dispatch('POST', '/api/admissions/track', {
    body: { application_id: appId, verification: '9876543210' },
  });
  assert.equal(okTrack.status, 200);
  assert.equal(okTrack.json.application.status, 'Submitted');

  // Student token cannot view all admissions
  const studentToken = jwt.sign(
    { id: 'usr_001', username: 'aarav.sharma', role: 'student' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );
  const studentListRes = await dispatch('GET', '/api/admissions', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentListRes.status, 403);

  // Admin can list and update status
  const adminToken = jwt.sign(
    { id: 'usr_admin', username: 'admin@nalandaschool.edu', role: 'admin' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256' }
  );
  const adminListRes = await dispatch('GET', '/api/admissions', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminListRes.status, 200);
  const createdRecord = adminListRes.json.applications.find((a) => a.application_id === appId);
  assert.ok(createdRecord);

  const patchRes = await dispatch('PATCH', `/api/admissions/${createdRecord._id}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      status: 'Interaction Scheduled',
      interaction_date: 'Sunday 11:00 AM at Main Campus',
    },
  });
  assert.equal(patchRes.status, 200);

  // Track reflects updated status
  const updatedTrack = await dispatch('POST', '/api/admissions/track', {
    body: { application_id: appId, verification: '2016-05-10' },
  });
  assert.equal(updatedTrack.status, 200);
  assert.equal(updatedTrack.json.application.status, 'Interaction Scheduled');
  assert.equal(
    updatedTrack.json.application.interaction_date,
    'Sunday 11:00 AM at Main Campus'
  );

  // CSV formula injection protection & Admin CSV export
  assert.equal(escapeCsvCell('=CMD()'), '"\'=CMD()"');
  const studentExport = await dispatch('GET', '/api/admissions/export', {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentExport.status, 403);

  const adminExport = await dispatch('GET', '/api/admissions/export', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminExport.status, 200);
  assert.match(adminExport.headers['content-type'], /text\/csv/);
  assert.ok(adminExport.text.includes(appId));
  assert.ok(adminExport.text.includes('Interaction Scheduled'));

  // Student cannot delete admission record
  const studentDelete = await dispatch('DELETE', `/api/admissions/${createdRecord._id}`, {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(studentDelete.status, 403);

  // Finalizing as Enrolled with deleteFromDb removes record from DB storage
  const finalizeRes = await dispatch('PATCH', `/api/admissions/${createdRecord._id}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      status: 'Enrolled',
      deleteFromDb: true,
    },
  });
  assert.equal(finalizeRes.status, 200);
  assert.equal(finalizeRes.json.deletedFromDb, true);

  const afterPurgeList = await dispatch('GET', '/api/admissions', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(
    afterPurgeList.json.applications.some((a) => a.application_id === appId),
    false
  );
});

test('email OTP service masks emails and handles forgot-password OTP endpoint via email', async () => {
  assert.equal(maskEmail('ranjan.kumar@gmail.com'), 'ra***r@gmail.com');
  assert.equal(maskEmail('ab@school.edu'), 'a***@school.edu');
  assert.equal(maskEmail('invalid'), 'registered email');

  const emailResult = await sendPasswordResetOtpEmail('parent@example.com', '654321', 'Aarav Sharma');
  assert.equal(emailResult.delivered, false);
  assert.equal(emailResult.devMode, true);
  assert.equal(emailResult.devOtp, '654321');
  assert.equal(emailResult.maskedEmail, 'pa***t@example.com');

  const otpRes = await dispatch('POST', '/api/auth/send-otp', {
    body: { identifier: 'NCS-2026-4891' },
  });
  assert.equal(otpRes.status, 200);
  assert.equal(otpRes.json.success, true);
  assert.equal(otpRes.json.channel, 'email');
  assert.equal(otpRes.json.maskedEmail, 'pa***@nalandaschool.org');
  assert.equal(otpRes.json.devOtp, undefined);
});
