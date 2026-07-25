import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_TOKEN_KEY = 'stepwell.session-token.v1';

export async function readSessionToken() {
  // Web authentication is an HttpOnly cookie managed by the server; no token is readable or stored in JavaScript.
  if (Platform.OS === 'web') return null;
  return SecureStore.getItemAsync(SESSION_TOKEN_KEY);
}

export async function saveSessionToken(token: string) {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearSessionToken() {
  if (Platform.OS === 'web') return;
  await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
}
