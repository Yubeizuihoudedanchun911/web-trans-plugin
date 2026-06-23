(function attachConfig(root) {
  const CONFIG_STORAGE_KEY = "bilingualTranslatorConfig";

  const DEFAULT_CONFIG = Object.freeze({
    apiKey: "",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    sourceLanguage: "auto",
    targetLanguage: "zh-CN",
    autoTranslate: false
  });

  function cleanString(value, fallback) {
    const text = String(value || "").trim();
    return text || fallback;
  }

  function normalizeBaseUrl(value) {
    return cleanString(value, DEFAULT_CONFIG.baseUrl).replace(/\/+$/, "");
  }

  function normalizeConfig(input = {}) {
    const merged = { ...DEFAULT_CONFIG, ...(input || {}) };
    return {
      apiKey: String(merged.apiKey || "").trim(),
      baseUrl: normalizeBaseUrl(merged.baseUrl),
      model: cleanString(merged.model, DEFAULT_CONFIG.model),
      sourceLanguage: cleanString(merged.sourceLanguage, DEFAULT_CONFIG.sourceLanguage),
      targetLanguage: cleanString(merged.targetLanguage, DEFAULT_CONFIG.targetLanguage),
      autoTranslate: Boolean(merged.autoTranslate)
    };
  }

  const api = {
    CONFIG_STORAGE_KEY,
    DEFAULT_CONFIG,
    normalizeConfig
  };

  root.BWTConfig = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
