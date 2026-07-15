import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function scheduleLocalReminder(title: string, body: string, minutes: number) {
  const permission = await Notifications.getPermissionsAsync();
  const status =
    permission.status === 'granted'
      ? permission.status
      : (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;

  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { source: 'stepwell-reminder' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(60, minutes * 60),
      repeats: false,
    },
  });
  return true;
}
