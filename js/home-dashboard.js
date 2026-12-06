(() => {
  const vehicles = window.ABCD_CARS;
  const ticker = document.getElementById("home-price-ticker");
  const updatedTime = document.getElementById("market-updated-time");

  if (!Array.isArray(vehicles) || !ticker || !updatedTime) {
    console.error("Home market snapshot could not load the approved vehicle inventory.");
    return;
  }

  const formatPrice = (price, currency = "USD") => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(Number(price));
  const languageLocales = { en: "en-CA", zh: "zh-CN", fr: "fr-CA", hi: "hi-IN", pa: "pa-IN" };

  function renderSnapshot() {
    const language = window.currentABCDLang || "en";
    const locale = languageLocales[language] || languageLocales.en;
    const currencies = new Set(vehicles.map(vehicle => vehicle.currency || "USD"));
    const currency = currencies.size === 1 ? currencies.values().next().value : "USD";
    const prices = currencies.size === 1
      ? vehicles.map(vehicle => Number(vehicle.price)).filter(Number.isFinite).sort((a, b) => a - b)
      : [];
    const average = Math.round(prices.reduce((total, price) => total + price, 0) / prices.length);

    document.getElementById("market-listing-count").textContent = vehicles.length.toLocaleString(locale);
    document.getElementById("market-entry-price").textContent = prices.length ? formatPrice(prices[0], currency) : "—";
    document.getElementById("market-top-price").textContent = prices.length ? formatPrice(prices[prices.length - 1], currency) : "—";
    document.getElementById("market-average-price").textContent = prices.length ? formatPrice(average, currency) : "—";

    const now = new Date();
    updatedTime.dateTime = now.toISOString();
    updatedTime.textContent = vehicles.length
      ? now.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" })
      : "No approved listings yet";

    ticker.replaceChildren();
    vehicles.forEach(vehicle => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const price = document.createElement("strong");
      name.textContent = `${vehicle.year} ${vehicle.brand} ${vehicle.model}`;
      price.textContent = formatPrice(vehicle.price, vehicle.currency);
      item.append(name, price);
      ticker.append(item);
    });
  }

  renderSnapshot();
  window.addEventListener("publishedListingsChanged", renderSnapshot);
  window.addEventListener("abcdLanguageChanged", renderSnapshot);
})();
