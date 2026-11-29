(() => {
  const vehicles = window.ABCD_CARS;
  const ticker = document.getElementById("home-price-ticker");
  const updatedTime = document.getElementById("market-updated-time");

  if (!Array.isArray(vehicles) || vehicles.length === 0 || !ticker || !updatedTime) {
    console.error("Home market snapshot could not load the current vehicle inventory.");
    return;
  }

  const formatPrice = price => "$" + Number(price).toLocaleString("en-US");
  const prices = vehicles.map(vehicle => Number(vehicle.price)).filter(Number.isFinite).sort((a, b) => a - b);
  const languageLocales = { en: "en-CA", zh: "zh-CN", fr: "fr-CA", hi: "hi-IN", pa: "pa-IN" };

  function renderSnapshot() {
    const language = window.currentABCDLang || "en";
    const locale = languageLocales[language] || languageLocales.en;
    const average = Math.round(prices.reduce((total, price) => total + price, 0) / prices.length);

    document.getElementById("market-listing-count").textContent = vehicles.length.toLocaleString(locale);
    document.getElementById("market-entry-price").textContent = formatPrice(prices[0]);
    document.getElementById("market-top-price").textContent = formatPrice(prices[prices.length - 1]);
    document.getElementById("market-average-price").textContent = formatPrice(average);

    const now = new Date();
    updatedTime.dateTime = now.toISOString();
    updatedTime.textContent = now.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

    ticker.replaceChildren();
    vehicles.forEach(vehicle => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const price = document.createElement("strong");
      name.textContent = `${vehicle.year} ${vehicle.brand} ${vehicle.model}`;
      price.textContent = formatPrice(vehicle.price);
      item.append(name, price);
      ticker.append(item);
    });
  }

  renderSnapshot();
  window.addEventListener("abcdLanguageChanged", renderSnapshot);
})();
