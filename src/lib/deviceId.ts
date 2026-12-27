import { Platform } from 'react-native';
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * A stable, unreadable id for this device, used for one thing: a fair daily limit on AI plans.
 *
 * Without it a guest gets a fresh allowance by reinstalling the app, and the only other thing the
 * server could count by is the network, which a whole family shares.
 *
 * The device's own identifier never leaves the phone. What is sent is a hash of it, made under a
 * name only this app uses, and the server hashes that once more under its own secret before
 * counting. Neither value can be matched with another app's.
 *
 * - Android: ANDROID_ID, which is already unique to this app's signing key and is still there
 *   after a reinstall.
 * - iOS: a random id kept in the Keychain, which also outlives the app. The vendor id would not:
 *   iOS replaces it once the vendor's last app is removed.
 */

const HASH_PREFIX = 'minito:device:v1:';
const KEYCHAIN_KEY = 'minito.device-id';

async function keychainId(): Promise<string> {
  const stored = await SecureStore.getItemAsync(KEYCHAIN_KEY);
  if (stored) return stored;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(KEYCHAIN_KEY, created);
  return created;
}

async function resolveDeviceId(): Promise<string | null> {
  const id =
    Platform.OS === 'android'
      ? Application.getAndroidId()
      : Platform.OS === 'ios'
        ? await keychainId()
        : null;
  if (!id) return null;
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, HASH_PREFIX + id);
}

let pending: Promise<string | null> | null = null;

/**
 * The hashed device id, or null when the device will not give one. Never throws: a request
 * without it is still served, on a tighter shared limit.
 */
export function getDeviceId(): Promise<string | null> {
  pending ??= resolveDeviceId().catch((error) => {
    console.warn('Failed to read the device id:', error);
    // Not remembered, so a Keychain that was locked at launch is asked again.
    pending = null;
    return null;
  });
  return pending;
}
