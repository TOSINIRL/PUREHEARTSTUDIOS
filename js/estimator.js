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
  // Unlock Sticky Mobile Button Only After Confirming Booking
  const bookingForm = document.getElementById("bookingForm");
  const stickyBar = document.getElementById("mobile-sticky-bar");
  const stickyBtn = document.getElementById("mobile-sticky-btn");
  const stickyTitle = document.getElementById("sticky-bar-title");
  const stickySubtitle = document.getElementById("sticky-bar-subtitle");

  function revealConfirmedBar(details) {
    if (!stickyBar || !stickyBtn) return;
    stickyBar.classList.remove("is-hidden");
    stickyBar.classList.add("is-revealed");

    stickyBtn.disabled = false;
    stickyBtn.classList.remove("is-locked");
    stickyBtn.classList.add("is-unlocked");
    stickyBtn.textContent = "View Booking ✓";

    if (stickyTitle)
      stickyTitle.textContent = `Confirmed: ${details.chosenService}`;
    if (stickySubtitle)
      stickySubtitle.textContent = `${details.dateText} • Tap to view details`;
  }

  const savedBooking = sessionStorage.getItem("phs_confirmed_booking");
  if (savedBooking) {
    try {
      revealConfirmedBar(JSON.parse(savedBooking));
    } catch (e) {}
  }

  if (bookingForm && stickyBtn) {
    bookingForm.addEventListener("submit", () => {
      const dateText =
        document
          .querySelector(
            '#bookingModal [id*="date"], #bookingModal .selected-date',
          )
          ?.textContent?.trim() || "Your Selected Date";
      const serviceSelect = bookingForm.querySelector("select");
      const chosenService = serviceSelect
        ? serviceSelect.options[serviceSelect.selectedIndex]?.text
        : "Appointment";

      const details = { dateText, chosenService };
      sessionStorage.setItem("phs_confirmed_booking", JSON.stringify(details));
      revealConfirmedBar(details);
    });

    stickyBtn.addEventListener("click", () => {
      if (stickyBtn.disabled) return;
      const confirmSection = document.querySelector(
        ".appointment-confirmation, #prep-policies",
      );
      if (confirmSection) {
        confirmSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
  // Filterable Client Lookbook
  const filterBtns = document.querySelectorAll(".lookbook-filter-btn");
  const lookbookCards = document.querySelectorAll(".lookbook-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;

      lookbookCards.forEach((card) => {
        if (filter === "all" || card.dataset.category === filter) {
          card.classList.remove("is-filtered-out");
        } else {
          card.classList.add("is-filtered-out");
        }
      });
    });
  });

  // 1-Click Copy Studio Email
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const studioEmailEl = document.getElementById("studio-email-text");

  if (copyEmailBtn && studioEmailEl) {
    copyEmailBtn.addEventListener("click", () => {
      navigator.clipboard
        .writeText(studioEmailEl.textContent.trim())
        .then(() => {
          const original = copyEmailBtn.textContent;
          copyEmailBtn.textContent = "Copied! ✓";
          setTimeout(() => {
            copyEmailBtn.textContent = original;
          }, 2000);
        });
    });
  }
});
