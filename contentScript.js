(function runContentScript(root) {
  const scanner = root.BWTTextScanner;
  const renderer = root.BWTRenderer;
  const cache = new Map();
  let isRunning = false;

  function sendRuntimeMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        const runtimeError = chrome.runtime.lastError;
        if (runtimeError) {
          resolve({ ok: false, error: runtimeError.message });
          return;
        }
        resolve(response || { ok: false, error: "No response from extension background" });
      });
    });
  }

  function buildWorkItems(targets) {
    return targets.filter((target) => target && target.element && !renderer.hasTranslation(target.element));
  }

  async function translateBatch(batch, targetMap) {
    const untranslated = batch.filter((text) => !cache.has(text));
    if (untranslated.length > 0) {
      const response = await sendRuntimeMessage({
        type: "BWT_TRANSLATE_BATCH",
        payload: { items: untranslated }
      });

      if (!response.ok) {
        throw new Error(response.error || "Translation request failed");
      }

      response.translations.forEach((translation, index) => {
        cache.set(untranslated[index], translation);
      });
    }

    for (const text of batch) {
      const translation = cache.get(text);
      const targets = targetMap.get(text) || [];
      for (const target of targets) {
        if (translation && target.isConnected !== false) {
          renderer.insertTranslation(target, translation);
        }
      }
    }
  }

  async function translatePage() {
    if (isRunning) {
      renderer.showStatus("Translation is already running", "info");
      return;
    }

    isRunning = true;
    renderer.showStatus("Translating page...", "info");

    try {
      const targets = buildWorkItems(scanner.collectTextTargets(root.document));
      if (targets.length === 0) {
        renderer.showStatus("No readable text found", "info");
        return;
      }

      const targetMap = new Map();
      for (const target of targets) {
        if (!targetMap.has(target.text)) {
          targetMap.set(target.text, []);
        }
        targetMap.get(target.text).push(target.element);
      }

      const uniqueTexts = Array.from(targetMap.keys());
      const batches = scanner.createBatches(uniqueTexts, 10, 1800);
      for (const batch of batches) {
        await translateBatch(batch, targetMap);
      }
      renderer.showStatus(`Translated ${targets.length} text blocks`, "success");
    } catch (error) {
      renderer.showStatus(error.message || "Translation failed", "error");
    } finally {
      isRunning = false;
    }
  }

  function clearPage() {
    cache.clear();
    const count = renderer.clearTranslations(root.document);
    renderer.showStatus(`Cleared ${count} translations`, "info");
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || !message.type) {
      return false;
    }

    if (message.type === "BWT_TRANSLATE_PAGE") {
      translatePage()
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, error: error.message }));
      return true;
    }

    if (message.type === "BWT_CLEAR_PAGE") {
      clearPage();
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });

  sendRuntimeMessage({ type: "BWT_GET_CONFIG" }).then((response) => {
    if (response.ok && response.config && response.config.autoTranslate) {
      translatePage();
    }
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
