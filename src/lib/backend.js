// Picks the Firebase backend when it is configured, otherwise the in-browser demo backend.
import { demoBackend } from './demoBackend.js';

const configured = Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID);

export const backend = configured ? (await import('./firebaseBackend.js')).firebaseBackend : demoBackend;
