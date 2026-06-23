(function attachTextScanner(root) {
  const BLOCKED_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "KBD",
    "SAMP"
  ]);

  function normalizeText(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
  }

  function isNumericText(text) {
    return /^[\d\s.,:%()+\-/$#]+$/.test(text);
  }

  function isCodeLikeText(text) {
    return /^(const|let|var|function|class|import|export)\s/.test(text) ||
      /[{};=<>]/.test(text) && /\b(function|return|const|let|var|=>)\b/.test(text);
  }

  function shouldTranslateText(text) {
    const normalized = normalizeText(text);
    if (normalized.length < 3) {
      return false;
    }
    if (isNumericText(normalized)) {
      return false;
    }
    if (isCodeLikeText(normalized)) {
      return false;
    }
    return /[\p{L}]/u.test(normalized);
  }

  function createBatches(items, maxItems = 12, maxChars = 1800) {
    const batches = [];
    let current = [];
    let currentChars = 0;

    for (const item of items) {
      const text = String(item || "");
      const wouldExceedItems = current.length >= maxItems;
      const wouldExceedChars = current.length > 0 && currentChars + text.length > maxChars;

      if (wouldExceedItems || wouldExceedChars) {
        batches.push(current);
        current = [];
        currentChars = 0;
      }

      current.push(item);
      currentChars += text.length;
    }

    if (current.length > 0) {
      batches.push(current);
    }

    return batches;
  }

  function isBlockedElement(element) {
    if (!element || !element.tagName) {
      return true;
    }
    if (BLOCKED_TAGS.has(element.tagName)) {
      return true;
    }
    return Boolean(element.closest && element.closest(".bwt-translation, .bwt-status"));
  }

  function isVisibleElement(element) {
    if (!element) {
      return false;
    }
    if (typeof root.getComputedStyle === "function") {
      const style = root.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
        return false;
      }
    }
    return true;
  }

  function findRenderTarget(textNode) {
    let element = textNode.parentElement;
    while (element && element.body && element !== element.body) {
      if (BLOCKED_TAGS.has(element.tagName)) {
        return null;
      }
      element = element.parentElement;
    }
    return textNode.parentElement;
  }

  function collectTextTargets(documentRoot) {
    const doc = documentRoot || root.document;
    if (!doc || typeof doc.createTreeWalker !== "function") {
      return [];
    }

    const ownerDocument = doc.nodeType === 9 ? doc : doc.ownerDocument;
    const walker = ownerDocument.createTreeWalker(
      doc.body || doc,
      root.NodeFilter ? root.NodeFilter.SHOW_TEXT : 4,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (isBlockedElement(parent) || !isVisibleElement(parent)) {
            return root.NodeFilter ? root.NodeFilter.FILTER_REJECT : 2;
          }
          return shouldTranslateText(node.textContent)
            ? (root.NodeFilter ? root.NodeFilter.FILTER_ACCEPT : 1)
            : (root.NodeFilter ? root.NodeFilter.FILTER_REJECT : 2);
        }
      }
    );

    const seen = new Set();
    const targets = [];
    let node = walker.nextNode();
    while (node) {
      const text = normalizeText(node.textContent);
      const element = findRenderTarget(node);
      if (element && !seen.has(element) && !element.dataset.bwtTranslated) {
        seen.add(element);
        targets.push({ element, text });
      }
      node = walker.nextNode();
    }
    return targets;
  }

  const api = {
    collectTextTargets,
    createBatches,
    normalizeText,
    shouldTranslateText
  };

  root.BWTTextScanner = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
