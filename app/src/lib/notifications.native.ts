import * as Notifications from 'expo-notifications';
import { nextReminderDate, reminderDelaySeconds } from './reminder-time';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function scheduleLocalReminder(
  title: string,
  body: string,
  minutes: number,
  quietStart: string,
  quietEnd: string,
) {
  const permission = await Notifications.getPermissionsAsync();
  const status =
    permission.status === 'granted'
      ? permission.status
      : (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;

  const now = new Date();
  const target = nextReminderDate(now, minutes, quietStart, quietEnd);
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { source: 'stepwell-reminder' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: reminderDelaySeconds(now, target),
      repeats: false,
    },
  });
  return true;
}
