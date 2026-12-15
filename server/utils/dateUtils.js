export function getTodayDateString(timeZone = 'UTC', referenceDate = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(referenceDate);
  } catch {
    return referenceDate.toISOString().slice(0, 10);
  }
}

export function parseDateUTC(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateUTC(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateStr, deltaDays) {
  const dt = parseDateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatDateUTC(dt);
}

export function enumerateDateRange(fromStr, toStr) {
  const dates = [];
  let cursor = parseDateUTC(fromStr);
  const end = parseDateUTC(toStr);
  let guard = 0;
  while (cursor <= end && guard < 370) {
    dates.push(formatDateUTC(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }
  return dates;
}

export function getDayOfWeek(dateStr) {
  return parseDateUTC(dateStr).getUTCDay(); // 0 = Sunday .. 6 = Saturday
}

export function taskAppliesToDate(task, targetDate) {
  if (!task.is_recurring) {
    return task.date === targetDate;
  }
  if (targetDate < task.date) return false;
  if (task.recurrence_rule?.end_date && targetDate > task.recurrence_rule.end_date) {
    return false;
  }

  const freq = task.recurrence_rule?.frequency || 'daily';
  if (freq === 'daily') return true;

  const targetDow = getDayOfWeek(targetDate);
  if (freq === 'weekly') {
    const allowed = task.recurrence_rule?.days_of_week;
    if (Array.isArray(allowed) && allowed.length > 0) {
      return allowed.includes(targetDow);
    }
    return targetDow === getDayOfWeek(task.date);
  }

  if (freq === 'custom') {
    const allowed = task.recurrence_rule?.days_of_week || [];
    return allowed.includes(targetDow);
  }

  return false;
}

export function calculateStreaks(doneDateStrings, referenceDate) {
  const doneSet = new Set(doneDateStrings);
  if (doneSet.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Current streak: count backwards from referenceDate (or yesterday if today isn't logged yet)
  let currentStreak = 0;
  let cursor = doneSet.has(referenceDate) ? referenceDate : addDays(referenceDate, -1);
  while (doneSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak across all sorted dates
  const sorted = Array.from(doneSet).sort();
  let bestStreak = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 1;
    }
  }

  return { currentStreak, bestStreak };
}
