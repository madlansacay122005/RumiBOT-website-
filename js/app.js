(function () {
  "use strict";

  const STORAGE_KEY = "rumibot.inventory.v1";
  const CATEGORIES = ["Paper", "Cardboard", "Plastic", "Notebooks", "School Supplies", "Other"];
  const STATUSES = ["Reusable", "Needs Improvement", "Not Reusable"];
  const sampleMaterials = [
    { id: "sample-paper-1", name: "Single-sided worksheets", category: "Paper", quantity: 12, condition: "Clean, blank on one side", status: "Reusable", suggestion: "Keep for scratch notes and quick sketches", dateAdded: daysAgo(1), description: "Clean worksheets, blank on one side." },
    { id: "sample-notebook-1", name: "Partly used notebook", category: "Notebooks", quantity: 1, condition: "Good, several pages left", status: "Reusable", suggestion: "Use remaining pages for a new subject", dateAdded: daysAgo(2), description: "A partly used notebook with clean pages left." },
    { id: "sample-cardboard-1", name: "Small cardboard box", category: "Cardboard", quantity: 2, condition: "Sturdy, lightly worn", status: "Needs Improvement", suggestion: "Flatten and decorate as a desk organizer", dateAdded: daysAgo(3), description: "A sturdy cardboard box, a little dusty." },
    { id: "sample-folder-1", name: "Plastic document folder", category: "Plastic", quantity: 1, condition: "Good, slightly marked", status: "Reusable", suggestion: "Sort handouts or store loose papers", dateAdded: daysAgo(5), description: "A reusable plastic folder with a small mark." }
  ];

  function daysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function toast(message, type) {
    const region = document.querySelector(".toast-region");
    if (!region) return;
    const item = document.createElement("div");
    item.className = "toast" + (type === "error" ? " error" : "");
    item.setAttribute("role", type === "error" ? "alert" : "status");
    item.innerHTML = '<span class="toast-icon" aria-hidden="true">' + (type === "error" ? "!" : "✓") + "</span><span>" + escapeHtml(message) + "</span>";
    region.appendChild(item);
    window.setTimeout(function () {
      item.classList.add("toast-leaving");
      window.setTimeout(function () { item.remove(); }, 250);
    }, 3500);
  }

  function readMaterials() {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const materials = JSON.parse(raw);
    if (!Array.isArray(materials)) throw new Error("Saved inventory has an unexpected format.");
    return materials;
  }

  function getMaterials() {
    const materials = readMaterials();
    if (materials === null) {
      saveMaterials(sampleMaterials);
      return sampleMaterials.slice();
    }
    return materials;
  }

  function saveMaterials(materials) {
    if (!Array.isArray(materials)) throw new TypeError("Inventory must be a list of materials.");
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(materials));
    window.dispatchEvent(new CustomEvent("rumibot:inventory-updated"));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "material-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function formatDate(value, options) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return new Intl.DateTimeFormat(undefined, options || { month: "short", day: "numeric", year: "numeric" }).format(date);
  }

  function categoryIcon(category) {
    return {
      Paper: "▧",
      Cardboard: "▱",
      Plastic: "◇",
      Notebooks: "▤",
      "School Supplies": "✎",
      Other: "✳"
    }[category] || "✳";
  }

  function categoryClass(category) {
    return {
      Paper: "paper",
      Cardboard: "cardboard",
      Plastic: "plastic",
      Notebooks: "notebook",
      "School Supplies": "supplies"
    }[category] || "other";
  }

  function statusClass(status) {
    if (status === "Reusable") return "status-reusable";
    if (status === "Needs Improvement") return "status-improve";
    return "status-not-reusable";
  }

  function setToday() {
    document.querySelectorAll("[data-today]").forEach(function (element) {
      element.textContent = formatDate(new Date(), { weekday: "short", month: "short", day: "numeric" });
    });
  }

  function setupNavigation() {
    const toggle = document.querySelector(".app-menu-toggle");
    const sidebar = document.querySelector(".sidebar");
    const overlay = document.querySelector("[data-sidebar-close]");
    function close() {
      if (sidebar) sidebar.classList.remove("is-open");
      if (overlay) overlay.classList.remove("is-visible");
      if (toggle) {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
      }
    }
    if (toggle && sidebar) {
      toggle.addEventListener("click", function () {
        const opening = !sidebar.classList.contains("is-open");
        sidebar.classList.toggle("is-open", opening);
        if (overlay) overlay.classList.toggle("is-visible", opening);
        toggle.setAttribute("aria-expanded", String(opening));
        toggle.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
      });
    }
    if (overlay) overlay.addEventListener("click", close);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });

    const landingToggle = document.querySelector(".landing-menu-toggle");
    const landingLinks = document.querySelector(".landing-links");
    if (landingToggle && landingLinks) {
      landingToggle.addEventListener("click", function () {
        const opening = !landingLinks.classList.contains("is-open");
        landingLinks.classList.toggle("is-open", opening);
        landingToggle.setAttribute("aria-expanded", String(opening));
        landingToggle.setAttribute("aria-label", opening ? "Close navigation" : "Open navigation");
      });
      landingLinks.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
          landingLinks.classList.remove("is-open");
          landingToggle.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  function initializeStorage() {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === null) saveMaterials(sampleMaterials);
    } catch (error) {
      console.error("RumiBOT could not initialize browser storage.", error);
      toast("Browser storage is unavailable. Inventory changes may not be saved.", "error");
    }
  }

  window.RumiBotConfig = window.RumiBotConfig || {
    // Set this to a same-origin, authenticated server proxy that accepts the JSON request described in identify.js.
    identifyEndpoint: ""
  };
  window.RumiBot = {
    categories: CATEGORIES,
    statuses: STATUSES,
    escapeHtml: escapeHtml,
    toast: toast,
    getMaterials: getMaterials,
    saveMaterials: saveMaterials,
    createId: createId,
    formatDate: formatDate,
    categoryIcon: categoryIcon,
    categoryClass: categoryClass,
    statusClass: statusClass
  };

  document.addEventListener("DOMContentLoaded", function () {
    setToday();
    setupNavigation();
    initializeStorage();
  });
}());
