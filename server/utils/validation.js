const mongoose = require('mongoose');

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isNonEmptyString(val, maxLength = 500) {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLength;
}

function asTrimmedString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function isValidEmail(val) {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  return trimmed.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

function isPositiveFiniteNumber(val, max = 10000000) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 && num <= max;
}

function isSafeImageInput(photo) {
  if (typeof photo !== 'string') return false;
  const trimmed = photo.trim();
  if (!trimmed) return false;

  // Reject SVG data URIs (can execute scripts) and only allow raster base64 data URIs or HTTPS URLs
  const rasterDataUriPattern = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
  if (rasterDataUriPattern.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeDocumentOrImageInput(dataUrl) {
  if (typeof dataUrl !== 'string') return false;
  const trimmed = dataUrl.trim();
  if (!trimmed) return false;
  const allowedDataUri =
    /^data:(image\/(jpeg|jpg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/=]+$/i;
  return allowedDataUri.test(trimmed);
}

module.exports = {
  escapeRegex,
  isNonEmptyString,
  asTrimmedString,
  isValidEmail,
  isValidObjectId,
  isPositiveFiniteNumber,
  isSafeImageInput,
  isSafeDocumentOrImageInput,
};
