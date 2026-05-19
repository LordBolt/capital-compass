export const cleanNum = (val) => {
  const n = parseFloat(String(val ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const fmt = (num) => cleanNum(num).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const liveFormat = (value) => {
  if (!value) return '';
  let raw = value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
  let parts = raw.split('.');
  let intPart = parts[0];
  if (intPart.length > 3) {
    let lastThree = intPart.substring(intPart.length - 3);
    let otherNumbers = intPart.substring(0, intPart.length - 3);
    intPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + ',' + lastThree;
  }
  return parts.length > 1 ? intPart + '.' + parts[1] : intPart;
};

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
  return sign + liveFormat(body);
};