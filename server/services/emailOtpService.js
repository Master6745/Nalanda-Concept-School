const nodemailer = require('nodemailer');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return 'registered email';
  }
  const [localPart, domainPart] = email.trim().split('@');
  if (!localPart || !domainPart) return 'registered email';

  let maskedLocal;
  if (localPart.length <= 2) {
    maskedLocal = `${localPart[0]}***`;
  } else {
    maskedLocal = `${localPart.slice(0, 2)}***${localPart.slice(-1)}`;
  }
  return `${maskedLocal}@${domainPart}`;
}

async function sendViaSmtp(email, otp, displayName) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass || smtpPass.includes('your_app_password')) {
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

    const recipientName = displayName || 'Student / Staff';
    const subject = 'Nalanda Concept School — Password Reset OTP';
    const textBody = [
      `Dear ${recipientName},`,
      '',
      `Your 6-digit OTP to reset your Nalanda Concept School portal password is: ${otp}`,
      '',
      'This code is valid for 10 minutes. Do not share this OTP with anyone.',
      'If you did not request a password reset, please ignore this email.',
      '',
      'Nalanda Concept School • SD Education',
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 10px; overflow: hidden;">
        <div style="background: #0a4d2e; color: #ffffff; padding: 18px 24px;">
          <div style="font-size: 11px; letter-spacing: 1.5px; color: #fcd34d; font-weight: bold;">SD EDUCATION &bull; NALANDA CONCEPT SCHOOL</div>
          <h2 style="margin: 4px 0 0; font-size: 19px;">Password Reset Verification OTP</h2>
        </div>
        <div style="padding: 22px 24px; background: #ffffff; color: #1e293b;">
          <p style="margin-top: 0;">Dear <strong>${escapeHtml(recipientName)}</strong>,</p>
          <p>Use the following 6-digit One-Time Password (OTP) to reset your portal password:</p>
          <div style="margin: 18px 0; padding: 14px 20px; background: #ecfdf5; border: 1.5px dashed #0a4d2e; border-radius: 8px; text-align: center;">
            <span style="font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #0a4d2e;">${escapeHtml(otp)}</span>
          </div>
          <p style="font-size: 13px; color: #475569; margin-bottom: 0;">
            This OTP is valid for <strong>10 minutes</strong>. Do not share it with anyone. If you did not request this reset, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Nalanda Concept School" <${smtpUser.trim()}>`,
      to: email.trim(),
      subject,
      text: textBody,
      html: htmlBody,
    });

    return { sent: true, provider: 'smtp' };
  } catch (err) {
    console.warn('[Email OTP] SMTP delivery failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendViaAppsScript(email, otp, displayName) {
  const scriptUrl = process.env.GOOGLE_OTP_SCRIPT_URL || process.env.GOOGLE_ADMISSIONS_SCRIPT_URL;
  if (!scriptUrl || scriptUrl.includes('your_admissions_script_id')) {
    return { sent: false, reason: 'apps_script_not_configured' };
  }

  try {
    const res = await fetch(scriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_otp',
        secret: process.env.GOOGLE_ADMISSIONS_SCRIPT_SECRET || '',
        email: email.trim(),
        otp,
        displayName: displayName || 'User',
      }),
      redirect: 'follow',
    });

    const data = await res.json();
    if (data && data.success && data.emailSent !== false) {
      return { sent: true, provider: 'google_apps_script' };
    }

    console.warn('[Email OTP] Apps Script returned error:', data?.error || data);
    return { sent: false, reason: data?.error || 'apps_script_rejected' };
  } catch (err) {
    console.warn('[Email OTP] Apps Script webhook failed:', err.message);
    return { sent: false, reason: err.message };
  }
}

async function sendPasswordResetOtpEmail(email, otp, displayName) {
  const maskedEmail = maskEmail(email);

  const smtpResult = await sendViaSmtp(email, otp, displayName);
  if (smtpResult.sent) {
    console.log(`[Email OTP] Live OTP email delivered via SMTP to ${maskedEmail}`);
    return {
      delivered: true,
      devMode: false,
      provider: smtpResult.provider,
      maskedEmail,
      message: `OTP sent successfully to ${maskedEmail}`,
    };
  }

  const scriptResult = await sendViaAppsScript(email, otp, displayName);
  if (scriptResult.sent) {
    console.log(`[Email OTP] Live OTP email delivered via Google Apps Script to ${maskedEmail}`);
    return {
      delivered: true,
      devMode: false,
      provider: scriptResult.provider,
      maskedEmail,
      message: `OTP sent successfully to ${maskedEmail}`,
    };
  }

  console.log('\n============================================================');
  console.log(' [NALANDA EMAIL OTP SERVICE - LOCAL / DEV MODE]');
  console.log(` Target Email:     ${email} (${maskedEmail})`);
  console.log(` Verification OTP: ${otp}`);
  console.log(' Valid for: 10 minutes');
  console.log(' [Tip] Configure SMTP_USER/SMTP_PASS or Apps Script send_otp handler');
  console.log('============================================================\n');

  return {
    delivered: false,
    devMode: true,
    devOtp: otp,
    provider: 'console',
    maskedEmail,
    message: `OTP generated for ${maskedEmail}`,
  };
}

module.exports = {
  maskEmail,
  sendPasswordResetOtpEmail,
};
