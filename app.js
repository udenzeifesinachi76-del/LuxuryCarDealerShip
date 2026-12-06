const cars = window.ABCD_CARS = [];

const carGrid = document.getElementById("carGrid");
const listingCount = document.getElementById("listingCount");
const brandFilter = document.getElementById("brandFilter");
const categoryFilter = document.getElementById("categoryFilter");
const currencyFilter = document.getElementById("currencyFilter");
const priceFilter = document.getElementById("priceFilter");
const sortFilter = document.getElementById("sortFilter");

function formatPrice(num, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(num);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function updateBrandOptions() {
  const selectedBrand = brandFilter.value;
  const brands = [...new Set(cars.map(car => car.brand))].sort((a, b) => a.localeCompare(b));
  const allMarques = typeof t === "function" ? t("filter.allMarques", "All Marques") : "All Marques";
  brandFilter.replaceChildren(new Option(allMarques, "all"));
  brands.forEach(brand => brandFilter.add(new Option(brand, brand)));
  brandFilter.value = brands.includes(selectedBrand) ? selectedBrand : "all";
}
function translateCategory(category) {
  const keys = {
    "Hypercar": "filter.hypercar",
    "Supercar": "filter.supercar",
    "Grand Tourer": "filter.grandTourer",
    "Ultra-Luxury": "filter.ultraLuxury",
    "SUV": "filter.suv",
    "Coupe": "filter.coupe"
  };
  return typeof t === "function" && keys[category] ? t(keys[category], category) : category;
}

function renderCars() {
  updateBrandOptions();
  const brand = brandFilter.value;
  const category = categoryFilter.value;
  const currency = currencyFilter.value;
  const maxPrice = priceFilter.value;
  const sort = sortFilter.value;

  priceFilter.disabled = currency === "all";
  if (currency === "all") priceFilter.value = "all";
  const noLimit = typeof t === "function" ? t("filter.noLimit", "No Limit") : "No Limit";
  const limitLabel = typeof t === "function" ? t("filter.upToPrice", "Up to {price}") : "Up to {price}";
  priceFilter.replaceChildren(new Option(noLimit, "all"));
  if (currency !== "all") {
    [400000, 1000000, 5000000].forEach((amount) => {
      const label = limitLabel.replace("{price}", formatPrice(amount, currency));
      priceFilter.add(new Option(label, String(amount)));
    });
  }
  if ([...priceFilter.options].some(option => option.value === maxPrice)) {
    priceFilter.value = maxPrice;
  } else {
    priceFilter.value = "all";
  }

  let filtered = cars.filter((car) => {
    const matchBrand = brand === "all" || car.brand === brand;
    const matchCategory = category === "all" || car.category === category;
    const matchCurrency = currency === "all" || car.currency === currency;
    const matchPrice = currency === "all" || priceFilter.value === "all" || car.price <= Number(priceFilter.value);
    return matchBrand && matchCategory && matchCurrency && matchPrice;
  });

  if (sort === "price-desc") filtered.sort((a, b) => {
    if (currency === "all" && a.currency !== b.currency) return a.currency.localeCompare(b.currency);
    return b.price - a.price;
  });
  if (sort === "price-asc") filtered.sort((a, b) => {
    if (currency === "all" && a.currency !== b.currency) return a.currency.localeCompare(b.currency);
    return a.price - b.price;
  });
  if (sort === "year-desc") filtered.sort((a, b) => b.year - a.year);

  const showing = typeof t === "function" ? t("home.showing", "Showing") : "Showing";
  const vehicle = typeof t === "function" ? t("home.vehicle", "vehicle") : "vehicle";
  const vehicles = typeof t === "function" ? t("home.vehicles", "vehicles") : "vehicles";
  listingCount.textContent = `${showing} ${filtered.length} ${filtered.length === 1 ? vehicle : vehicles}`;

  carGrid.innerHTML = filtered.length ? filtered.map((car) => `
    <article class="car-card" data-car-id="${escapeHtml(car.id)}" tabindex="0">
      <div class="car-image-wrap">
        <img src="${escapeHtml(car.image)}" alt="${escapeHtml(`${car.year} ${car.brand} ${car.model}`)}" loading="lazy" />
      </div>
      <div class="car-info">
        <div class="car-price">${formatPrice(car.price, car.currency)}</div>
        <h3 class="car-title">${escapeHtml(`${car.year} ${car.brand} ${car.model}`)}</h3>
        <div class="car-meta">${escapeHtml(car.location)} &bull; ${escapeHtml(car.mileage)} &bull; ${escapeHtml(translateCategory(car.category))}</div>
        <button class="save-car-button" type="button" data-save-car="${escapeHtml(car.id)}" data-car-title="${escapeHtml(`${car.year} ${car.brand} ${car.model}`)}" aria-pressed="false" aria-label="Save ${escapeHtml(`${car.year} ${car.brand} ${car.model}`)}">
          <span class="save-car-icon" aria-hidden="true">☆</span><span class="save-car-label">Save vehicle</span>
        </button>
      </div>
    </article>
  `).join("") : `<p class="inventory-empty-state">No approved vehicles are listed yet. <a href="contact.html">Ask us to source a vehicle</a>.</p>`;
}

function openCarModal(id) {
  const car = cars.find((item) => String(item.id) === String(id));
  if (!car) return;

  const modalTitle = typeof t === "function" ? t("home.modalTitle", "Request Dossier / Private Viewing") : "Request Dossier / Private Viewing";
  const fullName = typeof t === "function" ? t("home.fullName", "Full Name") : "Full Name";
  const email = typeof t === "function" ? t("home.email", "Email Address") : "Email Address";
  const phone = typeof t === "function" ? t("home.phone", "Phone / WhatsApp Number") : "Phone / WhatsApp Number";
  const message = typeof t === "function" ? t("home.message", "Message") : "Message";
  const sendInquiry = typeof t === "function" ? t("home.sendInquiry", "Send Private Inquiry") : "Send Private Inquiry";
  const mileageLabel = typeof t === "function" ? t("spec.mileage", "Mileage") : "Mileage";
  const powertrainLabel = typeof t === "function" ? t("spec.powertrain", "Powertrain") : "Powertrain";
  const transmissionLabel = typeof t === "function" ? t("spec.transmission", "Transmission") : "Transmission";
  const classLabel = typeof t === "function" ? t("spec.class", "Class") : "Class";

  document.getElementById("modalBody").innerHTML = `
    <img class="modal-hero-img" src="${escapeHtml(car.image)}" alt="${escapeHtml(`${car.brand} ${car.model}`)}" />
    <div class="car-price">${formatPrice(car.price, car.currency)}</div>
    <h2 class="car-title" style="font-size: 1.9rem;">${escapeHtml(`${car.year} ${car.brand} ${car.model}`)}</h2>
    <p class="car-meta">${escapeHtml(car.location)}</p>
    <div class="specs-grid">
      <div class="spec-item"><span>${mileageLabel}</span><strong>${escapeHtml(car.mileage)}</strong></div>
      <div class="spec-item"><span>${powertrainLabel}</span><strong>${escapeHtml(car.engine)}</strong></div>
      <div class="spec-item"><span>${transmissionLabel}</span><strong>${escapeHtml(car.transmission)}</strong></div>
      <div class="spec-item"><span>${classLabel}</span><strong>${escapeHtml(translateCategory(car.category))}</strong></div>
    </div>
    <p style="margin-bottom: 20px; color: #333;">${escapeHtml(car.description)}</p>
    <hr style="border: none; border-top: 1px solid #e5e5e2; margin: 20px 0;" />
    <h3 style="font-family: var(--serif); font-size: 1.4rem;">${modalTitle}</h3>
    <form class="inquiry-form" onsubmit="handleInquiry(event, ${JSON.stringify(`${car.year} ${car.brand} ${car.model}`).replace(/</g, "\\u003c")})">
      <input type="text" name="name" placeholder="${fullName}" required />
      <input type="email" name="email" placeholder="${email}" required />
      <input type="tel" name="phone" placeholder="${phone}" required />
      <textarea name="message" rows="3" placeholder="${message}" required>I am interested in the ${car.year} ${car.brand} ${car.model}. Please share full specifications and availability.</textarea>
      <button type="submit" class="btn-primary">${sendInquiry}</button>
    </form>
  `;

  const modal = document.getElementById("carModal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function openGeneralInquiry() {
  const title = typeof t === "function" ? t("home.privateSourcing", "Private Client Sourcing") : "Private Client Sourcing";
  const desc = typeof t === "function" ? t("home.sourcingDesc", "Tell us the marque, model, and specification you are seeking.") : "Tell us the marque, model, and specification you are seeking.";
  const fullName = typeof t === "function" ? t("home.fullName", "Full Name") : "Full Name";
  const email = typeof t === "function" ? t("home.email", "Email Address") : "Email Address";
  const phone = typeof t === "function" ? t("home.phone", "Phone / WhatsApp Number") : "Phone / WhatsApp Number";
  const submit = typeof t === "function" ? t("home.submitSourcing", "Submit Sourcing Brief") : "Submit Sourcing Brief";

  document.getElementById("modalBody").innerHTML = `
    <h2 class="car-title" style="font-size: 1.9rem;">${title}</h2>
    <p class="car-meta" style="margin-bottom: 16px;">${desc}</p>
    <form class="inquiry-form" onsubmit="handleInquiry(event, 'Private Sourcing Request')">
      <input type="text" name="name" placeholder="${fullName}" required />
      <input type="email" name="email" placeholder="${email}" required />
      <input type="tel" name="phone" placeholder="${phone}" required />
      <textarea name="message" rows="4" placeholder="Desired vehicle, year, exterior/interior preference, and delivery country..." required></textarea>
      <button type="submit" class="btn-primary">${submit}</button>
    </form>
  `;

  const modal = document.getElementById("carModal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-close").focus();
}

function handleInquiry(event, subject) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const body = [...formData.entries()]
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
  const mailSubject = encodeURIComponent(`Moguls Luxury Car Limited inquiry: ${subject}`);
  window.location.href = `mailto:alexanderahmed1255@gmail.com?subject=${mailSubject}&body=${encodeURIComponent(body)}`;
}

function closeModal() {
  const modal = document.getElementById("carModal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

if (carGrid && listingCount && brandFilter && categoryFilter && currencyFilter && priceFilter && sortFilter) {
  [brandFilter, categoryFilter, currencyFilter, priceFilter, sortFilter].forEach((element) => {
    element.addEventListener("change", renderCars);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  window.addEventListener("abcdLanguageChanged", renderCars);
  carGrid.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("[data-save-car]")) return;
    const card = target?.closest("[data-car-id]");
    if (card) openCarModal(card.dataset.carId);
  });
  carGrid.addEventListener("keydown", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const card = target?.closest("[data-car-id]");
    if (event.key === "Enter" && card && !target.closest("button, a, input, select, textarea")) {
      openCarModal(card.dataset.carId);
    }
  });
  renderCars();
}

window.addEventListener("scroll", () => {
  document.querySelector(".navbar").classList.toggle("scrolled", window.scrollY > 80);
}, { passive: true });

window.addEventListener("publishedListingsChanged", () => {
  if (carGrid && listingCount && brandFilter && categoryFilter && currencyFilter && priceFilter && sortFilter) {
    renderCars();
  }
});
