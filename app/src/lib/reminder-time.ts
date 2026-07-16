function parseClock(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function atLocalMinutes(date: Date, minutes: number, dayOffset = 0) {
  const result = new Date(date);
  result.setDate(result.getDate() + dayOffset);
  result.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return result;
}

export function nextReminderDate(
  now: Date,
  delayMinutes: number,
  quietStart: string,
  quietEnd: string,
) {
  const target = new Date(now.getTime() + Math.max(1, delayMinutes) * 60_000);
  const start = parseClock(quietStart);
  const end = parseClock(quietEnd);
  if (start === null || end === null || start === end) return target;

  const targetMinutes = target.getHours() * 60 + target.getMinutes();
  if (start < end && targetMinutes >= start && targetMinutes < end) {
    return atLocalMinutes(target, end);
  }
  if (start > end && targetMinutes >= start) {
    return atLocalMinutes(target, end, 1);
  }
  if (start > end && targetMinutes < end) {
    return atLocalMinutes(target, end);
  }
  return target;
}

export function reminderDelaySeconds(now: Date, target: Date) {
  return Math.max(60, Math.ceil((target.getTime() - now.getTime()) / 1000));
}
