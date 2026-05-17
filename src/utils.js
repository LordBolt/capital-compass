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