export const cleanNum = (val) => {
  const n = parseFloat(String(val ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const fmt = (num) => cleanNum(num).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Strip to digits + one decimal while typing. No commas, no leading-zero spam. */
export function sanitizeAmountInput(value) {
  if (value == null || value === '') return '';

  let raw = String(value).replace(/,/g, '').replace(/[^0-9.]/g, '');
  const firstDot = raw.indexOf('.');
  if (firstDot !== -1) {
    raw = raw.slice(0, firstDot + 1) + raw.slice(firstDot + 1).replace(/\./g, '');
  }

  const parts = raw.split('.');
  let intPart = parts[0] ?? '';
  if (intPart.length > 1) {
    intPart = intPart.replace(/^0+/, '');
  }
  if (!intPart && parts.length > 1) intPart = '0';

  const decPart = parts[1] != null ? parts[1].slice(0, 2) : null;
  if (decPart != null) return `${intPart}.${decPart}`;
  return intPart;
}

/** Indian grouping for display — use on blur, load, and read-only labels. */
export const liveFormat = (value) => {
  const sanitized = sanitizeAmountInput(String(value ?? '').replace(/,/g, ''));
  if (!sanitized) return '';

  const parts = sanitized.split('.');
  let intPart = parts[0];
  if (intPart.length > 3) {
    const lastThree = intPart.substring(intPart.length - 3);
    const otherNumbers = intPart.substring(0, intPart.length - 3);
    intPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree;
  }
  return parts.length > 1 ? `${intPart}.${parts[1]}` : intPart;
};

/** Format a finished amount string (blur / seed / save). */
export function formatAmountInput(value) {
  return liveFormat(value);
}

/** Parse optional leading +/- for edit-mode amount adjustment. */
export const parseAdjustBy = (val) => {
  const s = String(val ?? '').trim().replace(/,/g, '');
  if (!s || s === '+' || s === '-') return 0;
  const n = parseFloat(s.replace(/^\+/, ''));
  return Number.isFinite(n) ? n : 0;
};

/** Edit-mode adjust field: optional leading minus only (Android numeric keyboards omit +). */
export const formatAdjustByInput = (value) => {
  if (!value) return '';
  const trimmed = value.trimStart();
  const sign = trimmed.startsWith('-') ? '-' : '';
  const body = trimmed.replace(/^[-+]/, '');
  return sign + sanitizeAmountInput(body);
};

/** Format adjust field on blur (commas optional for small adjust amounts). */
export function formatAdjustByOnBlur(value) {
  if (!value) return '';
  const trimmed = value.trimStart();
  const sign = trimmed.startsWith('-') ? '-' : '';
  const body = trimmed.replace(/^[-+]/, '');
  return sign + liveFormat(body);
}
