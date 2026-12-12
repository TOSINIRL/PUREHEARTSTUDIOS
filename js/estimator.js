document.addEventListener("DOMContentLoaded", () => {
  const estimatorSection = document.getElementById("price-estimator");
  if (!estimatorSection) return;

  // Edit your exact CAD prices & hours here anytime
  const SERVICES = {
    "Loc Retwist": {
      price: 95,
      hours: "2 – 2.5 hrs",
      matchText: "Loc Retwist",
    },
    "Starter Locs": {
      price: 130,
      hours: "3 – 4 hrs",
      matchText: "Starter Locs",
    },
    "Single Braids": {
      price: 140,
      hours: "3.5 – 4.5 hrs",
      matchText: "Single Braids",
    },
    "Straight Back Cornrows": {
      price: 65,
      hours: "1 – 1.5 hrs",
      matchText: "Straight Back Cornrows",
    },
    "Cornrows with Design": {
      price: 85,
      hours: "1.5 – 2 hrs",
      matchText: "Cornrows with Design",
    },
    Twists: { price: 120, hours: "3 – 4 hrs", matchText: "Twists" },
    "Short Braids": {
      price: 150,
      hours: "3.5 – 4.5 hrs",
      matchText: "Short Braids",
    },
    "Medium Braids": {
      price: 185,
      hours: "4.5 – 5.5 hrs",
      matchText: "Medium Braids",
    },
    "Long Braids": { price: 220, hours: "6 – 7 hrs", matchText: "Long Braids" },
  };

  let selectedService = "Loc Retwist";
  let selectedAddons = new Map();

  const stylePills = document.querySelectorAll(
    '.est-pill[data-type="service"]',
  );
  const addonPills = document.querySelectorAll('.est-pill[data-type="addon"]');

  function updateSummary() {
    const base = SERVICES[selectedService] || {
      price: 100,
      hours: "2 – 3 hrs",
    };
    let total = base.price;
    let addonNames = [];

    selectedAddons.forEach((cost, name) => {
      total += cost;
      addonNames.push(`${name} (+$${cost})`);
    });

    document.getElementById("est-selected-name").textContent = selectedService;
    document.getElementById("est-total-price").textContent = `$${total} CAD`;
    document.getElementById("est-total-time").textContent = base.hours;

    const breakdownEl = document.getElementById("est-breakdown");
    breakdownEl.textContent =
      addonNames.length > 0
        ? `Includes base ${selectedService} ($${base.price}) + ${addonNames.join(", ")}.`
        : `Base ${selectedService} estimate. Tap any add-on on the left to customize.`;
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
