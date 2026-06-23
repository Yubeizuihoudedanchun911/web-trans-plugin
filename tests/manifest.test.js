const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const config = require(path.join(root, "src/config.js"));

assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.name, "Bilingual Web Translator");
assert.equal(manifest.background.service_worker, "background.js");
assert.equal(manifest.action.default_popup, "popup.html");
assert.deepEqual(manifest.content_scripts[0].js, [
  "src/textScanner.js",
  "src/renderer.js",
  "contentScript.js"
]);
assert.deepEqual(manifest.content_scripts[0].css, ["styles.css"]);
assert.ok(manifest.permissions.includes("storage"));
assert.ok(manifest.permissions.includes("activeTab"));
assert.equal(config.CONFIG_STORAGE_KEY, "bilingualTranslatorConfig");

const normalized = config.normalizeConfig({
  apiKey: "  sk-test  ",
  baseUrl: "",
  model: "",
  sourceLanguage: "",
  targetLanguage: "",
  autoTranslate: true
});

assert.equal(normalized.apiKey, "sk-test");
assert.equal(normalized.baseUrl, "https://api.openai.com/v1");
assert.equal(normalized.model, "gpt-4o-mini");
assert.equal(normalized.sourceLanguage, "auto");
assert.equal(normalized.targetLanguage, "zh-CN");
assert.equal(normalized.autoTranslate, true);

for (const file of ["background.js", "contentScript.js", "styles.css"]) {
  assert.ok(fs.existsSync(path.join(root, file)), `${file} must exist`);
}

const backgroundSource = fs.readFileSync(path.join(root, "background.js"), "utf8");
assert.ok(backgroundSource.includes("BWT_TRANSLATE_BATCH"));
assert.ok(backgroundSource.includes("BWT_GET_CONFIG"));
assert.ok(backgroundSource.includes("BWT_SAVE_CONFIG"));

const contentSource = fs.readFileSync(path.join(root, "contentScript.js"), "utf8");
assert.ok(contentSource.includes("BWT_TRANSLATE_PAGE"));
assert.ok(contentSource.includes("BWT_CLEAR_PAGE"));
assert.ok(contentSource.includes("BWT_TRANSLATE_BATCH"));

const stylesSource = fs.readFileSync(path.join(root, "styles.css"), "utf8");
assert.ok(stylesSource.includes(".bwt-translation"));
assert.ok(stylesSource.includes(".bwt-status"));

for (const file of ["popup.html", "popup.css", "popup.js", "README.md", "test-page.html"]) {
  assert.ok(fs.existsSync(path.join(root, file)), `${file} must exist`);
}

const popupHtml = fs.readFileSync(path.join(root, "popup.html"), "utf8");
for (const id of [
  "apiKey",
  "baseUrl",
  "model",
  "sourceLanguage",
  "targetLanguage",
  "autoTranslate",
  "saveSettings",
  "translatePage",
  "clearTranslations",
  "status"
]) {
  assert.ok(popupHtml.includes(`id="${id}"`), `popup.html must include #${id}`);
}

const popupSource = fs.readFileSync(path.join(root, "popup.js"), "utf8");
assert.ok(popupSource.includes("BWT_SAVE_CONFIG"));
assert.ok(popupSource.includes("BWT_TRANSLATE_PAGE"));
assert.ok(popupSource.includes("BWT_CLEAR_PAGE"));

const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
assert.ok(readme.includes("加载已解压的扩展程序"));
assert.ok(readme.includes("OpenAI-compatible"));
assert.ok(readme.includes("API Key"));

const testPage = fs.readFileSync(path.join(root, "test-page.html"), "utf8");
assert.ok(testPage.includes("Anthropic Academy"));
assert.ok(testPage.includes("Featured courses"));

console.log("manifest/config tests passed");
