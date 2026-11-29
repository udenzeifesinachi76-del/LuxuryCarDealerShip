const cars = window.ABCD_CARS = [
  {
    id: 1,
    brand: "Ferrari",
    model: "SF90 Stradale Assetto Fiorano",
    year: 2024,
    price: 645000,
    category: "Supercar",
    location: "Monaco",
    mileage: "620 km",
    engine: "4.0L Twin-Turbo V8 Hybrid (986 hp)",
    transmission: "8-Speed F1 DCT",
    image: "https://images.unsplash.com/photo-1592198084033-aade902d1aae?auto=format&fit=crop&w=1200&q=80",
    description: "Finished in Rosso Corsa with carbon fiber racing seats, Fiorano track package, and full Ferrari factory warranty."
  },
  {
    id: 2,
    brand: "Rolls-Royce",
    model: "Spectre Bespoke",
    year: 2025,
    price: 495000,
    category: "Ultra-Luxury",
    location: "London, UK",
    mileage: "180 km",
    engine: "Dual-Motor All-Electric (577 hp)",
    transmission: "Single-Speed Direct Drive",
    image: "https://images.unsplash.com/photo-1631295868223-63265b40d9e4?auto=format&fit=crop&w=1200&q=80",
    description: "Two-tone Black Diamond over Silver aero finish, Starlight Doors, Illuminated Grille, and Grace White leather cabin."
  },
  {
    id: 3,
    brand: "Porsche",
    model: "911 GT3 RS (992)",
    year: 2024,
    price: 389000,
    category: "Supercar",
    location: "Geneva, Switzerland",
    mileage: "1,150 km",
    engine: "4.0L Naturally Aspirated Flat-6 (518 hp)",
    transmission: "7-Speed PDK",
    image: "https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=1200&q=80",
    description: "Weissach Package, magnesium forged wheels, PCCB ceramic brakes, and front-axle lift system."
  },
  {
    id: 4,
    brand: "Lamborghini",
    model: "Revuelto V12 Hybrid",
    year: 2025,
    price: 780000,
    category: "Hypercar",
    location: "Dubai, UAE",
    mileage: "95 km",
    engine: "6.5L Naturally Aspirated V12 Hybrid (1,001 hp)",
    transmission: "8-Speed Dual-Clutch",
    image: "https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=1200&q=80",
    description: "Delivery-mileage flagship V12 HPEV finished in Verde Scandal with full exterior carbon package."
  },
  {
    id: 5,
    brand: "Bugatti",
    model: "Chiron Pur Sport",
    year: 2022,
    price: 3950000,
    category: "Hypercar",
    location: "Miami, USA",
    mileage: "1,900 km",
    engine: "8.0L Quad-Turbo W16 (1,479 hp)",
    transmission: "7-Speed DSG",
    image: "https://images.unsplash.com/photo-1600712242805-5f78671b24da?auto=format&fit=crop&w=1200&q=80",
    description: "One of 60 examples produced worldwide. Exposed blue-tinted carbon fiber body with Bugatti certified service history."
  },
  {
    id: 6,
    brand: "Ferrari",
    model: "Roma Spider",
    year: 2024,
    price: 315000,
    category: "Grand Tourer",
    location: "Milan, Italy",
    mileage: "840 km",
    engine: "3.9L Twin-Turbo V8 (612 hp)",
    transmission: "8-Speed F1 DCT",
    image: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80",
    description: "Grigio Titanio metallic over Cuoio heritage leather with tailored fabric soft-top and passenger display."
  },
  {
    id: 7,
    brand: "Mercedes-AMG",
    model: "G63 4MATIC",
    year: 2023,
    price: 238900,
    category: "SUV",
    location: "Richmond, BC",
    mileage: "11,500 km",
    engine: "4.0L Handcrafted Biturbo V8 (577 hp)",
    transmission: "AMG SPEEDSHIFT TCT 9G",
    image: "images/amg_g63.jpg",
    description: "Night Black Magno G63 with AMG Night Package, forged wheels, Burmester audio, and carbon trim."
  },
  {
    id: 8,
    brand: "BMW",
    model: "M4 Competition xDrive",
    year: 2024,
    price: 98500,
    category: "Coupe",
    location: "Richmond, BC",
    mileage: "8,900 km",
    engine: "3.0L BMW M TwinPower Turbo Inline-6 (503 hp)",
    transmission: "8-Speed M Steptronic",
    image: "images/bmw_m4.jpg",
    description: "M Carbon Exterior Package, M Carbon bucket seats, premium audio, and adaptive LED headlamps."
  },
  {
    id: 9,
    brand: "Audi",
    model: "RS7 Sportback 4.0T",
    year: 2023,
    price: 142000,
    category: "Coupe",
    location: "Richmond, BC",
    mileage: "14,200 km",
    engine: "4.0L Twin-Turbo V8 MHEV (591 hp)",
    transmission: "8-Speed Tiptronic",
    image: "images/audi_rs7.jpg",
    description: "Dynamic package, ceramic brakes, advanced 3D audio, night vision, and Carbon Optic Package."
  }
];

const carGrid = document.getElementById("carGrid");
const listingCount = document.getElementById("listingCount");
const brandFilter = document.getElementById("brandFilter");
const categoryFilter = document.getElementById("categoryFilter");
const priceFilter = document.getElementById("priceFilter");
const sortFilter = document.getElementById("sortFilter");

function formatPrice(num) {
  return "$" + num.toLocaleString("en-US");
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
  const brand = brandFilter.value;
  const category = categoryFilter.value;
  const maxPrice = priceFilter.value;
  const sort = sortFilter.value;

  let filtered = cars.filter((car) => {
    const matchBrand = brand === "all" || car.brand === brand;
    const matchCategory = category === "all" || car.category === category;
    const matchPrice = maxPrice === "all" || car.price <= Number(maxPrice);
    return matchBrand && matchCategory && matchPrice;
  });

  if (sort === "price-desc") filtered.sort((a, b) => b.price - a.price);
  if (sort === "price-asc") filtered.sort((a, b) => a.price - b.price);
  if (sort === "year-desc") filtered.sort((a, b) => b.year - a.year);

  const showing = typeof t === "function" ? t("home.showing", "Showing") : "Showing";
  const vehicle = typeof t === "function" ? t("home.vehicle", "vehicle") : "vehicle";
  const vehicles = typeof t === "function" ? t("home.vehicles", "vehicles") : "vehicles";
  listingCount.textContent = `${showing} ${filtered.length} ${filtered.length === 1 ? vehicle : vehicles}`;

  carGrid.innerHTML = filtered.map((car) => `
    <article class="car-card" onclick="openCarModal(${car.id})" tabindex="0"
      onkeydown="if(event.key === 'Enter') openCarModal(${car.id})">
      <div class="car-image-wrap">
        <img src="${car.image}" alt="${car.year} ${car.brand} ${car.model}" loading="lazy" />
      </div>
      <div class="car-info">
        <div class="car-price">${formatPrice(car.price)}</div>
        <h3 class="car-title">${car.year} ${car.brand} ${car.model}</h3>
        <div class="car-meta">${car.location} &bull; ${car.mileage} &bull; ${translateCategory(car.category)}</div>
        <button class="save-car-button" type="button" data-save-car="${car.id}" data-car-title="${car.year} ${car.brand} ${car.model}" aria-pressed="false" aria-label="Save ${car.year} ${car.brand} ${car.model}">
          <span class="save-car-icon" aria-hidden="true">☆</span><span class="save-car-label">Save vehicle</span>
        </button>
      </div>
    </article>
  `).join("");
}

function openCarModal(id) {
  const car = cars.find((item) => item.id === id);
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
    <img class="modal-hero-img" src="${car.image}" alt="${car.brand} ${car.model}" />
    <div class="car-price">${formatPrice(car.price)}</div>
    <h2 class="car-title" style="font-size: 1.9rem;">${car.year} ${car.brand} ${car.model}</h2>
    <p class="car-meta">${car.location}</p>
    <div class="specs-grid">
      <div class="spec-item"><span>${mileageLabel}</span><strong>${car.mileage}</strong></div>
      <div class="spec-item"><span>${powertrainLabel}</span><strong>${car.engine}</strong></div>
      <div class="spec-item"><span>${transmissionLabel}</span><strong>${car.transmission}</strong></div>
      <div class="spec-item"><span>${classLabel}</span><strong>${translateCategory(car.category)}</strong></div>
    </div>
    <p style="margin-bottom: 20px; color: #333;">${car.description}</p>
    <hr style="border: none; border-top: 1px solid #e5e5e2; margin: 20px 0;" />
    <h3 style="font-family: var(--serif); font-size: 1.4rem;">${modalTitle}</h3>
    <form class="inquiry-form" onsubmit="handleInquiry(event, '${car.year} ${car.brand} ${car.model}')">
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

if (carGrid && listingCount && brandFilter && categoryFilter && priceFilter && sortFilter) {
  [brandFilter, categoryFilter, priceFilter, sortFilter].forEach((element) => {
    element.addEventListener("change", renderCars);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });

  window.addEventListener("abcdLanguageChanged", renderCars);
  renderCars();
}

window.addEventListener("scroll", () => {
  document.querySelector(".navbar").classList.toggle("scrolled", window.scrollY > 80);
}, { passive: true });

const sellForm = document.getElementById("home-sell-form");
if (sellForm) {
  sellForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(sellForm);
    const details = [
      `Vehicle: ${formData.get("year")} ${formData.get("make")} ${formData.get("model")}`,
      `Mileage: ${formData.get("mileage")} km`,
      `Name: ${formData.get("name")}`,
      `Phone: ${formData.get("phone")}`,
      `Email: ${formData.get("email")}`
    ].join("\n");
    const subject = encodeURIComponent("Private vehicle valuation request");
    const body = encodeURIComponent(details);
    window.location.href = `mailto:alexanderahmed1255@gmail.com?subject=${subject}&body=${body}`;
  });
}
