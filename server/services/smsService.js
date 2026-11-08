/**
 * SMS Notification Service
 * Supports Fast2SMS (India) and automatic Console/Dev fallback when API key is not configured.
 */

function maskPhoneNumber(phone) {
  if (!phone) return 'registered mobile';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return phone;
  const last4 = digits.slice(-4);
  const prefix = digits.length > 10 ? `+${digits.slice(0, digits.length - 10)} ` : '+91 ';
  return `${prefix}******${last4}`;
}

function extract10Digits(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

async function sendPasswordResetOtp(phone, otp) {
  const apiKey = process.env.FAST2SMS_API_KEY || process.env.SMS_API_KEY;
  const maskedPhone = maskPhoneNumber(phone);
  const cleanPhone = extract10Digits(phone);

  // 1. Live SMS Delivery if Fast2SMS / SMS_API_KEY is configured
  if (apiKey && apiKey.trim() && apiKey !== 'your_fast2sms_api_key_here') {
    try {
      console.log(`[SMS Service] Dispatching live OTP to ${maskedPhone} via Fast2SMS...`);
      
      // Attempt 1: Standard OTP route
      let response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': apiKey.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: cleanPhone,
        }),
      });

      let result = await response.json();

      // If OTP route fails or requires Quick SMS (route=q), try Quick SMS route
      if (!result || (result.return !== true && result.status_code !== 200)) {
        console.log(`[SMS Service] OTP route notice (${result?.message?.[0] || result?.message || 'trying quick route'}). Attempting Quick SMS route (route=q)...`);
        response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: {
            'authorization': apiKey.trim(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            route: 'q',
            message: `Your Nalanda Concept School OTP is ${otp}. Valid for 10 minutes. Do not share it.`,
            flash: 0,
            numbers: cleanPhone,
          }),
        });
        result = await response.json();
      }

      if (result && (result.return === true || result.status_code === 200)) {
        console.log(`[SMS Service] Live SMS successfully delivered to ${maskedPhone}`);
        return {
          success: true,
          devMode: false,
          maskedPhone,
          message: `OTP sent successfully to ${maskedPhone}`,
        };
      } else {
        console.warn(`[SMS Service] Fast2SMS response:`, result?.message || result);
        return {
          success: true,
          devMode: true,
          devOtp: otp,
          maskedPhone,
          message: `SMS provider notice: ${result?.message?.[0] || result?.message || 'Check balance'}. (Test OTP: ${otp})`,
        };
      }
    } catch (err) {
      console.error(`[SMS Service] Fast2SMS network error:`, err.message);
      return {
        success: true,
        devMode: true,
        devOtp: otp,
        maskedPhone,
        message: `OTP generated for ${maskedPhone}. Dev OTP: ${otp}`,
      };
    }
  }

  // 2. Development / Testing Mode (Zero SMS Cost)
  console.log('\n============================================================');
  console.log(' [NALANDA SMS SERVICE - LOCAL / DEV MODE]');
  console.log(` Target Mobile: ${phone} (${maskedPhone})`);
  console.log(` Verification OTP: ${otp}`);
  console.log(' Valid for: 10 minutes');
  console.log(' [Tip] To send real SMS, add FAST2SMS_API_KEY in server/.env');
  console.log('============================================================\n');

  return {
    success: true,
    devMode: true,
    devOtp: otp,
    maskedPhone,
    message: `OTP sent to ${maskedPhone}`,
  };
}

module.exports = {
  maskPhoneNumber,
  extract10Digits,
  sendPasswordResetOtp,
};
