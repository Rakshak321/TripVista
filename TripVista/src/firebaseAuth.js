import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getRedirectResult,
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signInWithRedirect,
} from "firebase/auth";

const redirectContextKey = "tv.google.redirect";
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function firebaseAuth() {
  if (Object.values(config).some((value) => !value))
    throw new Error(
      "Google sign-in is not configured. Add the Firebase web app values to .env and enable Google in Firebase Authentication.",
    );

  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}

async function googleIdentity(user) {
  if (!user.email || !user.emailVerified)
    throw new Error("Google did not provide a verified email address.");
  return {
    email: user.email.toLowerCase(),
    name: user.displayName || user.email.split("@")[0],
    idToken: await user.getIdToken(),
  };
}

function googleProvider() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function signInWithGoogle(context) {
  const auth = firebaseAuth();
  const provider = googleProvider();

  try {
    const { user } = await signInWithPopup(auth, provider);
    return await googleIdentity(user);
  } catch (error) {
    if (error.code !== "auth/popup-blocked") throw error;
    sessionStorage.setItem(redirectContextKey, JSON.stringify(context || {}));
    try {
      await signInWithRedirect(auth, provider);
      return null;
    } catch (redirectError) {
      sessionStorage.removeItem(redirectContextKey);
      throw redirectError;
    }
  }
}

export async function restoreGoogleRedirect() {
  const savedContext = sessionStorage.getItem(redirectContextKey);
  if (!savedContext) return null;
  let result;
  try {
    result = await getRedirectResult(firebaseAuth());
  } catch (error) {
    sessionStorage.removeItem(redirectContextKey);
    throw error;
  }
  sessionStorage.removeItem(redirectContextKey);
  if (!result) return null;
  const context = savedContext ? JSON.parse(savedContext) : {};
  return { ...(await googleIdentity(result.user)), ...context };
}
