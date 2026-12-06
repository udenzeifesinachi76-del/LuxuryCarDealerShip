import { getFirebaseServices } from "./firebase-client.js";

const notice = document.getElementById("inventory-feed-notice");

function validImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function normalizeVehicle(snapshot) {
  const vehicle = snapshot.data();
  const price = Number(vehicle.askingPrice);
  const year = Number(vehicle.year);
  const mileage = Number(vehicle.mileage);
  const currencies = ["EUR", "USD", "GBP", "SEK"];
  const categories = ["Hypercar", "Supercar", "Grand Tourer", "Ultra-Luxury", "SUV", "Coupe"];
  if (
    typeof vehicle.make !== "string"
    || vehicle.make.length === 0
    || typeof vehicle.model !== "string"
    || vehicle.model.length === 0
    || !Number.isInteger(year)
    || !Number.isInteger(price)
    || price <= 0
    || !Number.isInteger(mileage)
    || mileage < 0
    || !currencies.includes(vehicle.currency)
    || !categories.includes(vehicle.category)
  ) return null;

  const photos = Array.isArray(vehicle.photoUrls)
    ? vehicle.photoUrls.map(validImageUrl).filter(Boolean)
    : [];
  return {
    id: snapshot.id,
    listingId: snapshot.id,
    brand: vehicle.make,
    model: vehicle.model,
    year,
    price,
    currency: vehicle.currency,
    category: vehicle.category,
    location: vehicle.location,
    mileage: `${mileage.toLocaleString()} km`,
    engine: "Contact us for details",
    transmission: "Contact us for details",
    image: photos[0] || "images/vehicle-image-placeholder.svg",
    description: vehicle.description
  };
}

async function watchPublicInventory() {
  try {
    const { db, firestoreSdk } = await getFirebaseServices();
    firestoreSdk.onSnapshot(
      firestoreSdk.query(
        firestoreSdk.collection(db, "vehicles"),
        firestoreSdk.where("status", "==", "available")
      ),
      (snapshot) => {
        const vehicles = snapshot.docs
          .map(normalizeVehicle)
          .filter(Boolean);
        window.ABCD_CARS.splice(0, window.ABCD_CARS.length, ...vehicles);
        if (notice) {
          notice.textContent = "";
          notice.hidden = true;
        }
        window.dispatchEvent(new Event("publishedListingsChanged"));
      },
      (error) => {
        console.error("Could not load approved public inventory.", error);
        if (notice) {
          notice.textContent = "Approved inventory is temporarily unavailable.";
          notice.hidden = false;
        }
      }
    );
  } catch (error) {
    console.error("Could not connect to approved public inventory.", error);
    if (notice) {
      notice.textContent = "Approved inventory is temporarily unavailable.";
      notice.hidden = false;
    }
  }
}

watchPublicInventory();
