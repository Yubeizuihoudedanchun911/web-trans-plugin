importScripts("src/config.js", "src/translator.js");

const { CONFIG_STORAGE_KEY, DEFAULT_CONFIG, normalizeConfig } = self.BWTConfig;
const { buildTranslationRequest, parseTranslationResponse } = self.BWTTranslator;

function getStoredConfig() {
  return chrome.storage.local.get(CONFIG_STORAGE_KEY).then((result) => {
    return normalizeConfig(result[CONFIG_STORAGE_KEY] || DEFAULT_CONFIG);
  });
}

function saveConfig(config) {
  const normalized = normalizeConfig(config);
  return chrome.storage.local.set({ [CONFIG_STORAGE_KEY]: normalized }).then(() => normalized);
}

async function translateBatch(items) {
  const config = await getStoredConfig();
  const request = buildTranslationRequest(config, items);
  const response = await fetch(request.url, request.options);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Translation API failed with ${response.status}: ${body.slice(0, 240)}`);
  }

  const responseJson = await response.json();
  return parseTranslationResponse(responseJson, items.length);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) {
    return false;
  }

  if (message.type === "BWT_GET_CONFIG") {
    getStoredConfig()
      .then((config) => sendResponse({ ok: true, config }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "BWT_SAVE_CONFIG") {
    saveConfig(message.payload || {})
      .then((config) => sendResponse({ ok: true, config }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === "BWT_TRANSLATE_BATCH") {
    const items = Array.isArray(message.payload && message.payload.items)
      ? message.payload.items
      : [];
    translateBatch(items)
      .then((translations) => sendResponse({ ok: true, translations }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});
