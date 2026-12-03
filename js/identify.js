(function () {
  "use strict";

  const app = window.RumiBot;
  const form = document.querySelector("#identify-form");
  if (!form) return;

  const imageInput = document.querySelector("#material-image");
  const uploadZone = document.querySelector("#upload-zone");
  const previewWrap = document.querySelector("[data-upload-preview]");
  const previewImage = document.querySelector("[data-preview-image]");
  const uploadTitle = document.querySelector("[data-upload-title]");
  const uploadSubtitle = document.querySelector("[data-upload-subtitle]");
  const removeImageButton = document.querySelector("[data-remove-image]");
  const descriptionInput = document.querySelector("#material-description");
  const categoryInput = document.querySelector("#material-category");
  const quantityInput = document.querySelector("#material-quantity");
  const submitButton = document.querySelector("[data-identify-submit]");
  const errorBox = document.querySelector("[data-identify-error]");
  const resultSection = document.querySelector("[data-result-section]");
  const result = {};
  let selectedFile = null;
  let previewUrl = "";
  let currentResult = null;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  }

  function setSelectedFile(file) {
    showError("");
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      showError("Please choose an image file (JPG, PNG, or WEBP).");
      imageInput.value = "";
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showError("That image is larger than 8 MB. Choose a smaller image and try again.");
      imageInput.value = "";
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    selectedFile = file;
    previewUrl = URL.createObjectURL(file);
    previewImage.src = previewUrl;
    previewWrap.hidden = false;
    uploadTitle.textContent = file.name;
    uploadSubtitle.textContent = "Image ready · " + formatSize(file.size);
    removeImageButton.hidden = false;
    uploadZone.classList.add("has-image");
  }

  function formatSize(bytes) {
    return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  function removeImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
    selectedFile = null;
    imageInput.value = "";
    previewImage.removeAttribute("src");
    previewWrap.hidden = true;
    uploadTitle.innerHTML = 'Drop an image here, or <u>browse</u>';
    uploadSubtitle.textContent = "JPG, PNG or WEBP · up to 8 MB";
    removeImageButton.hidden = true;
    uploadZone.classList.remove("has-image");
  }

  function normalizeName(description, category) {
    const cleaned = description.trim().replace(/[.!?].*$/, "").replace(/\s+/g, " ");
    const words = cleaned.split(" ").slice(0, 7).join(" ");
    const name = words || category + " material";
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  function demoAssessment(description, category, quantity) {
    const lower = description.toLowerCase();
    const unsafe = /\b(moldy|mouldy|mold|mould|contaminated|soaked|rotten|unsafe|heavily torn|falling apart|unusable)\b/.test(lower);
    const needsCare = /\b(dirty|dusty|torn|wet|wrinkled|broken|damaged|loose|stained|faded)\b/.test(lower) ||
      /\b(needs? (cleaning|repair|fixing)|requires? (cleaning|repair))\b/.test(lower);
    const status = unsafe ? "Not Reusable" : needsCare ? "Needs Improvement" : "Reusable";
    const condition = unsafe
      ? "Not suitable for safe reuse in its current condition"
      : needsCare
        ? "Could use a little cleaning, repair, or attention"
        : "Appears ready for another use, based on your description";
    const explanation = unsafe
      ? "Your description mentions a condition that may make this item unsafe or unsuitable to reuse. Follow your school's recycling or disposal guidance."
      : needsCare
        ? "Based on your description, this item may have another life after a little care. Check it is clean and safe before reusing."
        : "Based on your description, this item sounds useful for another purpose. Give it a quick check before putting it back to work.";
    return {
      name: normalizeName(description, category),
      category: category,
      quantity: quantity,
      description: description,
      status: status,
      condition: condition,
      explanation: explanation,
      suggestions: suggestionsFor(category, status),
      assessment: "Description-based demo",
      source: "Demo result · description-based, not image analysis"
    };
  }

  function suggestionsFor(category, status) {
    const entries = {
      Paper: [
        ["Scratch paper", "Use the blank side for notes, practice, or quick sketches.", "Easy", "▧"],
        ["Paper crafts", "Turn clean sheets into bookmarks or a small paper project.", "Easy", "✂"],
        ["Planning pad", "Collect sheets for lists, ideas, and working things out.", "Easy", "✎"]
      ],
      Cardboard: [
        ["Desk organizer", "Fold or decorate a clean box to hold school supplies.", "Easy", "▱"],
        ["Project materials", "Save flat pieces for models, signs, or class projects.", "Easy", "✂"],
        ["Drawer dividers", "Cut clean cardboard into simple storage dividers.", "Medium", "▤"]
      ],
      Plastic: [
        ["Document organizer", "Use a clean folder to keep notes and handouts together.", "Easy", "▤"],
        ["Supply holder", "Repurpose a clean, sturdy container for small supplies.", "Easy", "✎"],
        ["Protect papers", "Keep useful sheets together and protected from spills.", "Easy", "▧"]
      ],
      Notebooks: [
        ["Continue the notebook", "Use the clean remaining pages for another subject.", "Easy", "▤"],
        ["Scratch notebook", "Keep it nearby for practice and quick notes.", "Easy", "✎"],
        ["Idea journal", "Give blank pages a new job for sketches or plans.", "Easy", "✳"]
      ],
      "School Supplies": [
        ["Classroom share shelf", "Offer usable supplies to a classmate who needs them.", "Easy", "↗"],
        ["Repair and reuse", "Clean it up or make a small repair before using again.", "Medium", "✳"],
        ["Creative project", "Use it as a component in a safe classroom project.", "Medium", "✂"]
      ],
      Other: [
        ["Pass it along", "Share a clean, working item with a classmate.", "Easy", "↗"],
        ["Give it a new job", "Consider a useful classroom purpose before discarding.", "Easy", "✳"],
        ["Check local recycling", "Ask a teacher what recycling options are available.", "Easy", "♻"]
      ]
    };
    let selected = entries[category] || entries.Other;
    if (status === "Not Reusable") {
      selected = [["Check with a teacher", "This condition may not be safe for reuse; ask an adult about next steps.", "Easy", "✳"], ["Follow school guidance", "Use your school's recycling or disposal instructions.", "Easy", "♻"]];
    } else if (status === "Needs Improvement") {
      selected = [selected[0], ["Clean or repair first", "Check whether a simple, safe clean-up or repair makes it useful again.", "Medium", "✳"], selected[2]];
    }
    return selected.map(function (idea) {
      return { title: idea[0], description: idea[1], difficulty: idea[2], icon: idea[3] };
    });
  }

  function fileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error("The selected image could not be read.")); };
      reader.readAsDataURL(file);
    });
  }

  function validateApiResult(data, fallbackCategory, fallbackQuantity, description) {
    if (!data || typeof data !== "object") throw new Error("The AI service returned an invalid response.");
    const status = String(data.status || data.reusabilityStatus || "");
    if (!app.statuses.includes(status)) throw new Error("The AI service returned an unknown reusability status.");
    const suggestions = Array.isArray(data.suggestions) ? data.suggestions.slice(0, 4).map(function (item) {
      if (typeof item === "string") return { title: item, description: "A possible next use for this material.", difficulty: "Easy", icon: "✳" };
      return {
        title: String(item.title || item.name || "Reuse idea").slice(0, 80),
        description: String(item.description || "A possible next use for this material.").slice(0, 180),
        difficulty: String(item.difficulty || "Easy").slice(0, 20),
        icon: String(item.icon || "✳").slice(0, 4)
      };
    }) : [];
    if (!suggestions.length) throw new Error("The AI service did not return any reuse suggestions.");
    return {
      name: String(data.name || data.materialName || "School material").slice(0, 100),
      category: app.categories.includes(data.category) ? data.category : fallbackCategory,
      quantity: fallbackQuantity,
      description: description,
      status: status,
      condition: String(data.condition || data.conditionAssessment || "Condition not specified").slice(0, 160),
      explanation: String(data.explanation || data.summary || "Assessment provided by the configured AI service.").slice(0, 500),
      suggestions: suggestions,
      assessment: "AI vision assessment",
      source: "AI vision · connected service"
    };
  }

  async function identifyWithService(endpoint, description, category, quantity) {
    const payload = { description: description, category: category, quantity: quantity };
    if (selectedFile) payload.image = await fileAsDataUrl(selectedFile);
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      throw new Error("Could not reach the configured AI service. Check the endpoint and try again.");
    }
    if (!response.ok) throw new Error("The AI service could not identify this material (HTTP " + response.status + "). Please try again.");
    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error("The AI service returned an unreadable response.");
    }
    return validateApiResult(data, category, quantity, description);
  }

  function renderResult(material) {
    currentResult = material;
    result["category"] = document.querySelector("[data-result-category]");
    result["name"] = document.querySelector("[data-result-name]");
    result["explanation"] = document.querySelector("[data-result-explanation]");
    result["status"] = document.querySelector("[data-result-status]");
    result["condition"] = document.querySelector("[data-result-condition]");
    result["quantity"] = document.querySelector("[data-result-quantity]");
    result["assessment"] = document.querySelector("[data-result-assessment]");
    result["source"] = document.querySelector("[data-result-source]");
    result["icon"] = document.querySelector("[data-result-icon]");
    result.category.textContent = material.category.toUpperCase();
    result.name.textContent = material.name;
    result.explanation.textContent = material.explanation;
    result.status.textContent = material.status;
    result.status.className = "status-badge " + app.statusClass(material.status);
    result.condition.textContent = material.condition;
    result.quantity.textContent = String(material.quantity);
    result.assessment.textContent = material.assessment;
    result.source.textContent = material.source;
    result.icon.textContent = app.categoryIcon(material.category);
    document.querySelector("[data-suggestions]").innerHTML = material.suggestions.map(function (idea) {
      return '<article class="suggestion-card"><span class="suggestion-icon">' + app.escapeHtml(idea.icon) + '</span><b>' + app.escapeHtml(idea.title) + '</b><small>' + app.escapeHtml(idea.difficulty) + '</small><p>' + app.escapeHtml(idea.description) + "</p></article>";
    }).join("");
    resultSection.hidden = false;
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function formValues() {
    return {
      description: descriptionInput.value.trim(),
      category: categoryInput.value,
      quantity: Number(quantityInput.value)
    };
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    showError("");
    const values = formValues();
    if (!values.description && !selectedFile) {
      showError("Add a short description or choose a photo to continue.");
      descriptionInput.focus();
      return;
    }
    if (!values.category) {
      showError("Choose a material category to continue.");
      categoryInput.focus();
      return;
    }
    if (!Number.isInteger(values.quantity) || values.quantity < 1 || values.quantity > 9999) {
      showError("Enter a quantity between 1 and 9,999.");
      quantityInput.focus();
      return;
    }
    const endpoint = String((window.RumiBotConfig && window.RumiBotConfig.identifyEndpoint) || "").trim();
    if (!endpoint && !values.description) {
      showError("Demo mode needs a description because it cannot analyze your photo. Describe the material to continue.");
      descriptionInput.focus();
      return;
    }
    submitButton.disabled = true;
    submitButton.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> Checking your material…';
    try {
      const identified = endpoint
        ? await identifyWithService(endpoint, values.description, values.category, values.quantity)
        : demoAssessment(values.description, values.category, values.quantity);
      renderResult(identified);
      app.toast(endpoint ? "AI assessment complete." : "Demo assessment ready. No image analysis was performed.");
    } catch (error) {
      console.error("RumiBOT identification failed.", error);
      showError(error.message || "Could not identify this material. Please try again.");
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = '<span class="button-plus">✳</span> Identify material <span class="button-arrow">→</span>';
    }
  });

  imageInput.addEventListener("change", function () {
    setSelectedFile(imageInput.files && imageInput.files[0]);
  });
  removeImageButton.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();
    removeImage();
  });
  ["dragenter", "dragover"].forEach(function (eventName) {
    uploadZone.addEventListener(eventName, function (event) {
      event.preventDefault();
      uploadZone.classList.add("dragover");
    });
  });
  ["dragleave", "drop"].forEach(function (eventName) {
    uploadZone.addEventListener(eventName, function (event) {
      event.preventDefault();
      uploadZone.classList.remove("dragover");
    });
  });
  uploadZone.addEventListener("drop", function (event) {
    const file = event.dataTransfer && event.dataTransfer.files[0];
    if (file) setSelectedFile(file);
  });
  descriptionInput.addEventListener("input", function () {
    document.querySelector("[data-char-count]").textContent = descriptionInput.value.length + " / 500";
  });
  document.querySelector("[data-save-result]").addEventListener("click", function () {
    if (!currentResult) return;
    try {
      const materials = app.getMaterials();
      materials.unshift({
        id: app.createId(),
        name: currentResult.name,
        category: currentResult.category,
        quantity: currentResult.quantity,
        condition: currentResult.condition,
        status: currentResult.status,
        suggestion: currentResult.suggestions.map(function (idea) { return idea.title; }).join(", "),
        description: currentResult.description,
        dateAdded: new Date().toISOString()
      });
      app.saveMaterials(materials);
      app.toast("Saved to your inventory.");
      window.location.href = "inventory.html";
    } catch (error) {
      console.error("RumiBOT could not save the identification result.", error);
      app.toast("Could not save this material. Check browser storage and try again.", "error");
    }
  });
  document.querySelector("[data-identify-again]").addEventListener("click", function () {
    resultSection.hidden = true;
    currentResult = null;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  document.querySelector("[data-mode-label]").textContent = (window.RumiBotConfig && window.RumiBotConfig.identifyEndpoint) ? "AI service connected" : "Demo mode";
  if (window.RumiBotConfig && window.RumiBotConfig.identifyEndpoint) {
    document.querySelector("[data-demo-notice]").innerHTML = '<span class="notice-icon">i</span><p><b>AI service connected.</b> Your photo and description are sent to the configured endpoint. Use a secure server-side proxy; never put a private API key in browser code.</p>';
  }
  window.addEventListener("beforeunload", function () {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  });
}());
