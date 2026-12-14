const crypto = require('crypto');

const KNOWN_WEAK_SECRETS = new Set([
  'nalanda_concept_school_jwt_secret_key_2026',
  'secret',
  'changeme',
  'your_jwt_secret',
]);

let ephemeralDevSecret = null;

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

function getJwtSecret() {
  const envSecret = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : '';

  if (isProduction()) {
    if (!envSecret || envSecret.length < 32 || KNOWN_WEAK_SECRETS.has(envSecret)) {
      throw new Error(
        'FATAL: JWT_SECRET must be set to a strong, unique secret (>= 32 characters) in production.'
      );
    }
    return envSecret;
  }

  if (envSecret) {
    if (KNOWN_WEAK_SECRETS.has(envSecret)) {
      console.warn('⚠️  Security Warning: JWT_SECRET is using a known default value. Replace it in server/.env.');
    }
    return envSecret;
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(48).toString('hex');
    console.warn('⚠️  JWT_SECRET not set in server/.env; generated an ephemeral development secret.');
  }
  return ephemeralDevSecret;
}

function normalizeOrigin(origin) {
  return String(origin || '')
    .trim()
    .replace(/\/+$/, '')
    .toLowerCase();
}

function getAllowedOrigins() {
  const raw = process.env.CORS_ORIGINS;
  if (raw && raw.trim()) {
    return raw
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean);
  }
  const port = process.env.PORT || 5000;
  return [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
  ];
}

module.exports = {
  isProduction,
  getJwtSecret,
  getAllowedOrigins,
};
