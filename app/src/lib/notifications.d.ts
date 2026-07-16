export function scheduleLocalReminder(
  title: string,
  body: string,
  minutes: number,
  quietStart: string,
  quietEnd: string,
): Promise<boolean>;
