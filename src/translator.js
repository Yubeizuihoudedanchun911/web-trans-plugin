(function attachTranslator(root) {
  function requireConfig(config) {
    if (!config || !String(config.apiKey || "").trim()) {
      throw new Error("API Key is required before translating");
    }
    if (!String(config.baseUrl || "").trim()) {
      throw new Error("Base URL is required before translating");
    }
    if (!String(config.model || "").trim()) {
      throw new Error("Model is required before translating");
    }
  }

  function createTranslationPrompt(config, items) {
    const targetLanguage = config.targetLanguage || "zh-CN";
    const sourceLanguage = config.sourceLanguage || "auto";
    return [
      {
        role: "system",
        content: [
          "Translate each input item into the target language.",
          "Preserve meaning, names, numbers, links, and formatting hints.",
          "Return only a valid JSON array of strings.",
          "The array length must match the input item count."
        ].join(" ")
      },
      {
        role: "user",
        content: JSON.stringify({
          sourceLanguage,
          targetLanguage,
          items
        })
      }
    ];
  }

  function buildTranslationRequest(config, items) {
    requireConfig(config);
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("At least one text item is required before translating");
    }

    const baseUrl = String(config.baseUrl).replace(/\/+$/, "");
    const body = {
      model: config.model,
      messages: createTranslationPrompt(config, items),
      temperature: 0.2
    };

    return {
      url: `${baseUrl}/chat/completions`,
      options: {
        method: "POST",
        headers: {
          Authorization: `Bearer ${String(config.apiKey).trim()}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      }
    };
  }

  function extractContent(responseJson) {
    return responseJson &&
      responseJson.choices &&
      responseJson.choices[0] &&
      responseJson.choices[0].message &&
      responseJson.choices[0].message.content;
  }

  function stripJsonFence(content) {
    return String(content || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }

  function parseTranslationResponse(responseJson, expectedCount) {
    const content = extractContent(responseJson);
    if (!content) {
      throw new Error("Translation response did not include message content");
    }

    let parsed;
    try {
      parsed = JSON.parse(stripJsonFence(content));
    } catch (error) {
      throw new Error("Translation response must be a valid JSON array");
    }

    if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== "string")) {
      throw new Error("Translation response must be a valid JSON array of strings");
    }

    if (typeof expectedCount === "number" && parsed.length !== expectedCount) {
      throw new Error(`Translation response count ${parsed.length} did not match ${expectedCount}`);
    }

    return parsed;
  }

  const api = {
    buildTranslationRequest,
    createTranslationPrompt,
    parseTranslationResponse
  };

  root.BWTTranslator = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
