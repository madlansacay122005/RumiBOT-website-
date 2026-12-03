(function () {
  "use strict";

  const app = window.RumiBot;
  const list = document.querySelector("[data-inventory-list]");
  if (!list) return;

  const searchInput = document.querySelector("[data-search]");
  const categoryFilter = document.querySelector("[data-category-filter]");
  const statusFilter = document.querySelector("[data-status-filter]");
  const emptyState = document.querySelector("[data-inventory-empty]");
  const dialog = document.querySelector("[data-edit-dialog]");
  const detailDialog = document.querySelector("[data-detail-dialog]");
  const editForm = document.querySelector("[data-edit-form]");
  const editError = document.querySelector("[data-edit-error]");
  let detailItemId = null;

  function safeMaterials() {
    try {
      return app.getMaterials();
    } catch (error) {
      console.error("RumiBOT could not read inventory.", error);
      app.toast("Could not load your inventory. Check browser storage and refresh.", "error");
      return [];
    }
  }

  function filteredMaterials(materials) {
    const query = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;
    const status = statusFilter.value;
    return materials.filter(function (item) {
      const searchable = [item.name, item.category, item.condition, item.suggestion, item.description].join(" ").toLowerCase();
      return (!query || searchable.includes(query)) && (!category || item.category === category) && (!status || item.status === status);
    });
  }

  function render() {
    const materials = safeMaterials();
    const filtered = filteredMaterials(materials);
    const ready = materials.reduce(function (sum, material) {
      return sum + (material.status === "Reusable" ? Number(material.quantity) || 0 : 0);
    }, 0);
    document.querySelector("[data-inventory-total]").textContent = String(materials.length);
    document.querySelector("[data-inventory-ready]").textContent = String(ready);
    document.querySelector("[data-filtered-count]").textContent = String(filtered.length);
    emptyState.hidden = filtered.length !== 0;
    if (!filtered.length && materials.length) {
      emptyState.classList.add("filtered-empty");
      document.querySelector("[data-empty-title]").textContent = "No matches this time.";
      document.querySelector("[data-empty-description]").textContent = "Try another search or clear a filter to see more materials.";
      emptyState.querySelector("a").hidden = true;
    } else {
      emptyState.classList.remove("filtered-empty");
      document.querySelector("[data-empty-title]").textContent = "Your shelf is waiting.";
      document.querySelector("[data-empty-description]").textContent = "Save a material after identifying it, and it’ll feel right at home here.";
      emptyState.querySelector("a").hidden = false;
    }
    list.innerHTML = filtered.length ? '<div class="inventory-header" aria-hidden="true"><span>MATERIAL</span><span>CATEGORY</span><span>QTY</span><span>CONDITION</span><span>REUSABILITY</span><span></span></div>' + filtered.map(renderRow).join("") : "";
  }

  function renderRow(item) {
    const name = app.escapeHtml(item.name);
    const category = app.escapeHtml(item.category);
    const safeId = app.escapeHtml(item.id);
    return '<div class="inventory-row" data-material-row="' + safeId + '">' +
      '<div class="inventory-name"><span class="material-icon ' + app.categoryClass(item.category) + '">' + app.escapeHtml(app.categoryIcon(item.category)) + '</span><span><b>' + name + '</b><small>Added ' + app.escapeHtml(app.formatDate(item.dateAdded, { month: "short", day: "numeric" })) + '</small></span></div>' +
      '<span class="inventory-cell">' + category + '</span><span class="inventory-cell">' + app.escapeHtml(item.quantity) + '</span><span class="inventory-cell" title="' + app.escapeHtml(item.condition) + '">' + app.escapeHtml(item.condition) + '</span>' +
      '<span class="inventory-cell"><span class="status-badge ' + app.statusClass(item.status) + '">' + app.escapeHtml(item.status) + '</span></span>' +
      '<span class="row-actions"><button class="icon-button" type="button" data-action="details" data-id="' + safeId + '" aria-label="View ' + name + ' details" title="View details">↗</button><button class="icon-button" type="button" data-action="edit" data-id="' + safeId + '" aria-label="Edit ' + name + '" title="Edit">✎</button><button class="icon-button danger" type="button" data-action="delete" data-id="' + safeId + '" aria-label="Delete ' + name + '" title="Delete">×</button></span></div>';
  }

  function findById(id) {
    return safeMaterials().find(function (material) { return material.id === id; });
  }

  function openEdit(id) {
    const item = id ? findById(id) : null;
    editForm.reset();
    editError.hidden = true;
    document.querySelector("[data-dialog-title]").textContent = "Edit material";
    editForm.elements.id.value = item ? item.id : "";
    editForm.elements.name.value = item ? item.name : "";
    editForm.elements.category.value = item ? item.category : "Other";
    editForm.elements.quantity.value = item ? item.quantity : 1;
    editForm.elements.condition.value = item ? item.condition : "";
    editForm.elements.status.value = item ? item.status : "Reusable";
    editForm.elements.suggestion.value = item ? item.suggestion : "";
    dialog.showModal();
  }

  function openDetails(id) {
    const item = findById(id);
    if (!item) return;
    detailItemId = item.id;
    document.querySelector("[data-detail-name]").textContent = item.name;
    document.querySelector("[data-detail-content]").innerHTML =
      '<div class="detail-content-grid">' +
      detailInfo("CATEGORY", item.category) + detailInfo("QUANTITY", String(item.quantity)) +
      detailInfo("CONDITION", item.condition) + detailInfo("REUSABILITY", item.status) +
      detailInfo("DATE ADDED", app.formatDate(item.dateAdded)) +
      '</div><div class="detail-suggestion"><span>SUGGESTED NEXT USE</span><p>' + app.escapeHtml(item.suggestion || "No suggestion saved yet.") + "</p></div>";
    detailDialog.showModal();
  }

  function detailInfo(label, value) {
    return '<div class="detail-info"><span>' + app.escapeHtml(label) + '</span><b>' + app.escapeHtml(value) + "</b></div>";
  }

  function deleteMaterial(id) {
    const item = findById(id);
    if (!item) return;
    if (!window.confirm('Delete "' + item.name + '" from your inventory? This cannot be undone.')) return;
    try {
      app.saveMaterials(safeMaterials().filter(function (material) { return material.id !== id; }));
      app.toast("Material removed from your inventory.");
    } catch (error) {
      console.error("RumiBOT could not delete an inventory item.", error);
      app.toast("Could not delete this material. Check browser storage and try again.", "error");
    }
  }

  list.addEventListener("click", function (event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const id = button.getAttribute("data-id");
    if (button.dataset.action === "details") openDetails(id);
    if (button.dataset.action === "edit") openEdit(id);
    if (button.dataset.action === "delete") deleteMaterial(id);
  });
  [searchInput, categoryFilter, statusFilter].forEach(function (control) {
    control.addEventListener("input", render);
    control.addEventListener("change", render);
  });
  editForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const values = new FormData(editForm);
    const name = String(values.get("name") || "").trim();
    const category = String(values.get("category") || "");
    const quantity = Number(values.get("quantity"));
    const condition = String(values.get("condition") || "").trim();
    const status = String(values.get("status") || "");
    const suggestion = String(values.get("suggestion") || "").trim();
    if (!name || !condition || !suggestion || !app.categories.includes(category) || !app.statuses.includes(status) || !Number.isInteger(quantity) || quantity < 1 || quantity > 9999) {
      editError.textContent = "Please complete every field with a valid quantity from 1 to 9,999.";
      editError.hidden = false;
      return;
    }
    try {
      const existing = safeMaterials();
      const id = String(values.get("id") || "");
      const index = existing.findIndex(function (material) { return material.id === id; });
      if (index < 0) throw new Error("This material is no longer in your inventory.");
      existing[index] = Object.assign({}, existing[index], {
        name: name,
        category: category,
        quantity: quantity,
        condition: condition,
        status: status,
        suggestion: suggestion
      });
      app.saveMaterials(existing);
      dialog.close();
      app.toast("Material details updated.");
    } catch (error) {
      console.error("RumiBOT could not update an inventory item.", error);
      editError.textContent = error.message || "Could not save these changes. Check browser storage and try again.";
      editError.hidden = false;
    }
  });
  document.querySelector("[data-dialog-close]").addEventListener("click", function () { dialog.close(); });
  document.querySelector("[data-dialog-cancel]").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });
  document.querySelectorAll("[data-detail-close]").forEach(function (button) {
    button.addEventListener("click", function () { detailDialog.close(); });
  });
  detailDialog.addEventListener("click", function (event) {
    if (event.target === detailDialog) detailDialog.close();
  });
  document.querySelector("[data-detail-edit]").addEventListener("click", function () {
    const id = detailItemId;
    detailDialog.close();
    openEdit(id);
  });

  document.addEventListener("DOMContentLoaded", render);
  window.addEventListener("rumibot:inventory-updated", render);
}());
