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

export type ReminderSchedule = {
  quietStart: string;
  quietEnd: string;
  classDays: number[];
  classStart: string;
  classEnd: string;
};

function moveOutsideTimeRange(target: Date, start: number, end: number) {
  if (start === end) return target;
  const targetMinutes = target.getHours() * 60 + target.getMinutes();
  if (start < end && targetMinutes >= start && targetMinutes < end) return atLocalMinutes(target, end);
  if (start > end && targetMinutes >= start) return atLocalMinutes(target, end, 1);
  if (start > end && targetMinutes < end) return atLocalMinutes(target, end);
  return target;
}

export function nextReminderDate(
  now: Date,
  delayMinutes: number,
  schedule: ReminderSchedule,
) {
  let target = new Date(now.getTime() + Math.max(1, delayMinutes) * 60_000);
  const quietStart = parseClock(schedule.quietStart);
  const quietEnd = parseClock(schedule.quietEnd);
  const classStart = parseClock(schedule.classStart);
  const classEnd = parseClock(schedule.classEnd);

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const before = target.getTime();
    if (quietStart !== null && quietEnd !== null) {
      target = moveOutsideTimeRange(target, quietStart, quietEnd);
    }
    if (classStart !== null && classEnd !== null && schedule.classDays.includes(target.getDay())) {
      target = moveOutsideTimeRange(target, classStart, classEnd);
    }
    if (target.getTime() === before) break;
  }
  return target;
}

export function reminderDelaySeconds(now: Date, target: Date) {
  return Math.max(60, Math.ceil((target.getTime() - now.getTime()) / 1000));
}
