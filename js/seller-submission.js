import { getFirebaseServices, isFirebaseConfigured } from "./firebase-client.js";

const form = document.getElementById("sell-appraisal-form");
const status = document.getElementById("seller-submission-status");
const submitButton = form?.querySelector('button[type="submit"]');

function showStatus(message, kind = "info") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function parsePhotoUrls(value) {
  const urls = value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
  if (urls.length > 5) throw new Error("Please submit no more than five photo links.");
  return urls.map((value) => {
    let url;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Each photo link must be a complete HTTPS URL.");
    }
    if (url.protocol !== "https:" || url.href.length > 2048) {
      throw new Error("Each photo link must be a valid HTTPS URL under 2,048 characters.");
    }
    return url.href;
  });
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  if (form.elements.website.value.trim()) return;
  if (!isFirebaseConfigured) {
    showStatus("Seller submissions are temporarily unavailable. Please contact us directly.", "error");
    return;
  }

  const formData = new FormData(form);
  let photoUrls;
  try {
    photoUrls = parsePhotoUrls(String(formData.get("photoUrls") || ""));
  } catch (error) {
    showStatus(error.message, "error");
    return;
  }

  const year = Number(formData.get("year"));
  const mileage = Number(formData.get("mileage"));
  const askingPrice = Number(formData.get("askingPrice"));
  const submission = {
    year,
    make: String(formData.get("make")).trim(),
    model: String(formData.get("model")).trim(),
    mileage,
    condition: String(formData.get("condition")),
    category: String(formData.get("category")),
    askingPrice,
    currency: String(formData.get("currency")),
    location: String(formData.get("location")).trim(),
    description: String(formData.get("description")).trim(),
    photoUrls,
    sellerName: String(formData.get("name")).trim(),
    sellerEmail: String(formData.get("email")).trim().toLowerCase(),
    sellerPhone: String(formData.get("phone")).trim(),
    transactionType: document.querySelector(".payout-tab-btn.active")?.dataset.type || "cash",
    authorization: formData.get("authorization") === "yes",
    status: "submitted"
  };

  if (year < 1886 || year > new Date().getFullYear() + 1 || !Number.isInteger(year)) {
    showStatus("Enter a valid model year.", "error");
    return;
  }
  if (!Number.isInteger(mileage) || mileage < 0 || !Number.isInteger(askingPrice) || askingPrice <= 0) {
    showStatus("Enter a valid mileage and asking price.", "error");
    return;
  }

  submitButton.disabled = true;
  showStatus("Sending your submission for private review…");
  try {
    const { db, firestoreSdk } = await getFirebaseServices();
    await firestoreSdk.addDoc(firestoreSdk.collection(db, "sellerSubmissions"), {
      ...submission,
      createdAt: firestoreSdk.serverTimestamp(),
      updatedAt: firestoreSdk.serverTimestamp()
    });
    showStatus("Thank you. Your vehicle was sent for private review and is not public yet.", "success");
    form.reset();
  } catch (error) {
    console.error("Seller submission failed.", error);
    showStatus(
      error?.code === "permission-denied"
        ? "The submission was blocked by the database rules. Please contact us while this is resolved."
        : "We couldn't send your submission. Please try again or contact us directly.",
      "error"
    );
  } finally {
    submitButton.disabled = false;
  }
});
