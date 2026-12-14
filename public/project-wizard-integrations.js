(() => {
  const draftKey = "stories_project_wizard_draft";
  const maxFileBytes = 50 * 1024 * 1024;
  const allowedFileTypes = new Set([
    "application/pdf",
    "image/jpeg",
    "image/png",
    "video/mp4",
  ]);
  const allowedFileExtensions = /\.(pdf|jpe?g|png|mp4)$/i;
  const status = document.getElementById("submit-status");
  const saveToast = document.getElementById("save-toast");
  const originalGoStep = window.goStep;

  function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.hidden = false;
    element.classList.toggle("border-success", !isError);
    element.classList.toggle("text-success", !isError);
    element.classList.toggle("border-red-600", isError);
    element.classList.toggle("text-red-700", isError);
  }

  function escapeHtml(value) {
    const element = document.createElement("span");
    element.textContent = value;
    return element.innerHTML;
  }

  function referenceUrls() {
    return document
      .getElementById("ref-urls")
      .value.split(/[\s,]+/)
      .map((url) => url.trim())
      .filter(Boolean);
  }

  function validateStep(step) {
    if (step === 1 && !selOccasion) {
      showMessage(status, "Choose an occasion before continuing.", true);
      return false;
    }
    if (step === 2 && selServices.length === 0) {
      showMessage(status, "Choose at least one deliverable before continuing.", true);
      return false;
    }
    if (step === 4) {
      const name = document.getElementById("req-name").value.trim();
      const budget = Number(document.getElementById("req-budget").value);
      if (!name) {
        showMessage(status, "Enter a project name before continuing.", true);
        document.getElementById("req-name").focus();
        return false;
      }
      if (!Number.isSafeInteger(budget) || budget <= 0) {
        showMessage(status, "Enter a valid budget greater than zero.", true);
        document.getElementById("req-budget").focus();
        return false;
      }
    }
    if (step === 6) {
      const urls = referenceUrls();
      const invalidUrl = urls.find((value) => {
        try {
          const url = new URL(value);
          return url.protocol !== "http:" && url.protocol !== "https:";
        } catch {
          return true;
        }
      });
      if (invalidUrl) {
        showMessage(status, `Enter a valid http or https reference URL: ${invalidUrl}`, true);
        document.getElementById("ref-urls").focus();
        return false;
      }
    }
    return true;
  }

  window.goStep = (step) => {
    if (step > curStep) {
      for (let current = curStep; current < step; current += 1) {
        if (!validateStep(current)) return;
      }
    }
    status.hidden = true;
    originalGoStep(step);
  };

  function saveDraft() {
    const draft = {
      step: curStep,
      group: selGroup,
      occasion: selOccasion,
      services: selServices,
      style: selStyle,
      footage: selFootage,
      projectName: document.getElementById("req-name").value,
      description: document.getElementById("req-desc").value,
      duration: document.getElementById("req-duration").value,
      aspectRatio: document.getElementById("req-aspect").value,
      deadline: document.getElementById("req-deadline").value,
      budget: document.getElementById("req-budget").value,
      rush: document.getElementById("req-rush").checked,
      cloudStorageUrl: document.getElementById("wiz-cloud-url").value,
      referenceUrls: document.getElementById("ref-urls").value,
    };

    try {
      window.localStorage.setItem(draftKey, JSON.stringify(draft));
      showMessage(saveToast, "DRAFT SAVED · THIS DEVICE WILL REMEMBER YOUR BRIEF");
      window.setTimeout(() => {
        saveToast.hidden = true;
      }, 3000);
    } catch (error) {
      console.error("Could not save the project brief draft locally:", error);
      showMessage(saveToast, "DRAFT NOT SAVED · BROWSER STORAGE IS UNAVAILABLE", true);
    }
  }
  window.saveProgressToast = saveDraft;

  function restoreDraft() {
    const prefillBanner = document.getElementById("prefill-banner");
    if (!prefillBanner.hidden) {
      try {
        window.localStorage.removeItem("stories_wizard_prefill");
      } catch (error) {
        console.error("Could not clear the one-time project brief prefill:", error);
      }
      return;
    }

    let rawDraft;
    try {
      rawDraft = window.localStorage.getItem(draftKey);
    } catch (error) {
      console.error("Could not read the locally saved project brief:", error);
      showMessage(status, "A saved draft could not be read from browser storage.", true);
      return;
    }
    if (!rawDraft) return;

    let draft;
    try {
      draft = JSON.parse(rawDraft);
    } catch (error) {
      console.error("The locally saved project brief is invalid JSON:", error);
      showMessage(status, "The saved draft is damaged and could not be restored.", true);
      return;
    }
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      showMessage(status, "The saved draft is invalid and could not be restored.", true);
      return;
    }

    if (typeof draft.group === "string") selGroup = draft.group;
    if (typeof draft.occasion === "string") selOccasion = draft.occasion;
    if (Array.isArray(draft.services) && draft.services.every((item) => typeof item === "string")) {
      selServices = draft.services;
    }
    if (typeof draft.style === "string") selStyle = draft.style;
    if (["existing", "production", "both"].includes(draft.footage)) {
      selFootage = draft.footage;
    }

    const fields = {
      projectName: "req-name",
      description: "req-desc",
      duration: "req-duration",
      aspectRatio: "req-aspect",
      deadline: "req-deadline",
      budget: "req-budget",
      cloudStorageUrl: "wiz-cloud-url",
      referenceUrls: "ref-urls",
    };
    for (const [key, id] of Object.entries(fields)) {
      if (typeof draft[key] === "string") {
        document.getElementById(id).value = draft[key];
      }
    }
    if (typeof draft.rush === "boolean") {
      document.getElementById("req-rush").checked = draft.rush;
    }
    document.getElementById("s2-occasion").textContent = selOccasion;
    document.getElementById("sum-occ").textContent = selOccasion;
    document.querySelectorAll(".footage-card").forEach((button) => {
      const selected = button.getAttribute("onclick")?.includes(`'${selFootage}'`);
      button.classList.toggle("border-2", Boolean(selected));
      button.classList.toggle("border-electric-blue", Boolean(selected));
      button.classList.toggle("bg-electric-blue-tint", Boolean(selected));
      button.classList.toggle("border", !selected);
      button.classList.toggle("border-stone-border", !selected);
      button.classList.toggle("bg-pure-white", !selected);
    });

    renderStep1();
    renderStep2();
    renderStep5();
    updateEstimate();
    const savedStep = Number.isInteger(draft.step) ? Math.min(7, Math.max(1, draft.step)) : 1;
    originalGoStep(savedStep);
  }

  function renderSafeSummary() {
    const name = document.getElementById("req-name").value;
    const budget = document.getElementById("est-range").textContent;
    const services = selServices.map(escapeHtml).join(", ");
    document.getElementById("step7-summary").innerHTML = `
      <div class="py-3 flex justify-between"><span class="font-mono text-mono-sm text-slate-muted uppercase">Project</span><span class="font-label text-label-md text-deep-charcoal">${escapeHtml(name)}</span></div>
      <div class="py-3 flex justify-between"><span class="font-mono text-mono-sm text-slate-muted uppercase">Occasion</span><span class="font-label text-label-md text-deep-charcoal">${escapeHtml(selGroup)} · ${escapeHtml(selOccasion)}</span></div>
      <div class="py-3 flex justify-between"><span class="font-mono text-mono-sm text-slate-muted uppercase">Deliverables</span><span class="font-label text-label-md text-deep-charcoal">${services}</span></div>
      <div class="py-3 flex justify-between"><span class="font-mono text-mono-sm text-slate-muted uppercase">Visual Style</span><span class="font-label text-label-md text-deep-charcoal">${escapeHtml(selStyle)}</span></div>
      <div class="py-3 flex justify-between"><span class="font-mono text-mono-sm text-slate-muted uppercase">Target Budget</span><span class="font-mono text-label-lg text-electric-blue">${escapeHtml(budget)}</span></div>
    `;
  }
  window.renderStep7 = renderSafeSummary;

  function acceptFiles(fileList) {
    const files = Array.from(fileList);
    const box = document.getElementById("uploaded-files");
    const invalidFile = files.find((file) => (
      !allowedFileTypes.has(file.type) && !allowedFileExtensions.test(file.name)
    ));
    const totalBytes = files.reduce((total, file) => total + file.size, 0);

    if (!files.length) return;
    if (invalidFile) {
      box.textContent = `${invalidFile.name} is not a supported file type.`;
      return;
    }
    if (totalBytes > maxFileBytes) {
      box.textContent = "The selected files exceed the 50MB total limit.";
      return;
    }

    box.innerHTML = `
      ${files.map((file) => `<span class="rounded-sm border border-stone-border bg-off-white px-3 py-1 font-mono text-mono-sm text-deep-charcoal">${escapeHtml(file.name)}</span>`).join("")}
      <span class="w-full font-body text-body-sm text-slate-muted">Selected on this device only · File upload is not connected</span>
    `;
  }

  window.addMockFile = (files) => {
    const input = document.getElementById("reference-files");
    if (files) {
      acceptFiles(files);
      return;
    }
    input.click();
  };

  function attachDropZone() {
    const dropZone = document.getElementById("reference-dropzone");
    dropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
    });
    dropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      acceptFiles(event.dataTransfer.files);
    });
  }

  async function submitWizard() {
    for (let step = 1; step <= 6; step += 1) {
      if (!validateStep(step)) {
        originalGoStep(step);
        return;
      }
    }

    const budgetInr = Number(document.getElementById("req-budget").value);
    const urls = referenceUrls();
    const description = document.getElementById("req-desc").value.trim();
    const fullDescription = urls.length
      ? `${description}${description ? "\n\n" : ""}Reference URLs:\n${urls.join("\n")}`
      : description;
    if (fullDescription.length > 5000) {
      showMessage(status, "The brief and reference URLs must be under 5,000 characters.", true);
      originalGoStep(6);
      return;
    }

    const button = document.getElementById("wiz-submit");
    button.disabled = true;
    button.textContent = "Saving brief…";
    status.hidden = true;

    let response;
    try {
      response = await fetch("/api/project-briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: document.getElementById("req-name").value.trim(),
          category: selGroup,
          occasion: selOccasion,
          services: selServices,
          footage: selFootage,
          description: fullDescription,
          expectedDurationSeconds: Number(document.getElementById("req-duration").value),
          aspectRatio: document.getElementById("req-aspect").value,
          deadline: document.getElementById("req-deadline").value || null,
          budgetInr,
          rushDelivery: document.getElementById("req-rush").checked,
          styles: [selStyle],
          cloudStorageUrl: document.getElementById("wiz-cloud-url").value.trim() || null,
          shootLocation: null,
          shootSchedule: null,
          crew: [],
        }),
      });
    } catch (error) {
      console.error("Could not send the project brief:", error);
      showMessage(status, "The brief could not reach the server. Check your connection and try again.", true);
      button.disabled = false;
      button.textContent = "Match 10 Creators →";
      return;
    }

    let result;
    try {
      result = await response.json();
    } catch (error) {
      console.error("The project brief endpoint returned an unreadable response:", error);
      showMessage(status, "The server returned an unexpected response. Please try again.", true);
      button.disabled = false;
      button.textContent = "Match 10 Creators →";
      return;
    }

    if (
      !response.ok ||
      !result ||
      typeof result !== "object" ||
      Array.isArray(result) ||
      typeof result.id !== "string"
    ) {
      showMessage(
        status,
        result && typeof result === "object" && typeof result.error === "string"
          ? result.error
          : "The brief could not be saved. Please try again.",
        true,
      );
      button.disabled = false;
      button.textContent = "Match 10 Creators →";
      return;
    }

    showMessage(
      status,
      `Brief saved · Reference ${result.id}. Creator matching, booking, payments, and file uploads are not connected.`,
    );
    button.hidden = true;
    try {
      window.localStorage.removeItem(draftKey);
    } catch (error) {
      console.error("The saved project brief draft could not be cleared:", error);
    }
  }
  window.submitWizard = submitWizard;

  document.getElementById("reference-files").addEventListener("change", (event) => {
    addMockFile(event.currentTarget.files);
  });
  attachDropZone();
  restoreDraft();
})();
