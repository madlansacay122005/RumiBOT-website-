(function () {
  "use strict";

  const app = window.RumiBot;

  function sortNewest(materials) {
    return materials.slice().sort(function (a, b) {
      return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
    });
  }

  function renderRecent(materials) {
    const list = document.querySelector("[data-recent-list]");
    const empty = document.querySelector("[data-recent-empty]");
    const newest = sortNewest(materials).slice(0, 4);
    if (!list || !empty) return;
    list.innerHTML = newest.map(function (material) {
      return '<div class="recent-item"><span class="material-icon ' + app.categoryClass(material.category) + '">' + app.escapeHtml(app.categoryIcon(material.category)) + '</span><span class="recent-info"><b>' + app.escapeHtml(material.name) + '</b><small>' + app.escapeHtml(material.category) + " · " + app.escapeHtml(app.formatDate(material.dateAdded, { month: "short", day: "numeric" })) + '</small></span><span class="recent-status"><span class="status-badge ' + app.statusClass(material.status) + '">' + app.escapeHtml(material.status) + "</span></span></div>";
    }).join("");
    empty.hidden = newest.length > 0;
  }

  function renderActivity(materials) {
    const list = document.querySelector("[data-activity-list]");
    const empty = document.querySelector("[data-activity-empty]");
    if (!list || !empty) return;
    const newest = sortNewest(materials).slice(0, 3);
    list.innerHTML = newest.map(function (material) {
      return '<div class="activity-item"><span class="activity-marker"></span><div><b>' + app.escapeHtml(material.name) + ' added to your shelf</b><p>' + app.escapeHtml(app.formatDate(material.dateAdded, { month: "short", day: "numeric" })) + " · " + app.escapeHtml(material.quantity) + (Number(material.quantity) === 1 ? " item" : " items") + "</p></div></div>";
    }).join("");
    empty.hidden = newest.length > 0;
  }

  function render() {
    try {
      const materials = app.getMaterials();
      const total = materials.reduce(function (sum, material) { return sum + (Number(material.quantity) || 0); }, 0);
      const reusable = materials.reduce(function (sum, material) {
        return sum + (material.status === "Reusable" ? Number(material.quantity) || 0 : 0);
      }, 0);
      const review = materials.reduce(function (sum, material) {
        return sum + (material.status === "Needs Improvement" ? Number(material.quantity) || 0 : 0);
      }, 0);
      document.querySelector("[data-stat-total]").textContent = String(total);
      document.querySelector("[data-stat-reusable]").textContent = String(reusable);
      document.querySelector("[data-stat-review]").textContent = String(review);
      renderRecent(materials);
      renderActivity(materials);
    } catch (error) {
      console.error("RumiBOT could not load the dashboard inventory.", error);
      app.toast("Could not load your inventory. Please check browser storage.", "error");
    }
  }

  document.addEventListener("DOMContentLoaded", render);
  window.addEventListener("rumibot:inventory-updated", render);
}());
