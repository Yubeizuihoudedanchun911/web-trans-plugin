(function attachRenderer(root) {
  const TRANSLATION_CLASS = "bwt-translation";
  const TRANSLATED_FLAG = "bwtTranslated";

  function hasTranslation(targetElement) {
    return Boolean(targetElement && targetElement.dataset && targetElement.dataset[TRANSLATED_FLAG] === "true");
  }

  function insertTranslation(targetElement, translatedText) {
    if (!targetElement || !targetElement.ownerDocument || hasTranslation(targetElement)) {
      return null;
    }

    const translation = targetElement.ownerDocument.createElement("span");
    translation.className = TRANSLATION_CLASS;
    translation.textContent = String(translatedText || "").trim();
    translation.dataset.bwtFor = "previous";
    targetElement.appendChild(translation);
    targetElement.dataset[TRANSLATED_FLAG] = "true";
    return translation;
  }

  function clearTranslations(rootElement) {
    if (!rootElement || typeof rootElement.querySelectorAll !== "function") {
      return 0;
    }

    const translations = Array.from(rootElement.querySelectorAll(`.${TRANSLATION_CLASS}`));
    for (const translation of translations) {
      const parent = translation.parentNode;
      if (parent && parent.dataset) {
        delete parent.dataset[TRANSLATED_FLAG];
      }
      translation.remove();
    }
    return translations.length;
  }

  function showStatus(message, tone = "info") {
    if (!root.document) {
      return null;
    }

    let status = root.document.querySelector(".bwt-status");
    if (!status) {
      status = root.document.createElement("div");
      status.className = "bwt-status";
      root.document.documentElement.appendChild(status);
    }
    status.dataset.tone = tone;
    status.textContent = message;
    root.clearTimeout(status.bwtTimer);
    status.bwtTimer = root.setTimeout(() => {
      status.remove();
    }, 3200);
    return status;
  }

  const api = {
    TRANSLATION_CLASS,
    clearTranslations,
    hasTranslation,
    insertTranslation,
    showStatus
  };

  root.BWTRenderer = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
