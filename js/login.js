import { getFirebaseServices, isFirebaseConfigured } from "./firebase-client.js";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("login-email");
const passwordInput = document.getElementById("login-password");
const passwordToggle = document.getElementById("password-toggle");
const submitButton = document.getElementById("login-submit");
const googleButton = document.getElementById("google-signin");
const resetButton = document.getElementById("password-reset");
const modeToggle = document.getElementById("mode-toggle");
const setupNotice = document.getElementById("auth-setup-notice");
const authStatus = document.getElementById("auth-status");
const verificationPanel = document.getElementById("verification-panel");
const checkVerificationButton = document.getElementById("check-verification");
const resendVerificationButton = document.getElementById("resend-verification");
const verificationSignoutButton = document.getElementById("verification-signout");
const authDivider = document.querySelector(".auth-divider");
const errorMessages = {
  "auth/invalid-credential": "That email and password combination was not recognized.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/user-disabled": "This account is disabled. Please contact Moguls support.",
  "auth/email-already-in-use": "An account already exists for this email. Sign in instead.",
  "auth/weak-password": "Choose a stronger password with at least six characters.",
  "auth/popup-closed-by-user": "The Google sign-in window was closed before finishing.",
  "auth/popup-blocked": "Your browser blocked the Google sign-in window. Allow pop-ups and try again.",
  "auth/unauthorized-domain": "This website domain is not authorized in the Firebase project settings.",
  "auth/network-request-failed": "A network error interrupted sign-in. Check your connection and try again.",
  "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication settings.",
  "auth/too-many-requests": "Too many attempts were made. Wait a little and try again.",
  "auth/unauthorized-continue-uri": "This website address is not authorized for verification links. Contact Moguls support."
};

let auth = null;
let authSdk = null;
let currentUser = null;
let mode = "signin";
let busy = false;

function postAuthPath() {
  return new URLSearchParams(window.location.search).get("return") === "staff"
    ? "staff.html"
    : "dashboard.html";
}

function showStatus(element, message, kind = "info") {
  element.textContent = message;
  element.dataset.kind = kind;
}

function authErrorMessage(error) {
  if (error?.code && errorMessages[error.code]) {
    return errorMessages[error.code];
  }
  return error instanceof Error ? error.message : "Authentication failed. Please try again.";
}

function unavailableMessage() {
  return "Secure sign-in is not connected yet. Add Firebase settings in js/firebase-config.js, enable Email/Password and Google sign-in, create Firestore, and deploy firestore.rules.";
}

function setBusy(nextBusy) {
  busy = nextBusy;
  [
    submitButton,
    googleButton,
    resetButton,
    modeToggle,
    passwordToggle,
    checkVerificationButton,
    resendVerificationButton,
    verificationSignoutButton
  ].forEach((button) => {
    button.disabled = busy;
  });
  submitButton.textContent = busy
    ? "Please wait…"
    : mode === "signin" ? "Sign In Securely" : "Create Account";
}

function showVerificationPrompt(user) {
  currentUser = user;
  verificationPanel.hidden = false;
  form.hidden = true;
  googleButton.hidden = true;
  authDivider.hidden = true;
  modeToggle.hidden = true;
  resetButton.hidden = true;
  showStatus(authStatus, `${user.email || "This account"} is not verified yet. Use the link in your email or request a new one below.`);
}

function showLoginForm() {
  verificationPanel.hidden = true;
  form.hidden = false;
  googleButton.hidden = false;
  authDivider.hidden = false;
  modeToggle.hidden = false;
  resetButton.hidden = mode === "signup";
}

function updateMode(nextMode) {
  mode = nextMode;
  showLoginForm();
  const creatingAccount = mode === "signup";
  document.getElementById("auth-title").textContent = creatingAccount ? "Create your account" : "Welcome back";
  document.getElementById("auth-intro").textContent = creatingAccount
    ? "Create a private client account to continue."
    : "Sign in to your Moguls private client account.";
  document.getElementById("password-label").textContent = creatingAccount ? "Create password" : "Password";
  passwordInput.autocomplete = creatingAccount ? "new-password" : "current-password";
  submitButton.textContent = creatingAccount ? "Create Account" : "Sign In Securely";
  modeToggle.textContent = creatingAccount ? "Already have an account? Sign in" : "New to Moguls? Create an account";
  resetButton.hidden = creatingAccount;
  showStatus(authStatus, "");
}

async function runAuthAction(action, statusElement = authStatus, successMessage = "") {
  if (busy) return;
  if (!isFirebaseConfigured) {
    showStatus(statusElement, unavailableMessage(), "error");
    setupNotice.hidden = false;
    return;
  }
  if (!auth || !authSdk) {
    showStatus(statusElement, "Authentication is still initializing. Please try again in a moment.", "error");
    return;
  }

  setBusy(true);
  showStatus(statusElement, "");
  try {
    await action();
    if (successMessage) {
      showStatus(statusElement, successMessage, "success");
    }
  } catch (error) {
    showStatus(statusElement, authErrorMessage(error), "error");
  } finally {
    setBusy(false);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (mode === "signin") {
    runAuthAction(() => authSdk.signInWithEmailAndPassword(auth, email, password));
    return;
  }

  runAuthAction(async () => {
    const credential = await authSdk.createUserWithEmailAndPassword(auth, email, password);
    currentUser = credential.user;
    await authSdk.sendEmailVerification(credential.user, {
      url: `${window.location.origin}/login.html?verified=1`,
      handleCodeInApp: false
    });
    showVerificationPrompt(credential.user);
    showStatus(authStatus, `A verification link was sent to ${credential.user.email || email}. Check your inbox and spam folder.`, "success");
  });
});

googleButton.addEventListener("click", () => {
  runAuthAction(() => {
    const provider = new authSdk.GoogleAuthProvider();
    return authSdk.signInWithPopup(auth, provider);
  });
});

resendVerificationButton.addEventListener("click", () => {
  if (!currentUser) return;
  runAuthAction(
    () => authSdk.sendEmailVerification(currentUser, {
      url: `${window.location.origin}/login.html?verified=1`,
      handleCodeInApp: false
    }),
    authStatus,
    "A new verification link has been sent. Check your inbox and spam folder."
  );
});

checkVerificationButton.addEventListener("click", async () => {
  if (!currentUser) return;
  await runAuthAction(async () => {
    await authSdk.reload(currentUser);
    if (!currentUser.emailVerified) {
      showStatus(authStatus, "Your email is not verified yet. Open the link in your email, then check again.", "error");
      return;
    }
    window.location.replace(postAuthPath());
  });
});

verificationSignoutButton.addEventListener("click", () => {
  runAuthAction(async () => {
    await authSdk.signOut(auth);
    currentUser = null;
    showLoginForm();
    showStatus(authStatus, "You have been signed out.");
  });
});

resetButton.addEventListener("click", () => {
  const email = emailInput.value.trim();
  if (!email) {
    showStatus(authStatus, "Enter your email address first, then choose password reset.", "error");
    emailInput.focus();
    return;
  }
  runAuthAction(
    () => authSdk.sendPasswordResetEmail(auth, email),
    authStatus,
    "If an account matches that email, a password reset link has been sent."
  );
});

modeToggle.addEventListener("click", () => {
  updateMode(mode === "signin" ? "signup" : "signin");
});

passwordToggle.addEventListener("click", () => {
  const showingPassword = passwordInput.type === "password";
  passwordInput.type = showingPassword ? "text" : "password";
  passwordToggle.textContent = showingPassword ? "Hide" : "Show";
  passwordToggle.setAttribute("aria-pressed", String(showingPassword));
});

if (!isFirebaseConfigured) {
  setupNotice.hidden = false;
} else {
  try {
    ({ auth, authSdk } = await getFirebaseServices());
    authSdk.onAuthStateChanged(auth, (user) => {
      currentUser = user;
      if (user) {
        if (!user.emailVerified) {
          showVerificationPrompt(user);
          return;
        }
        window.location.replace(postAuthPath());
        return;
      }
      showLoginForm();
      if (new URLSearchParams(window.location.search).has("verified")) {
        showStatus(authStatus, "Email verified. Sign in to continue.", "success");
      }
    }, (error) => {
      showStatus(authStatus, authErrorMessage(error), "error");
    });
  } catch (error) {
    setupNotice.hidden = false;
    setupNotice.textContent = `Authentication could not be initialized: ${authErrorMessage(error)}`;
  }
}
