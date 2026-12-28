// Push notifications through Firebase Cloud Messaging.
// Each device that turns notifications on saves its FCM token in push_tokens/{token}
// (uid = owner). The Apps Script email sender reads those tokens and sends the pushes.
// iPhone/iPad: only works when the app has been added to the Home Screen (iOS 16.4+).
import { getMessaging, getToken, deleteToken, isSupported } from 'firebase/messaging';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;
const LS = 'kfd-ftep-push';
const SW_URL = `${import.meta.env.BASE_URL}push-sw.js`;

export const configured = !!VAPID_KEY;

export async function supported() {
  if (!configured) return { ok: false, reason: 'Push notifications have not been set up yet (no Web Push key).' };
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !standalone) return { ok: false, reason: 'On iPhone and iPad, add the app to your Home Screen first (Share > Add to Home Screen), then open it from there.' };
  if (!('Notification' in window) || !('serviceWorker' in navigator) || !(await isSupported().catch(() => false))) {
    return { ok: false, reason: 'This browser does not support push notifications.' };
  }
  if (Notification.permission === 'denied') return { ok: false, reason: 'Notifications are blocked for this site. Allow them in your browser or device settings, then try again.' };
  return { ok: true };
}

export function enabled(uid) {
  try {
    const s = JSON.parse(localStorage.getItem(LS) || 'null');
    return !!(s && s.uid === uid && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  } catch { return false; }
}

const registration = () => navigator.serviceWorker.register(SW_URL, { scope: import.meta.env.BASE_URL });

export async function enable(app, fs, uid) {
  const sup = await supported();
  if (!sup.ok) throw new Error(sup.reason);
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications were not allowed.');
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  if (!token) throw new Error('Could not register this device for notifications.');
  await setDoc(doc(fs, 'push_tokens', token), {
    uid, token, created_at: new Date().toISOString(),
    device: navigator.userAgent.slice(0, 200),
  });
  localStorage.setItem(LS, JSON.stringify({ uid, token }));
  return true;
}

export async function disable(app, fs) {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { /* ignore */ }
  localStorage.removeItem(LS);
  if (s?.token) await deleteDoc(doc(fs, 'push_tokens', s.token)).catch(() => {});
  try { await deleteToken(getMessaging(app)); } catch { /* ignore */ }
  return false;
}
