(function runPopup(root) {
  const { DEFAULT_CONFIG, normalizeConfig } = root.BWTConfig;

  const fields = {
    apiKey: document.getElementById("apiKey"),
    baseUrl: document.getElementById("baseUrl"),
    model: document.getElementById("model"),
    sourceLanguage: document.getElementById("sourceLanguage"),
    targetLanguage: document.getElementById("targetLanguage"),
    autoTranslate: document.getElementById("autoTranslate")
  };

  const buttons = {
    saveSettings: document.getElementById("saveSettings"),
    translatePage: document.getElementById("translatePage"),
    clearTranslations: document.getElementById("clearTranslations")
  };

  const status = document.getElementById("status");

  function setStatus(message, tone = "info") {
    status.textContent = message;
    status.dataset.tone = tone;
  }

  function readForm() {
    return normalizeConfig({
      apiKey: fields.apiKey.value,
      baseUrl: fields.baseUrl.value,
      model: fields.model.value,
      sourceLanguage: fields.sourceLanguage.value,
      targetLanguage: fields.targetLanguage.value,
      autoTranslate: fields.autoTranslate.checked
    });
  }

  function writeForm(config) {
    const normalized = normalizeConfig(config || DEFAULT_CONFIG);
    fields.apiKey.value = normalized.apiKey;
    fields.baseUrl.value = normalized.baseUrl;
    fields.model.value = normalized.model;
    fields.sourceLanguage.value = normalized.sourceLanguage;
    fields.targetLanguage.value = normalized.targetLanguage;
    fields.autoTranslate.checked = normalized.autoTranslate;
  }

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

  function getActiveTab() {
    return chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => tabs[0]);
  }

  async function sendTabMessage(type) {
    const tab = await getActiveTab();
    if (!tab || typeof tab.id !== "number") {
      throw new Error("No active tab is available");
    }
    return chrome.tabs.sendMessage(tab.id, { type });
  }

  async function loadConfig() {
    const response = await sendRuntimeMessage({ type: "BWT_GET_CONFIG" });
    if (!response.ok) {
      throw new Error(response.error || "Failed to load settings");
    }
    writeForm(response.config);
  }

  async function saveSettings() {
    const response = await sendRuntimeMessage({
      type: "BWT_SAVE_CONFIG",
      payload: readForm()
    });
    if (!response.ok) {
      throw new Error(response.error || "Failed to save settings");
    }
    writeForm(response.config);
    setStatus("设置已保存", "success");
  }

  async function translatePage() {
    await saveSettings();
    await sendTabMessage("BWT_TRANSLATE_PAGE");
    setStatus("已请求翻译当前页面", "success");
  }

  async function clearTranslations() {
    await sendTabMessage("BWT_CLEAR_PAGE");
    setStatus("已请求清除译文", "success");
  }

  function runAction(action) {
    setStatus("处理中...", "info");
    action().catch((error) => {
      setStatus(error.message || "操作失败", "error");
    });
  }

  buttons.saveSettings.addEventListener("click", () => runAction(saveSettings));
  buttons.translatePage.addEventListener("click", () => runAction(translatePage));
  buttons.clearTranslations.addEventListener("click", () => runAction(clearTranslations));

  loadConfig()
    .then(() => setStatus("配置已加载", "info"))
    .catch((error) => setStatus(error.message || "配置加载失败", "error"));
})(typeof globalThis !== "undefined" ? globalThis : window);
