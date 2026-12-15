export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysLocal(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return getLocalDateString(dt);
}

export function formatWeight(kg, unit = 'kg') {
  if (!Number.isFinite(Number(kg))) return '—';
  if (unit === 'lb') {
    return `${(Number(kg) * 2.20462262).toFixed(1)} lb`;
  }
  return `${Number(kg).toFixed(1)} kg`;
}

export function formatHeight(cm, unit = 'cm') {
  if (!Number.isFinite(Number(cm))) return '—';
  if (unit === 'ft') {
    const totalInches = Number(cm) / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return inches === 12 ? `${feet + 1}' 0"` : `${feet}' ${inches}"`;
  }
  return `${Math.round(Number(cm))} cm`;
}
