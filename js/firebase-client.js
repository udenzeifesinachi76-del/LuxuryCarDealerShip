import { firebaseConfig } from "./firebase-config.js";

const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "appId"];
export const isFirebaseConfigured = requiredConfigKeys.every((key) => {
  return typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim().length > 0;
});

let servicesPromise;

export function getFirebaseServices() {
  if (!isFirebaseConfigured) {
    return Promise.reject(new Error("Firebase is not configured in js/firebase-config.js."));
  }
  if (!servicesPromise) {
    servicesPromise = (async () => {
      const [appSdk, authSdk, firestoreSdk] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js")
      ]);
      const app = appSdk.initializeApp(firebaseConfig);
      const auth = authSdk.getAuth(app);
      const db = firestoreSdk.getFirestore(app);
      await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
      return { app, auth, authSdk, db, firestoreSdk };
    })();
  }
  return servicesPromise;
}
