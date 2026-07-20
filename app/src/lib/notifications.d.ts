export function scheduleLocalReminder(
  title: string,
  body: string,
  minutes: number,
  schedule: import('./reminder-time').ReminderSchedule,
): Promise<boolean>;
