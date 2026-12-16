import { getApp, getApps, initializeApp } from "firebase/app";
import { GoogleAuthProvider, getAuth, signInWithPopup } from "firebase/auth";

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export async function signInWithGoogle() {
  if (Object.values(config).some((value) => !value))
    throw new Error(
      "Google sign-in is not configured. Add the Firebase web app values to .env and enable Google in Firebase Authentication.",
    );

  const app = getApps().length ? getApp() : initializeApp(config);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user } = await signInWithPopup(getAuth(app), provider);

  if (!user.email || !user.emailVerified)
    throw new Error("Google did not provide a verified email address.");

  return {
    email: user.email.toLowerCase(),
    name: user.displayName || user.email.split("@")[0],
  };
}
