const assert = require("node:assert/strict");
const path = require("node:path");

const translator = require(path.join(__dirname, "../src/translator.js"));
const scanner = require(path.join(__dirname, "../src/textScanner.js"));
const renderer = require(path.join(__dirname, "../src/renderer.js"));

const config = {
  apiKey: "sk-test",
  baseUrl: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  sourceLanguage: "auto",
  targetLanguage: "zh-CN",
  autoTranslate: false
};

const request = translator.buildTranslationRequest(config, ["Hello world"]);
const body = JSON.parse(request.options.body);

assert.equal(request.url, "https://api.openai.com/v1/chat/completions");
assert.equal(request.options.method, "POST");
assert.equal(request.options.headers.Authorization, "Bearer sk-test");
assert.equal(request.options.headers["Content-Type"], "application/json");
assert.equal(body.model, "gpt-4o-mini");
assert.equal(body.temperature, 0.2);
assert.equal(body.messages[0].role, "system");
assert.equal(body.messages[1].role, "user");
assert.ok(body.messages[1].content.includes("Hello world"));

const parsed = translator.parseTranslationResponse({
  choices: [{ message: { content: "[\"你好，世界\"]" } }]
}, 1);
assert.deepEqual(parsed, ["你好，世界"]);

assert.throws(
  () => translator.parseTranslationResponse({ choices: [{ message: { content: "not json" } }] }, 1),
  /valid JSON array/
);

assert.throws(
  () => translator.buildTranslationRequest({ ...config, apiKey: "" }, ["Hello world"]),
  /API Key/
);

assert.equal(scanner.shouldTranslateText(""), false);
assert.equal(scanner.shouldTranslateText("42"), false);
assert.equal(scanner.shouldTranslateText("OK"), false);
assert.equal(scanner.shouldTranslateText("const value = 1;"), false);
assert.equal(scanner.shouldTranslateText("Hello world"), true);
assert.equal(scanner.normalizeText("  Hello   world  "), "Hello world");
assert.deepEqual(scanner.createBatches(["a", "b", "c"], 2, 100), [["a", "b"], ["c"]]);
assert.deepEqual(scanner.createBatches(["abcd", "ef", "gh"], 10, 3), [["abcd"], ["ef"], ["gh"]]);

const fakeTarget = {
  dataset: {},
  children: [],
  appendChild(node) {
    this.children.push(node);
    node.parentNode = this;
  },
  ownerDocument: {
    createElement(tagName) {
      return {
        tagName,
        className: "",
        textContent: "",
        dataset: {},
        remove() {
          this.removed = true;
        }
      };
    }
  }
};

renderer.insertTranslation(fakeTarget, "你好，世界");
renderer.insertTranslation(fakeTarget, "你好，世界");
assert.equal(fakeTarget.children.length, 1);
assert.equal(fakeTarget.children[0].textContent, "你好，世界");
assert.equal(fakeTarget.children[0].className, "bwt-translation");
assert.equal(renderer.hasTranslation(fakeTarget), true);

const fakeRoot = {
  querySelectorAll(selector) {
    assert.equal(selector, ".bwt-translation");
    return fakeTarget.children;
  }
};

renderer.clearTranslations(fakeRoot);
assert.equal(fakeTarget.children[0].removed, true);

console.log("unit tests passed");
