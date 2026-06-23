# Bilingual Web Translator

一个 Chrome/Edge Manifest V3 网页翻译插件。它不会替换原文，而是在原文附近插入轻量译文，适合双语阅读。

## 功能

- 保留网页原文，并在邻近位置显示译文。
- 通过 popup 配置自己的 OpenAI-compatible API Key。
- 支持自定义 Base URL、模型、源语言、目标语言。
- 支持手动翻译当前页面、清除译文、打开页面后自动翻译。
- API Key 存在 `chrome.storage.local`，由 background service worker 统一调用 LLM 接口。

## 安装

1. 打开 Chrome 或 Edge 的扩展管理页。
2. 开启开发者模式。
3. 点击“加载已解压的扩展程序”。
4. 选择 clone 后的仓库目录。
5. 打开任意网页后点击扩展图标。

## 配置

在 popup 中填写：

- `API Key`：你的 OpenAI-compatible 服务密钥。
- `Base URL`：默认是 `https://api.openai.com/v1`，也可以填写其他兼容服务地址。
- `模型`：默认是 `gpt-4o-mini`。
- `源语言`：默认是 `auto`。
- `目标语言`：默认是 `zh-CN`。
- `打开网页后自动翻译`：启用后页面加载完成会自动翻译。

翻译会把当前页面中被扫描到的文本发送到你配置的 OpenAI-compatible 接口。不要在不信任的页面或敏感页面上启用自动翻译。

## 本地验证

自动测试：

```bash
node tests/manifest.test.js
node tests/unit.test.js
```

手动 smoke test：

1. 按安装步骤加载本目录为未打包扩展。
2. 在浏览器打开 `test-page.html`。
3. 在 popup 中保存 API Key、Base URL、模型和目标语言。
4. 点击“翻译当前页”。
5. 确认 `Anthropic Academy`、`Featured courses` 等原文仍可见，译文出现在原文附近。
6. 点击“清除译文”，确认页面恢复只显示原文。

## 文件结构

- `manifest.json`：扩展声明。
- `background.js`：读取配置并调用 LLM API。
- `contentScript.js`：扫描页面文本、请求翻译、渲染译文。
- `popup.html`、`popup.css`、`popup.js`：配置和页面操作入口。
- `styles.css`：注入网页的译文样式。
- `src/`：可测试的纯 JavaScript helper。
- `tests/`：无依赖 Node 测试。
- `test-page.html`：本地 smoke test 页面。

## 故障排查

- popup 提示缺少 API Key：先保存 API Key。
- 页面没有译文：确认当前页面允许扩展 content script 注入，并刷新页面后重试。
- API 请求失败：检查 Base URL、模型名、API Key 和服务额度。
- 译文重复：点击“清除译文”后重新翻译。

## License

MIT
