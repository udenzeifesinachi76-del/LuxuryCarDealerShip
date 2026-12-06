import { getFirebaseServices, isFirebaseConfigured } from "./firebase-client.js";

const loading = document.getElementById("portal-loading");
const workspace = document.getElementById("portal-workspace");
const accessNotice = document.getElementById("portal-access-notice");
const accessMessage = document.getElementById("portal-access-message");
const portalNotice = document.getElementById("portal-notice");
const tabs = [...document.querySelectorAll(".portal-tab")];
const panels = [...document.querySelectorAll(".portal-panel")];
const requestForm = document.getElementById("client-request-form");
const profileForm = document.getElementById("client-profile-form");
const savedVehicleGrid = document.getElementById("saved-vehicle-grid");
const savedEmpty = document.getElementById("saved-empty");
const savedFilterEmpty = document.getElementById("saved-filter-empty");
const savedSearch = document.getElementById("saved-search");
const savedSort = document.getElementById("saved-sort");
const savedResultCount = document.getElementById("saved-result-count");
const savedTotalValue = document.getElementById("saved-total-value");
const compareCount = document.getElementById("compare-count");
const clearCompareButton = document.getElementById("clear-compare");
const comparePanel = document.getElementById("compare-panel");
const compareContent = document.getElementById("compare-content");
const savedVehicleSelect = document.getElementById("request-saved-vehicle");
const requestList = document.getElementById("request-list");
const requestEmpty = document.getElementById("request-empty");
const requestFilterEmpty = document.getElementById("request-filter-empty");
const requestSearch = document.getElementById("request-search");
const requestFilter = document.getElementById("request-filter");
const requestResults = document.getElementById("request-results");
const overviewSavedList = document.getElementById("overview-saved-list");
const overviewRequestList = document.getElementById("overview-request-list");
const requestFollowup = document.getElementById("request-followup");
const requestEmailLink = document.getElementById("request-email-link");
const profileStatus = document.getElementById("profile-status");
const securityStatus = document.getElementById("profile-security-status");
const exportStatus = document.getElementById("profile-export-status");
const exportDataButton = document.getElementById("profile-export-data");
const requestTypeSelect = document.getElementById("request-type");
const requestDateField = document.getElementById("request-date-field");
const requestDateInput = document.getElementById("request-date");

let auth = null;
let authSdk = null;
let db = null;
let firestoreSdk = null;
let currentUser = null;
let profile = {};
let savedVehicles = [];
let clientRequests = [];
const comparisonIds = new Set();
let profileLoaded = false;
let savedVehiclesLoaded = false;
let requestsLoaded = false;
let accountDataLoadFailed = false;

function showStatus(element, message, kind = "info") {
  element.textContent = message;
  element.dataset.kind = kind;
}

function showAccessError(message) {
  loading.hidden = true;
  workspace.hidden = true;
  accessNotice.hidden = false;
  accessMessage.textContent = message;
}

function firebaseErrorMessage(error) {
  if (error?.code === "permission-denied") {
    return "Firestore denied this action. Deploy the project's firestore.rules and confirm your Firebase configuration.";
  }
  if (error?.code === "unavailable") {
    return "The client portal could not reach Firebase. Check your connection and try again.";
  }
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function activatePanel(name) {
  tabs.forEach((tab) => {
    const active = tab.dataset.panel === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  panels.forEach((panel) => {
    const active = panel.id === `panel-${name}`;
    panel.classList.toggle("active", active);
    panel.hidden = !active;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => activatePanel(tab.dataset.panel));
  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex !== index) {
      event.preventDefault();
      tabs[nextIndex].focus();
      activatePanel(tabs[nextIndex].dataset.panel);
    }
  });
});

document.querySelectorAll("[data-open-panel]").forEach((button) => {
  button.addEventListener("click", () => activatePanel(button.dataset.openPanel));
});

function vehicleTitle(vehicle) {
  return `${vehicle.year || ""} ${vehicle.brand || ""} ${vehicle.model || ""}`.trim();
}

function safeVehicleImage(source) {
  if (typeof source !== "string") return "";
  if (/^images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(source)) return source;
  try {
    const url = new URL(source);
    return url.protocol === "https:" && url.hostname === "images.unsplash.com" ? url.href : "";
  } catch {
    return "";
  }
}

function formatPrice(price) {
  if (typeof price !== "number" || !Number.isFinite(price)) return "Price on request";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(price);
}

function formatTimestamp(timestamp) {
  const date = timestamp?.toDate instanceof Function ? timestamp.toDate() : null;
  return date ? date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "Just submitted";
}

function makePreviewRow(vehicle) {
  const row = document.createElement("div");
  row.className = "portal-preview-row";
  const image = document.createElement("img");
  image.className = "portal-preview-image";
  image.alt = "";
  image.loading = "lazy";
  const imageSource = safeVehicleImage(vehicle.image);
  if (imageSource) image.src = imageSource;
  const copy = document.createElement("div");
  copy.className = "portal-preview-copy";
  const title = document.createElement("strong");
  title.textContent = vehicleTitle(vehicle) || "Saved vehicle";
  const price = document.createElement("span");
  price.textContent = formatPrice(vehicle.price);
  copy.append(title, price);
  row.append(image, copy);
  return row;
}

function makeVehicleCard(vehicle) {
  const card = document.createElement("article");
  card.className = "portal-vehicle-card";
  const imageSource = safeVehicleImage(vehicle.image);
  if (imageSource) {
    const image = document.createElement("img");
    image.src = imageSource;
    image.alt = vehicleTitle(vehicle);
    image.loading = "lazy";
    card.append(image);
  }
  const body = document.createElement("div");
  body.className = "portal-vehicle-card-body";
  const category = document.createElement("span");
  category.textContent = vehicle.category || "Curated vehicle";
  const title = document.createElement("h2");
  title.textContent = vehicleTitle(vehicle) || "Saved vehicle";
  const location = document.createElement("p");
  location.textContent = `Saved ${formatTimestamp(vehicle.savedAt)}`;
  const actions = document.createElement("div");
  actions.className = "portal-vehicle-card-actions";
  const price = document.createElement("strong");
  price.textContent = formatPrice(vehicle.price);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.textContent = "Remove";
  remove.setAttribute("aria-label", `Remove ${title.textContent} from saved vehicles`);
  remove.addEventListener("click", () => removeSavedVehicle(vehicle.id, remove));
  actions.append(price, remove);
  const compare = document.createElement("button");
  compare.className = "portal-compare-toggle";
  compare.type = "button";
  const isCompared = comparisonIds.has(String(vehicle.id));
  compare.textContent = isCompared ? "Remove from comparison" : "Add to comparison";
  compare.setAttribute("aria-pressed", String(isCompared));
  compare.addEventListener("click", () => toggleComparison(vehicle.id));
  const requestViewing = document.createElement("button");
  requestViewing.className = "portal-request-viewing";
  requestViewing.type = "button";
  requestViewing.textContent = "Request a private viewing";
  requestViewing.addEventListener("click", () => startViewingRequest(vehicle));
  const noteLabel = document.createElement("label");
  noteLabel.className = "portal-vehicle-note-label";
  noteLabel.textContent = "Private note";
  const noteInput = document.createElement("textarea");
  noteInput.className = "portal-vehicle-note";
  noteInput.maxLength = 500;
  noteInput.rows = 2;
  noteInput.value = vehicle.notes || "";
  noteInput.placeholder = "Add details to remember about this vehicle";
  noteInput.setAttribute("aria-label", `Private note for ${title.textContent}`);
  const saveNote = document.createElement("button");
  saveNote.className = "portal-save-note";
  saveNote.type = "button";
  saveNote.textContent = "Save note";
  saveNote.addEventListener("click", () => saveVehicleNote(vehicle.id, noteInput, saveNote));
  body.append(category, title, location, actions, compare, requestViewing, noteLabel, noteInput, saveNote);
  card.append(body);
  return card;
}

function toggleComparison(vehicleId) {
  const id = String(vehicleId);
  if (comparisonIds.has(id)) {
    comparisonIds.delete(id);
  } else if (comparisonIds.size >= 3) {
    showStatus(portalNotice, "Compare up to three saved vehicles at a time.", "error");
    return;
  } else {
    comparisonIds.add(id);
  }
  renderSavedVehicles();
}

function renderComparison() {
  const vehicles = savedVehicles.filter((vehicle) => comparisonIds.has(String(vehicle.id)));
  compareCount.textContent = String(vehicles.length);
  clearCompareButton.disabled = vehicles.length === 0;
  comparePanel.hidden = vehicles.length === 0;
  compareContent.replaceChildren();
  if (vehicles.length === 1) {
    const hint = document.createElement("p");
    hint.textContent = "Add one more saved vehicle to see a side-by-side comparison.";
    compareContent.append(hint);
    return;
  }
  if (vehicles.length < 2) return;

  const table = document.createElement("table");
  table.className = "portal-compare-table";
  const head = document.createElement("thead");
  const headingRow = document.createElement("tr");
  const featureHeading = document.createElement("th");
  featureHeading.scope = "col";
  featureHeading.textContent = "Details";
  headingRow.append(featureHeading);
  vehicles.forEach((vehicle) => {
    const heading = document.createElement("th");
    heading.scope = "col";
    heading.textContent = vehicleTitle(vehicle);
    headingRow.append(heading);
  });
  head.append(headingRow);
  const body = document.createElement("tbody");
  [
    ["Price", (vehicle) => formatPrice(vehicle.price)],
    ["Year", (vehicle) => String(vehicle.year || "—")],
    ["Category", (vehicle) => vehicle.category || "—"],
    ["Brand", (vehicle) => vehicle.brand || "—"]
  ].forEach(([label, valueFor]) => {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    row.append(heading);
    vehicles.forEach((vehicle) => {
      const cell = document.createElement("td");
      cell.textContent = valueFor(vehicle);
      row.append(cell);
    });
    body.append(row);
  });
  table.append(head, body);
  compareContent.append(table);
}

async function saveVehicleNote(vehicleId, input, button) {
  button.disabled = true;
  try {
    await firestoreSdk.updateDoc(
      firestoreSdk.doc(db, "users", currentUser.uid, "savedCars", String(vehicleId)),
      { notes: input.value.trim() }
    );
    showStatus(portalNotice, "Your private vehicle note has been saved.", "success");
  } catch (error) {
    showStatus(portalNotice, firebaseErrorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
}

function startViewingRequest(vehicle) {
  activatePanel("requests");
  document.getElementById("request-type").value = "viewing";
  document.getElementById("request-vehicle").value = vehicleTitle(vehicle);
  const message = document.getElementById("request-message");
  if (!message.value.trim()) {
    message.value = "I am interested in arranging a private viewing for this vehicle.";
  }
  requestForm.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("request-vehicle").focus({ preventScroll: true });
}

function requestTitle(request) {
  return request.type === "viewing" ? "Private viewing request" : "Vehicle sourcing request";
}

function requestEmailHref(request) {
  const body = [
    `Client: ${profile.displayName || currentUser.displayName || ""}`,
    `Email: ${currentUser.email || ""}`,
    `Phone / WhatsApp: ${profile.phone || ""}`,
    `Preferred contact: ${profile.preferredContact || "Email"}`,
    `Request: ${requestTitle(request)}`,
    `Vehicle: ${request.vehicleTitle || ""}`,
    `Preferred date: ${request.preferredDate || "Not specified"}`,
    "",
    request.message || ""
  ].join("\n");
  return `mailto:alexanderahmed1255@gmail.com?subject=${encodeURIComponent("Moguls private client request")}&body=${encodeURIComponent(body)}`;
}

function requestWhatsAppHref(request) {
  const message = [
    "Hello Moguls, I would like to follow up on my private client request.",
    `Request: ${requestTitle(request)}`,
    `Vehicle: ${request.vehicleTitle || "To be discussed"}`
  ].join("\n");
  return `https://wa.me/46766514015?text=${encodeURIComponent(message)}`;
}

function requestStatusLabel(request) {
  const labels = {
    submitted: "Awaiting team review",
    contacted: "Team contacted you",
    confirmed: "Viewing confirmed",
    declined: "Request closed",
    completed: "Completed"
  };
  return labels[request.status] || "Awaiting team review";
}

function makeRequestRow(request) {
  const item = document.createElement("article");
  item.className = "portal-request-item";
  const header = document.createElement("div");
  header.className = "portal-request-item-header";
  const title = document.createElement("h3");
  title.textContent = requestTitle(request);
  const status = document.createElement("span");
  status.className = "portal-request-status";
  status.dataset.status = request.status || "submitted";
  status.textContent = requestStatusLabel(request);
  header.append(title, status);
  const vehicle = document.createElement("p");
  vehicle.textContent = request.vehicleTitle || "Vehicle details to be discussed";
  const message = document.createElement("p");
  message.textContent = request.message || "";
  const meta = document.createElement("p");
  meta.className = "portal-request-meta";
  const preferredDate = request.preferredDate ? ` · Preferred date: ${request.preferredDate}` : "";
  const confirmedAppointment = request.status === "confirmed" && request.appointmentDate && request.appointmentTime
    ? ` · Confirmed: ${request.appointmentDate} at ${request.appointmentTime}${request.appointmentTimeZone ? ` (${request.appointmentTimeZone})` : ""}`
    : "";
  meta.textContent = `Submitted ${formatTimestamp(request.createdAt)}${preferredDate}${confirmedAppointment}`;
  const staffNote = document.createElement("p");
  staffNote.className = "portal-request-staff-note";
  if (request.staffNote) {
    staffNote.textContent = `Message from Moguls: ${request.staffNote}`;
  }
  const emailLink = document.createElement("a");
  emailLink.className = "portal-request-email";
  emailLink.href = requestEmailHref(request);
  emailLink.textContent = "Email Moguls about this request";
  const whatsappLink = document.createElement("a");
  whatsappLink.className = "portal-request-whatsapp";
  whatsappLink.href = requestWhatsAppHref(request);
  whatsappLink.target = "_blank";
  whatsappLink.rel = "noopener noreferrer";
  whatsappLink.textContent = "Continue on WhatsApp";
  const contactActions = document.createElement("div");
  contactActions.className = "portal-request-contact-actions";
  contactActions.append(emailLink, whatsappLink);
  item.append(header, vehicle, message, meta);
  if (request.staffNote) item.append(staffNote);
  item.append(contactActions);
  return item;
}

function renderRequests() {
  const newestFirst = [...clientRequests].sort((a, b) => {
    const aTime = a.createdAt?.toMillis?.() || 0;
    const bTime = b.createdAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
  const searchTerm = requestSearch.value.trim().toLocaleLowerCase();
  const selectedType = requestFilter.value;
  const filteredRequests = newestFirst.filter((request) => {
    const matchesType = selectedType === "all" || request.type === selectedType;
    const searchText = `${requestTitle(request)} ${request.vehicleTitle || ""} ${request.message || ""}`.toLocaleLowerCase();
    return matchesType && (!searchTerm || searchText.includes(searchTerm));
  });
  requestList.replaceChildren(...filteredRequests.map(makeRequestRow));
  requestEmpty.hidden = newestFirst.length > 0;
  requestFilterEmpty.hidden = newestFirst.length === 0 || filteredRequests.length > 0;
  requestResults.textContent = filteredRequests.length === newestFirst.length
    ? `${newestFirst.length} ${newestFirst.length === 1 ? "request" : "requests"}`
    : `Showing ${filteredRequests.length} of ${newestFirst.length} requests`;
  requestFollowup.hidden = newestFirst.length === 0;
  if (newestFirst.length > 0) requestEmailLink.href = requestEmailHref(newestFirst[0]);
  overviewRequestList.replaceChildren(...newestFirst.slice(0, 3).map(makeRequestRow));
  if (newestFirst.length === 0) {
    const empty = document.createElement("p");
    empty.className = "portal-empty-copy";
    empty.textContent = "Your private requests will appear here.";
    overviewRequestList.replaceChildren(empty);
  }
  document.getElementById("request-count").textContent = String(newestFirst.length);
  document.getElementById("viewing-count").textContent = String(newestFirst.filter((item) => item.type === "viewing").length);
}

function renderSavedVehicles() {
  const savedVehicleId = savedVehicleSelect.value;
  const vehicleOption = document.createElement("option");
  vehicleOption.value = "";
  vehicleOption.textContent = "Enter a vehicle or specification";
  savedVehicleSelect.replaceChildren(
    vehicleOption,
    ...savedVehicles.map((vehicle) => {
      const option = document.createElement("option");
      option.value = String(vehicle.id);
      option.textContent = vehicleTitle(vehicle);
      return option;
    })
  );
  if (savedVehicles.some((vehicle) => String(vehicle.id) === savedVehicleId)) {
    savedVehicleSelect.value = savedVehicleId;
  }

  const normalizedSearch = savedSearch.value.trim().toLocaleLowerCase();
  const filteredVehicles = savedVehicles.filter((vehicle) => {
    const searchable = `${vehicleTitle(vehicle)} ${vehicle.category || ""}`.toLocaleLowerCase();
    return !normalizedSearch || searchable.includes(normalizedSearch);
  });
  const sortMode = savedSort.value;
  filteredVehicles.sort((a, b) => {
    if (sortMode === "name") return vehicleTitle(a).localeCompare(vehicleTitle(b));
    if (sortMode === "price-low" || sortMode === "price-high") {
      const aPrice = Number.isFinite(a.price) ? a.price : null;
      const bPrice = Number.isFinite(b.price) ? b.price : null;
      if (aPrice === null) return bPrice === null ? 0 : 1;
      if (bPrice === null) return -1;
      return sortMode === "price-low" ? aPrice - bPrice : bPrice - aPrice;
    }
    return (b.savedAt?.toMillis?.() || 0) - (a.savedAt?.toMillis?.() || 0);
  });

  const activeIds = new Set(savedVehicles.map((vehicle) => String(vehicle.id)));
  comparisonIds.forEach((id) => {
    if (!activeIds.has(id)) comparisonIds.delete(id);
  });
  savedVehicleGrid.replaceChildren(...filteredVehicles.map(makeVehicleCard));
  savedEmpty.hidden = savedVehicles.length > 0;
  savedFilterEmpty.hidden = savedVehicles.length === 0 || filteredVehicles.length > 0;
  savedResultCount.textContent = filteredVehicles.length === savedVehicles.length
    ? `${savedVehicles.length} ${savedVehicles.length === 1 ? "vehicle" : "vehicles"}`
    : `${filteredVehicles.length} of ${savedVehicles.length} vehicles`;
  const pricedVehicles = savedVehicles.filter((vehicle) => Number.isFinite(vehicle.price));
  const totalListedPrice = pricedVehicles.reduce((total, vehicle) => total + vehicle.price, 0);
  savedTotalValue.textContent = pricedVehicles.length
    ? `${formatPrice(totalListedPrice)} listed across ${pricedVehicles.length} vehicles`
    : "No listed prices yet";
  renderComparison();

  overviewSavedList.replaceChildren(...savedVehicles.slice(0, 3).map(makePreviewRow));
  if (savedVehicles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "portal-empty-copy";
    empty.textContent = "Vehicles you save from the marketplace will appear here.";
    overviewSavedList.replaceChildren(empty);
  }
  document.getElementById("saved-count").textContent = String(savedVehicles.length);
}

function renderProfile() {
  const displayName = profile.displayName || currentUser.displayName || "";
  document.getElementById("client-greeting").textContent = displayName.trim().split(/\s+/)[0] || "Client";
  document.getElementById("profile-email").value = currentUser.email || "";
  document.getElementById("profile-name").value = profile.displayName || currentUser.displayName || "";
  document.getElementById("profile-phone").value = profile.phone || "";
  document.getElementById("profile-region").value = profile.serviceRegion || "Sweden";
  document.getElementById("profile-contact-preference").value = profile.preferredContact || "Email";
}

function updateRequestType() {
  const isViewing = requestTypeSelect.value === "viewing";
  requestDateField.hidden = !isViewing;
  if (!isViewing) requestDateInput.value = "";
  document.getElementById("request-guidance").textContent = isViewing
    ? "A preferred date is a request only; it is not confirmed until arranged with our team."
    : "Tell us what you are looking for and our team will follow up about availability.";
  document.getElementById("request-submit").textContent = isViewing
    ? "Save viewing request"
    : "Save sourcing request";
}

savedSearch.addEventListener("input", renderSavedVehicles);
savedSort.addEventListener("change", renderSavedVehicles);
document.getElementById("clear-saved-search").addEventListener("click", () => {
  savedSearch.value = "";
  renderSavedVehicles();
  savedSearch.focus();
});
clearCompareButton.addEventListener("click", () => {
  comparisonIds.clear();
  renderSavedVehicles();
});
requestSearch.addEventListener("input", renderRequests);
requestFilter.addEventListener("change", renderRequests);
savedVehicleSelect.addEventListener("change", () => {
  const vehicle = savedVehicles.find((item) => String(item.id) === savedVehicleSelect.value);
  if (!vehicle) return;
  document.getElementById("request-vehicle").value = vehicleTitle(vehicle);
  requestTypeSelect.value = "viewing";
  updateRequestType();
});
requestTypeSelect.addEventListener("change", updateRequestType);
const localToday = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
requestDateInput.min = localToday;
updateRequestType();

function updateExportAvailability() {
  if (accountDataLoadFailed) return;
  const ready = profileLoaded && savedVehiclesLoaded && requestsLoaded;
  exportDataButton.disabled = !ready;
  showStatus(exportStatus, ready ? "" : "Loading your private account data.");
}

function handleAccountDataError(error) {
  accountDataLoadFailed = true;
  exportDataButton.disabled = true;
  showStatus(portalNotice, firebaseErrorMessage(error), "error");
  showStatus(exportStatus, "Account data could not be loaded. Refresh after resolving the Firebase issue to export it.", "error");
}

function watchClientData() {
  const userRef = firestoreSdk.doc(db, "users", currentUser.uid);
  const savedRef = firestoreSdk.collection(db, "users", currentUser.uid, "savedCars");
  const requestsRef = firestoreSdk.collection(db, "users", currentUser.uid, "requests");

  firestoreSdk.onSnapshot(userRef, (snapshot) => {
    profile = snapshot.exists() ? snapshot.data() : {};
    profileLoaded = true;
    renderProfile();
    updateExportAvailability();
  }, handleAccountDataError);

  firestoreSdk.onSnapshot(savedRef, (snapshot) => {
    savedVehicles = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    savedVehiclesLoaded = true;
    renderSavedVehicles();
    updateExportAvailability();
  }, handleAccountDataError);

  firestoreSdk.onSnapshot(requestsRef, (snapshot) => {
    clientRequests = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    requestsLoaded = true;
    renderRequests();
    updateExportAvailability();
  }, handleAccountDataError);
}

async function removeSavedVehicle(vehicleId, button) {
  button.disabled = true;
  try {
    await firestoreSdk.deleteDoc(firestoreSdk.doc(db, "users", currentUser.uid, "savedCars", vehicleId));
    showStatus(portalNotice, "Vehicle removed from your saved list.", "success");
  } catch (error) {
    showStatus(portalNotice, firebaseErrorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
}

requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!requestForm.reportValidity()) return;
  const submitButton = requestForm.querySelector('button[type="submit"]');
  const formData = new FormData(requestForm);
  const message = String(formData.get("message")).trim();
  if (!message) {
    showStatus(portalNotice, "Please add a message for the Moguls team.", "error");
    document.getElementById("request-message").focus();
    return;
  }
  const request = {
    type: String(formData.get("type")),
    vehicleTitle: String(formData.get("vehicleTitle")).trim(),
    preferredDate: String(formData.get("preferredDate")),
    message,
    status: "submitted",
    clientUid: currentUser.uid,
    clientName: (profile.displayName || currentUser.displayName || "").trim().slice(0, 80),
    clientEmail: currentUser.email || "",
    clientPhone: profile.phone || "",
    preferredContact: profile.preferredContact || "Email",
    serviceRegion: profile.serviceRegion || "Sweden",
    appointmentDate: "",
    appointmentTime: "",
    appointmentTimeZone: "",
    staffNote: "",
    createdAt: firestoreSdk.serverTimestamp(),
    updatedAt: firestoreSdk.serverTimestamp()
  };
  submitButton.disabled = true;
  showStatus(portalNotice, "");
  try {
    await firestoreSdk.addDoc(firestoreSdk.collection(db, "users", currentUser.uid, "requests"), request);
    requestForm.reset();
    updateRequestType();
    requestEmailLink.href = requestEmailHref(request);
    requestFollowup.hidden = false;
    showStatus(portalNotice, "Your request was sent to the Moguls team. You’ll see updates here; a viewing is confirmed only when the team sets a confirmed date and time.", "success");
  } catch (error) {
    showStatus(portalNotice, firebaseErrorMessage(error), "error");
  } finally {
    submitButton.disabled = false;
  }
});

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!profileForm.reportValidity()) return;
  const submitButton = profileForm.querySelector('button[type="submit"]');
  const formData = new FormData(profileForm);
  const nextProfile = {
    displayName: String(formData.get("displayName")).trim(),
    phone: String(formData.get("phone")).trim(),
    serviceRegion: String(formData.get("serviceRegion")),
    preferredContact: String(formData.get("preferredContact")),
    updatedAt: firestoreSdk.serverTimestamp()
  };
  submitButton.disabled = true;
  showStatus(profileStatus, "");
  try {
    await firestoreSdk.setDoc(firestoreSdk.doc(db, "users", currentUser.uid), nextProfile, { merge: true });
    showStatus(profileStatus, "Your profile has been updated.", "success");
  } catch (error) {
    showStatus(profileStatus, firebaseErrorMessage(error), "error");
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById("profile-password-reset").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  showStatus(securityStatus, "");
  try {
    await authSdk.sendPasswordResetEmail(auth, currentUser.email);
    showStatus(securityStatus, "If password sign-in is enabled for your account, a reset link has been sent.", "success");
  } catch (error) {
    showStatus(securityStatus, firebaseErrorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
});

function timestampToIso(timestamp) {
  const date = timestamp?.toDate instanceof Function ? timestamp.toDate() : null;
  return date ? date.toISOString() : null;
}

document.getElementById("profile-export-data").addEventListener("click", () => {
  try {
    const exportData = {
      exportedAt: new Date().toISOString(),
      profile: {
        email: currentUser.email || "",
        displayName: profile.displayName || currentUser.displayName || "",
        phone: profile.phone || "",
        serviceRegion: profile.serviceRegion || "",
        preferredContact: profile.preferredContact || "Email"
      },
      savedVehicles: savedVehicles.map(({ id, ...vehicle }) => ({
        id,
        ...vehicle,
        savedAt: timestampToIso(vehicle.savedAt)
      })),
      requests: clientRequests.map(({ id, ...request }) => ({
        id,
        ...request,
        createdAt: timestampToIso(request.createdAt)
      }))
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `moguls-client-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus(exportStatus, "Your account data download has started.", "success");
  } catch (error) {
    showStatus(exportStatus, firebaseErrorMessage(error), "error");
  }
});

document.getElementById("portal-signout").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await authSdk.signOut(auth);
  } catch (error) {
    button.disabled = false;
    showStatus(portalNotice, firebaseErrorMessage(error), "error");
  }
});

if (!isFirebaseConfigured) {
  showAccessError("Add the Firebase web app settings in js/firebase-config.js, enable Authentication, create a Firestore database, and deploy firestore.rules before opening the client portal.");
} else {
  try {
    const services = await getFirebaseServices();
    ({ auth, authSdk, db, firestoreSdk } = services);
    authSdk.onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.replace("login.html");
        return;
      }
      if (!user.emailVerified) {
        window.location.replace("login.html?verify=required");
        return;
      }
      currentUser = user;
      document.getElementById("portal-user-email").textContent = user.email || user.displayName || "Private client";
      loading.hidden = true;
      workspace.hidden = false;
      watchClientData();
    }, (error) => showAccessError(firebaseErrorMessage(error)));
  } catch (error) {
    showAccessError(firebaseErrorMessage(error));
  }
}
