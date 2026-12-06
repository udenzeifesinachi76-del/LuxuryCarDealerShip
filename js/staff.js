import { getFirebaseServices, isFirebaseConfigured } from "./firebase-client.js";

const STAFF_EMAIL = "alexanderahmed1255@gmail.com";
const loading = document.getElementById("staff-loading");
const workspace = document.getElementById("staff-workspace");
const accessNotice = document.getElementById("staff-access-notice");
const accessTitle = document.getElementById("staff-access-title");
const accessMessage = document.getElementById("staff-access-message");
const loginLink = document.getElementById("staff-login-link");
const signOutButton = document.getElementById("staff-signout");
const notice = document.getElementById("staff-notice");
const requestList = document.getElementById("staff-request-list");
const emptyState = document.getElementById("staff-empty");
const filterEmptyState = document.getElementById("staff-filter-empty");
const searchInput = document.getElementById("staff-search");
const statusFilter = document.getElementById("staff-filter");
const sellerList = document.getElementById("staff-seller-list");
const sellerEmptyState = document.getElementById("staff-seller-empty");
const sellerResultsCount = document.getElementById("staff-seller-results-count");

let auth = null;
let authSdk = null;
let db = null;
let firestoreSdk = null;
let currentUser = null;
let requests = [];
let sellerSubmissions = [];
let stopWatchingRequests = null;
let stopWatchingSellerSubmissions = null;

function showNotice(message, kind = "info") {
  notice.textContent = message;
  notice.dataset.kind = kind;
}

function showAccess(title, message, showLogin = false) {
  loading.hidden = true;
  workspace.hidden = true;
  accessNotice.hidden = false;
  accessTitle.textContent = title;
  accessMessage.textContent = message;
  loginLink.hidden = !showLogin;
}

function errorText(error) {
  if (error?.code === "permission-denied") {
    return "Firestore denied staff access. Publish the updated firestore.rules file, then confirm you are signed in with the verified Moguls staff email.";
  }
  if (error?.code === "unavailable") {
    return "Firebase is temporarily unreachable. Check your connection and refresh this page.";
  }
  return error instanceof Error ? error.message : "The request desk could not complete that action.";
}

function vehicleTitle(request) {
  return request.vehicleTitle || "Vehicle details to be discussed";
}

function requestTypeLabel(request) {
  return request.type === "viewing" ? "Private viewing" : "Vehicle sourcing";
}

function statusLabel(status) {
  return ({
    submitted: "Needs review",
    contacted: "Contacted",
    confirmed: "Confirmed",
    declined: "Closed",
    completed: "Completed"
  })[status] || "Needs review";
}

function formatCreatedAt(timestamp) {
  const date = timestamp?.toDate instanceof Function ? timestamp.toDate() : null;
  return date ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "Date unavailable";
}

function emailHref(request, status, appointment) {
  const greeting = request.clientName ? `Hello ${request.clientName},` : "Hello,";
  const body = [
    greeting,
    "",
    status === "confirmed"
      ? `Your private viewing for ${vehicleTitle(request)} is confirmed for ${appointment.date} at ${appointment.time} (${appointment.timeZone}).`
      : `We are following up about your ${requestTypeLabel(request).toLowerCase()} for ${vehicleTitle(request)}.`,
    request.staffNote ? `\nMessage from Moguls: ${request.staffNote}` : "",
    "",
    "Please reply to this email if you have any questions.",
    "Moguls Luxury Car Limited"
  ].filter(Boolean).join("\n");
  return `mailto:${encodeURIComponent(request.clientEmail)}?subject=${encodeURIComponent("Moguls private client request update")}&body=${encodeURIComponent(body)}`;
}

function whatsappHref(request) {
  const phone = String(request.clientPhone || "").replace(/\D/g, "");
  if (!phone) return "";
  const text = `Hello ${request.clientName || "there"}, Moguls is following up about your ${requestTypeLabel(request).toLowerCase()} for ${vehicleTitle(request)}.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function contactActions(request, status, appointment) {
  const actions = document.createElement("div");
  actions.className = "staff-contact-actions";
  if (request.clientEmail) {
    const email = document.createElement("a");
    email.href = emailHref(request, status, appointment);
    email.textContent = status === "confirmed" ? "Email confirmation" : "Email client";
    actions.append(email);
  }
  const whatsAppUrl = whatsappHref(request);
  if (whatsAppUrl) {
    const whatsapp = document.createElement("a");
    whatsapp.href = whatsAppUrl;
    whatsapp.target = "_blank";
    whatsapp.rel = "noopener noreferrer";
    whatsapp.textContent = "WhatsApp client";
    actions.append(whatsapp);
  }
  if (!actions.childElementCount) {
    const missing = document.createElement("span");
    missing.textContent = "No client email or WhatsApp number on this request.";
    actions.append(missing);
  }
  return actions;
}

function makeRequestCard(request) {
  const card = document.createElement("article");
  card.className = "staff-request-card";

  const heading = document.createElement("div");
  heading.className = "staff-request-heading";
  const titleGroup = document.createElement("div");
  const type = document.createElement("p");
  type.className = "portal-eyebrow";
  type.textContent = requestTypeLabel(request);
  const title = document.createElement("h3");
  title.textContent = vehicleTitle(request);
  titleGroup.append(type, title);
  const status = document.createElement("span");
  status.className = "portal-request-status";
  status.dataset.status = request.status || "submitted";
  status.textContent = statusLabel(request.status || "submitted");
  heading.append(titleGroup, status);

  const details = document.createElement("dl");
  details.className = "staff-client-details";
  [
    ["Client", request.clientName || "Name not provided"],
    ["Email", request.clientEmail || "Email not available for this older request"],
    ["Phone", request.clientPhone || "Not provided"],
    ["Region", request.serviceRegion || "Not provided"],
    ["Preferred contact", request.preferredContact || "Email"],
    ["Submitted", formatCreatedAt(request.createdAt)],
    ["Preferred date", request.preferredDate || "No date requested"]
  ].forEach(([label, value]) => {
    const group = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    group.append(term, description);
    details.append(group);
  });

  const clientMessage = document.createElement("p");
  clientMessage.className = "staff-client-message";
  clientMessage.textContent = request.message || "No additional message.";

  const form = document.createElement("form");
  form.className = "staff-update-form";
  const statusLabelElement = document.createElement("label");
  statusLabelElement.textContent = "Request status";
  const statusSelect = document.createElement("select");
  statusSelect.name = "status";
  [
    ["submitted", "Needs review"],
    ["contacted", "Contacted"],
    ["confirmed", "Confirmed"],
    ["declined", "Closed"],
    ["completed", "Completed"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    statusSelect.append(option);
  });
  statusSelect.value = request.status || "submitted";
  statusLabelElement.append(statusSelect);

  const appointmentFields = document.createElement("div");
  appointmentFields.className = "staff-appointment-fields";
  const dateLabel = document.createElement("label");
  dateLabel.textContent = "Confirmed date";
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.name = "appointmentDate";
  dateInput.value = request.appointmentDate || "";
  dateLabel.append(dateInput);
  const timeLabel = document.createElement("label");
  timeLabel.textContent = "Confirmed time";
  const timeInput = document.createElement("input");
  timeInput.type = "time";
  timeInput.name = "appointmentTime";
  timeInput.value = request.appointmentTime || "";
  timeLabel.append(timeInput);
  const zoneLabel = document.createElement("label");
  zoneLabel.textContent = "Time zone";
  const zoneSelect = document.createElement("select");
  zoneSelect.name = "appointmentTimeZone";
  [
    ["Europe/Stockholm", "Sweden · Stockholm"],
    ["Europe/Lisbon", "Portugal · Lisbon"],
    ["Europe/Paris", "France · Paris"],
    ["America/New_York", "United States · Eastern"],
    ["America/Chicago", "United States · Central"],
    ["America/Denver", "United States · Mountain"],
    ["America/Los_Angeles", "United States · Pacific"],
    ["UTC", "UTC"]
  ].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    zoneSelect.append(option);
  });
  zoneSelect.value = request.appointmentTimeZone || "Europe/Stockholm";
  zoneLabel.append(zoneSelect);
  appointmentFields.append(dateLabel, timeLabel, zoneLabel);

  const noteLabel = document.createElement("label");
  noteLabel.className = "staff-note-label";
  noteLabel.textContent = "Client-visible note";
  const noteInput = document.createElement("textarea");
  noteInput.name = "staffNote";
  noteInput.maxLength = 1000;
  noteInput.rows = 3;
  noteInput.value = request.staffNote || "";
  noteInput.placeholder = "A short update the client will see in their dashboard";
  noteLabel.append(noteInput);

  const fieldLabel = document.createElement("span");
  fieldLabel.className = "staff-appointment-caption";
  fieldLabel.textContent = "Required to confirm a viewing. The client will see the date, time, and time zone.";
  const saveButton = document.createElement("button");
  saveButton.className = "portal-button";
  saveButton.type = "submit";
  saveButton.textContent = "Save update";
  const actions = contactActions(request, statusSelect.value, {
    date: dateInput.value,
    time: timeInput.value,
    timeZone: zoneSelect.value
  });

  const updateAppointmentFields = () => {
    const confirmingViewing = request.type === "viewing" && statusSelect.value === "confirmed";
    appointmentFields.hidden = !confirmingViewing;
    fieldLabel.hidden = !confirmingViewing;
    dateInput.required = confirmingViewing;
    timeInput.required = confirmingViewing;
    zoneSelect.required = confirmingViewing;
    if (request.type !== "viewing") {
      statusSelect.querySelector('option[value="confirmed"]').disabled = true;
      if (statusSelect.value === "confirmed") statusSelect.value = "contacted";
    }
    const refreshedActions = contactActions(request, statusSelect.value, {
      date: dateInput.value,
      time: timeInput.value,
      timeZone: zoneSelect.value
    });
    actions.replaceChildren(...refreshedActions.childNodes);
  };
  statusSelect.addEventListener("change", updateAppointmentFields);
  [dateInput, timeInput, zoneSelect].forEach((input) => {
    input.addEventListener("change", updateAppointmentFields);
  });

  form.append(statusLabelElement, appointmentFields, fieldLabel, noteLabel, saveButton);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (request.type === "viewing" && statusSelect.value === "confirmed" && dateInput.value < todayLocal()) {
      dateInput.setCustomValidity("Choose today or a future date for a confirmed viewing.");
      dateInput.reportValidity();
      dateInput.setCustomValidity("");
      return;
    }
    saveButton.disabled = true;
    showNotice("");
    try {
      await firestoreSdk.updateDoc(
        firestoreSdk.doc(db, "users", request.clientUid, "requests", request.id),
        {
          status: statusSelect.value,
          appointmentDate: statusSelect.value === "confirmed" ? dateInput.value : "",
          appointmentTime: statusSelect.value === "confirmed" ? timeInput.value : "",
          appointmentTimeZone: statusSelect.value === "confirmed" ? zoneSelect.value : "",
          staffNote: noteInput.value.trim(),
          updatedAt: firestoreSdk.serverTimestamp()
        }
      );
      showNotice("Request update saved. The client dashboard will show the latest status.", "success");
    } catch (error) {
      showNotice(errorText(error), "error");
    } finally {
      saveButton.disabled = false;
    }
  });
  updateAppointmentFields();
  card.append(heading, details, clientMessage, actions, form);
  return card;
}

function sellerStatusLabel(status) {
  return ({
    submitted: "Needs review",
    contacted: "Contacted",
    published: "Published",
    rejected: "Rejected",
    sold: "Marked sold",
    withdrawn: "Unpublished"
  })[status] || "Needs review";
}

function sellerPrice(submission) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: submission.currency,
      maximumFractionDigits: 0
    }).format(submission.askingPrice);
  } catch {
    return `${submission.askingPrice} ${submission.currency}`;
  }
}

function makeSellerSubmissionCard(submission) {
  const card = document.createElement("article");
  card.className = "staff-request-card";

  const heading = document.createElement("div");
  heading.className = "staff-request-heading";
  const titleGroup = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "portal-eyebrow";
  eyebrow.textContent = `${submission.transactionType === "consign" ? "Consignment interest" : "Sale interest"} · ${submission.category}`;
  const title = document.createElement("h3");
  title.textContent = `${submission.year} ${submission.make} ${submission.model}`;
  titleGroup.append(eyebrow, title);
  const status = document.createElement("span");
  status.className = "portal-request-status";
  status.dataset.status = submission.status || "submitted";
  status.textContent = sellerStatusLabel(submission.status || "submitted");
  heading.append(titleGroup, status);

  const details = document.createElement("dl");
  details.className = "staff-client-details";
  [
    ["Seller", submission.sellerName],
    ["Email", submission.sellerEmail],
    ["Phone", submission.sellerPhone],
    ["Asking price", sellerPrice(submission)],
    ["Mileage", `${Number(submission.mileage).toLocaleString()} km`],
    ["Condition", submission.condition],
    ["Location", submission.location],
    ["Submitted", formatCreatedAt(submission.createdAt)],
    ["Authorization", submission.authorization ? "Seller confirmed authority and photo permission" : "Not confirmed"]
  ].forEach(([label, value]) => {
    const group = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value || "Not provided";
    group.append(term, description);
    details.append(group);
  });

  const description = document.createElement("p");
  description.className = "staff-client-message";
  description.textContent = submission.description || "No vehicle details provided.";

  const photoLinks = document.createElement("div");
  photoLinks.className = "staff-contact-actions";
  (Array.isArray(submission.photoUrls) ? submission.photoUrls : []).forEach((photoUrl, index) => {
    try {
      const url = new URL(photoUrl);
      if (url.protocol !== "https:") return;
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = `Seller photo ${index + 1}`;
      photoLinks.append(link);
    } catch {
      return;
    }
  });
  if (!photoLinks.childElementCount) {
    const noPhotos = document.createElement("span");
    noPhotos.textContent = "No photo links supplied.";
    photoLinks.append(noPhotos);
  }

  const actions = document.createElement("div");
  actions.className = "staff-seller-actions";
  const addAction = (label, nextStatus, className = "") => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className || "portal-button";
    button.textContent = label;
    button.addEventListener("click", async () => {
      if (nextStatus === "published" && !window.confirm(
        "Before publishing, confirm you verified the seller's authority, photo rights, asking price, and that the vehicle is currently available."
      )) return;
      const buttons = [...actions.querySelectorAll("button")];
      buttons.forEach((action) => { action.disabled = true; });
      try {
        await updateSellerSubmission(submission, nextStatus);
        showNotice(
          nextStatus === "published"
            ? "Listing published to the public marketplace."
            : nextStatus === "withdrawn"
              ? "Listing removed from public inventory."
              : nextStatus === "sold"
                ? "Listing marked sold and removed from public inventory."
                : `Seller submission marked ${sellerStatusLabel(nextStatus).toLowerCase()}.`,
          "success"
        );
      } catch (error) {
        showNotice(errorText(error), "error");
        buttons.forEach((action) => { action.disabled = false; });
      }
    });
    actions.append(button);
  };

  if (submission.status === "published") {
    addAction("Mark sold", "sold", "staff-seller-action");
    addAction("Unpublish", "withdrawn", "staff-seller-action secondary");
  } else if (submission.status === "sold") {
    const closed = document.createElement("span");
    closed.textContent = "This listing is marked sold.";
    actions.append(closed);
  } else if (submission.status === "withdrawn") {
    const closed = document.createElement("span");
    closed.textContent = "This listing is unpublished.";
    actions.append(closed);
  } else if (submission.status === "rejected") {
    const closed = document.createElement("span");
    closed.textContent = "This submission was rejected.";
    actions.append(closed);
  } else {
    if (submission.status === "submitted") addAction("Mark contacted", "contacted", "staff-seller-action secondary");
    addAction("Publish listing", "published");
    addAction("Reject", "rejected", "staff-seller-action danger");
  }

  card.append(heading, details, description, photoLinks, actions);
  return card;
}

async function updateSellerSubmission(submission, nextStatus) {
  const batch = firestoreSdk.writeBatch(db);
  const submissionRef = firestoreSdk.doc(db, "sellerSubmissions", submission.id);
  const updatedAt = firestoreSdk.serverTimestamp();

  if (nextStatus === "published") {
    const listingRef = firestoreSdk.doc(db, "vehicles", submission.id);
    batch.set(listingRef, {
      make: submission.make,
      model: submission.model,
      year: submission.year,
      mileage: submission.mileage,
      category: submission.category,
      askingPrice: submission.askingPrice,
      currency: submission.currency,
      location: submission.location,
      description: submission.description,
      photoUrls: submission.photoUrls,
      status: "available",
      createdAt: firestoreSdk.serverTimestamp(),
      publishedAt: firestoreSdk.serverTimestamp(),
      updatedAt: firestoreSdk.serverTimestamp()
    });
    batch.update(submissionRef, {
      status: "published",
      listingId: submission.id,
      updatedAt
    });
  } else {
    if (nextStatus === "sold" || nextStatus === "withdrawn") {
      batch.update(firestoreSdk.doc(db, "vehicles", submission.id), {
        status: nextStatus === "sold" ? "sold" : "withdrawn",
        updatedAt
      });
    }
    batch.update(submissionRef, { status: nextStatus, updatedAt });
  }

  await batch.commit();
}

function renderSellerSubmissions() {
  sellerList.replaceChildren(...sellerSubmissions.map(makeSellerSubmissionCard));
  sellerEmptyState.hidden = sellerSubmissions.length > 0;
  sellerResultsCount.textContent = `${sellerSubmissions.length} submissions`;
  document.getElementById("staff-seller-count").textContent = String(sellerSubmissions.length);
}

function renderRequests() {
  const searchTerm = searchInput.value.trim().toLocaleLowerCase();
  const selectedStatus = statusFilter.value;
  const filtered = requests.filter((request) => {
    const matchesStatus = selectedStatus === "all" || (request.status || "submitted") === selectedStatus;
    const haystack = [
      request.clientName,
      request.clientEmail,
      request.clientPhone,
      request.vehicleTitle,
      request.message,
      request.serviceRegion
    ].join(" ").toLocaleLowerCase();
    return matchesStatus && (!searchTerm || haystack.includes(searchTerm));
  });
  requestList.replaceChildren(...filtered.map(makeRequestCard));
  emptyState.hidden = requests.length > 0;
  filterEmptyState.hidden = requests.length === 0 || filtered.length > 0;
  document.getElementById("staff-results-count").textContent =
    filtered.length === requests.length ? `${requests.length} requests` : `${filtered.length} of ${requests.length} requests`;
  document.getElementById("staff-total-count").textContent = String(requests.length);
  document.getElementById("staff-pending-count").textContent = String(
    requests.filter((request) => ["submitted", "contacted"].includes(request.status || "submitted")).length
  );
  document.getElementById("staff-confirmed-count").textContent = String(
    requests.filter((request) => request.type === "viewing" && request.status === "confirmed").length
  );
}

function todayLocal() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function watchRequests() {
  const requestQuery = firestoreSdk.query(
    firestoreSdk.collectionGroup(db, "requests"),
    firestoreSdk.orderBy("createdAt", "desc")
  );
  if (stopWatchingRequests) stopWatchingRequests();
  stopWatchingRequests = firestoreSdk.onSnapshot(requestQuery, (snapshot) => {
    requests = snapshot.docs.map((item) => ({
      ...item.data(),
      id: item.id,
      clientUid: item.ref.parent.parent?.id || item.data().clientUid
    }));
    renderRequests();
  }, (error) => showNotice(errorText(error), "error"));
}

function watchSellerSubmissions() {
  const sellerQuery = firestoreSdk.query(
    firestoreSdk.collection(db, "sellerSubmissions"),
    firestoreSdk.orderBy("createdAt", "desc")
  );
  if (stopWatchingSellerSubmissions) stopWatchingSellerSubmissions();
  stopWatchingSellerSubmissions = firestoreSdk.onSnapshot(sellerQuery, (snapshot) => {
    sellerSubmissions = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
    renderSellerSubmissions();
  }, (error) => showNotice(errorText(error), "error"));
}

searchInput.addEventListener("input", renderRequests);
statusFilter.addEventListener("change", renderRequests);

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  try {
    if (stopWatchingRequests) stopWatchingRequests();
    if (stopWatchingSellerSubmissions) stopWatchingSellerSubmissions();
    await authSdk.signOut(auth);
    window.location.replace("login.html?return=staff");
  } catch (error) {
    signOutButton.disabled = false;
    showNotice(errorText(error), "error");
  }
});

if (!isFirebaseConfigured) {
  showAccess("Firebase is not configured", "Add your Firebase web app settings in js/firebase-config.js before opening the staff request desk.");
} else {
  try {
    ({ auth, authSdk, db, firestoreSdk } = await getFirebaseServices());
    authSdk.onAuthStateChanged(auth, (user) => {
      currentUser = user;
      if (!user) {
        showAccess("Sign in to continue", "Sign in with the verified Moguls staff Google account to review private client requests.", true);
        return;
      }
      signOutButton.hidden = false;
      document.getElementById("staff-user-email").textContent = user.email || "Signed in";
      if (user.email?.toLowerCase() !== STAFF_EMAIL || !user.emailVerified) {
        showAccess(
          "Staff access restricted",
          "This desk is limited to the verified Moguls owner account. Sign out and use Continue with Google for alexanderahmed1255@gmail.com."
        );
        return;
      }
      accessNotice.hidden = true;
      loading.hidden = true;
      workspace.hidden = false;
      watchRequests();
      watchSellerSubmissions();
    }, (error) => showAccess("Authentication error", errorText(error), true));
  } catch (error) {
    showAccess("Firebase could not start", errorText(error));
  }
}
