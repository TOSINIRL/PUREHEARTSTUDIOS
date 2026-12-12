document.addEventListener("DOMContentLoaded", () => {
  const estimatorSection = document.getElementById("price-estimator");
  if (!estimatorSection) return;

  // Synced directly with Pure Hearted Studioz Price List (CAD)
  const SERVICES = {
    "Loc Retwist": {
      price: 80,
      plus: false,
      hours: "1.5 – 2 hrs",
      matchText: "Loc Retwist",
    },
    "Starter Locs": {
      price: 80,
      plus: false,
      hours: "2.5 – 3.5 hrs",
      matchText: "Starter Locs",
    },
    Twists: { price: 70, plus: false, hours: "2 – 3 hrs", matchText: "Twists" },
    "Single Braids": {
      price: 70,
      plus: true,
      hours: "2.5 – 3.5 hrs",
      matchText: "Single Braids",
    },
    "Straight Back Cornrows": {
      price: 16,
      plus: true,
      hours: "45 – 60 mins",
      matchText: "Straight Back Cornrows",
    },
    "Cornrows with Design": {
      price: 16,
      plus: true,
      hours: "1 – 1.5 hrs",
      matchText: "Cornrows with Design",
    },
    "Short Braids": {
      price: 100,
      plus: true,
      hours: "3 – 4 hrs",
      matchText: "Short Braids",
    },
    "Medium Braids": {
      price: 120,
      plus: true,
      hours: "4 – 5 hrs",
      matchText: "Medium Braids",
    },
    "Long Braids": {
      price: 140,
      plus: true,
      hours: "5 – 6.5 hrs",
      matchText: "Long Braids",
    },
  };

  let selectedService = "Loc Retwist";
  let selectedAddons = new Map();

  const stylePills = document.querySelectorAll(
    '.est-pill[data-type="service"]',
  );
  const addonPills = document.querySelectorAll('.est-pill[data-type="addon"]');

  function updateSummary() {
    const base = SERVICES[selectedService] || {
      price: 80,
      plus: false,
      hours: "2 – 3 hrs",
    };
    let total = base.price;
    let addonNames = [];

    selectedAddons.forEach((cost, name) => {
      total += cost;
      addonNames.push(`${name} (+$${cost})`);
    });

    const plusSign = base.plus ? "+" : "";
    document.getElementById("est-selected-name").textContent = selectedService;
    document.getElementById("est-total-price").textContent =
      `$${total}${plusSign} CAD`;
    document.getElementById("est-total-time").textContent = base.hours;

    const breakdownEl = document.getElementById("est-breakdown");
    breakdownEl.textContent =
      addonNames.length > 0
        ? `Base ${selectedService} ($${base.price}${plusSign}) + ${addonNames.join(", ")}.`
        : `Base ${selectedService} estimate ($${base.price}${plusSign}). Tap any add-on to customize.`;
  }

  stylePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      stylePills.forEach((p) => p.classList.remove("selected"));
      pill.classList.add("selected");
      selectedService = pill.dataset.value;
      updateSummary();
    });
  });

  addonPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const name = pill.dataset.value;
      const cost = Number(pill.dataset.price || 0);

      if (selectedAddons.has(name)) {
        selectedAddons.delete(name);
        pill.classList.remove("selected");
      } else {
        selectedAddons.set(name, cost);
        pill.classList.add("selected");
      }
      updateSummary();
    });
  });

  // Book This Estimate -> Pre-selects Service & Scrolls to Calendar
  const bookBtn = document.getElementById("est-book-btn");
  if (bookBtn) {
    bookBtn.addEventListener("click", () => {
      const bookingSection = document.getElementById("booking");
      const serviceSelect = document.querySelector("#bookingForm select");
      const matchText = SERVICES[selectedService]?.matchText || selectedService;

      if (serviceSelect) {
        for (let option of serviceSelect.options) {
          if (option.text.toLowerCase().includes(matchText.toLowerCase())) {
            serviceSelect.value = option.value;
            break;
          }
        }
      }

      if (bookingSection) {
        bookingSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  updateSummary();
});
