import { getFirebaseServices, isFirebaseConfigured } from "./firebase-client.js";

const notice = document.getElementById("save-car-notice");
let auth = null;
let db = null;
let authSdk = null;
let firestoreSdk = null;
let currentUser = null;
let savedVehicleIds = new Set();
let unsubscribeSavedVehicles = null;
let savedListReady = false;

function showNotice(message, kind = "info") {
  notice.textContent = message;
  notice.dataset.kind = kind;
}

function refreshSaveButtons() {
  document.querySelectorAll("[data-save-car]").forEach((button) => {
    const saved = savedVehicleIds.has(button.dataset.saveCar);
    button.classList.toggle("is-saved", saved);
    button.setAttribute("aria-pressed", String(saved));
    button.setAttribute("aria-label", `${saved ? "Remove" : "Save"} ${button.dataset.carTitle} ${saved ? "from" : "to"} your saved vehicles`);
    button.querySelector(".save-car-icon").textContent = saved ? "★" : "☆";
    button.querySelector(".save-car-label").textContent = saved ? "Saved" : "Save vehicle";
  });
}

function findVehicle(vehicleId) {
  return (window.ABCD_CARS || []).find((car) => String(car.id) === vehicleId);
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const button = target?.closest("[data-save-car]");
  if (!button) return;
  event.preventDefault();
  event.stopPropagation();

  if (!isFirebaseConfigured) {
    showNotice("Connect Firebase Authentication and Firestore before saving vehicles.", "error");
    return;
  }
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }
  if (!savedListReady) {
    showNotice("Your saved vehicles are still loading. Please try again in a moment.", "info");
    return;
  }

  const vehicle = findVehicle(button.dataset.saveCar);
  if (!vehicle) {
    showNotice("This vehicle is no longer available to save. Refresh the marketplace and try again.", "error");
    return;
  }

  const vehicleRef = firestoreSdk.doc(db, "users", currentUser.uid, "savedCars", String(vehicle.id));
  const isSaved = savedVehicleIds.has(String(vehicle.id));
  button.disabled = true;
  showNotice("");
  const action = isSaved
    ? firestoreSdk.deleteDoc(vehicleRef)
    : firestoreSdk.setDoc(vehicleRef, {
      vehicleId: String(vehicle.id),
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      price: vehicle.price,
      image: vehicle.image,
      category: vehicle.category,
      savedAt: firestoreSdk.serverTimestamp(),
      notes: ""
    });

  action.then(() => {
    showNotice(isSaved ? "Vehicle removed from your saved list." : "Vehicle saved to your private dashboard.", "success");
  }).catch((error) => {
    showNotice(error?.code === "permission-denied"
      ? "Firestore denied this action. Deploy firestore.rules and confirm your Firebase setup."
      : error instanceof Error ? error.message : "The vehicle could not be saved.", "error");
  }).finally(() => {
    button.disabled = false;
  });
}, true);

document.addEventListener("keydown", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("[data-save-car]")) event.stopPropagation();
}, true);

if (isFirebaseConfigured) {
  getFirebaseServices().then((services) => {
    ({ auth, authSdk, db, firestoreSdk } = services);
    authSdk.onAuthStateChanged(auth, (user) => {
      currentUser = user;
      if (unsubscribeSavedVehicles) {
        unsubscribeSavedVehicles();
        unsubscribeSavedVehicles = null;
      }
      savedVehicleIds = new Set();
      savedListReady = false;
      refreshSaveButtons();
      if (!user) return;

      const savedCars = firestoreSdk.collection(db, "users", user.uid, "savedCars");
      unsubscribeSavedVehicles = firestoreSdk.onSnapshot(savedCars, (snapshot) => {
        savedVehicleIds = new Set(snapshot.docs.map((item) => item.id));
        savedListReady = true;
        refreshSaveButtons();
      }, (error) => {
        savedListReady = true;
        showNotice(error?.code === "permission-denied"
          ? "Firestore denied access. Deploy firestore.rules to enable your private saved list."
          : error instanceof Error ? error.message : "Saved vehicles could not be loaded.", "error");
      });
    }, (error) => showNotice(error instanceof Error ? error.message : "Authentication could not be verified.", "error"));
  }).catch((error) => {
    showNotice(error instanceof Error ? error.message : "Firebase could not be initialized.", "error");
  });
}
