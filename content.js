(() => {
  if (window.__LAXTRACT_INITIALIZED__) return;
  window.__LAXTRACT_INITIALIZED__ = true;

  let isActive = false;
  let hoveredEl = null;

  // Create UI Elements
  const overlay = document.createElement("div");
  overlay.id = "laxtract-overlay";

  const badge = document.createElement("div");
  badge.id = "laxtract-badge";

  const toast = document.createElement("div");
  toast.id = "laxtract-toast";

  document.documentElement.appendChild(overlay);
  document.documentElement.appendChild(badge);
  document.documentElement.appendChild(toast);

  // Properties worth extracting when they differ from browser defaults
  const RELEVANT_CSS_PROPS = [
    "display", "position", "top", "right", "bottom", "left", "z-index",
    "flex-direction", "flex-wrap", "justify-content", "align-items", "align-content", "gap", "flex",
    "grid-template-columns", "grid-template-rows", "grid-column", "grid-row",
    "width", "min-width", "max-width", "height", "min-height", "max-height",
    "margin", "padding", "box-sizing", "overflow", "overflow-x", "overflow-y",
    "font-family", "font-size", "font-weight", "line-height", "text-align", "color",
    "background-color", "background-image", "border", "border-radius", "box-shadow", "opacity", "transform"
  ];

  // Parent layout properties that affect how the target element behaves
  const PARENT_LAYOUT_PROPS = [
    "display", "position", "flex-direction", "flex-wrap", "justify-content",
    "align-items", "gap", "grid-template-columns", "grid-template-rows",
    "width", "height", "padding", "overflow"
  ];

  const defaultStyleCache = new Map();

  function getDefaultStylesForTag(tagName) {
    if (defaultStyleCache.has(tagName)) {
      return defaultStyleCache.get(tagName);
    }
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    const cleanEl = iframe.contentDocument.createElement(tagName);
    iframe.contentDocument.body.appendChild(cleanEl);
    const computed = iframe.contentWindow.getComputedStyle(cleanEl);

    const defaults = {};
    for (const prop of RELEVANT_CSS_PROPS) {
      defaults[prop] = computed.getPropertyValue(prop);
    }
    document.body.removeChild(iframe);
    defaultStyleCache.set(tagName, defaults);
    return defaults;
  }

  function extractMeaningfulCSS(el, propList = RELEVANT_CSS_PROPS) {
    const computed = window.getComputedStyle(el);
    const defaults = getDefaultStylesForTag(el.tagName.toLowerCase());
    const styles = {};

    for (const prop of propList) {
      const val = computed.getPropertyValue(prop);
      if (!val || val === defaults[prop]) continue;

      // Skip redundant zero/auto values
      if (prop === "z-index" && val === "auto") continue;
      if (prop === "opacity" && val === "1") continue;
      if (prop === "transform" && val === "none") continue;
      if (prop === "background-image" && val === "none") continue;
      if (prop === "box-shadow" && val === "none") continue;
      if (prop === "border" && val.startsWith("0px none")) continue;
      if ((prop === "margin" || prop === "padding") && val === "0px") continue;
      if ((prop === "top" || prop === "right" || prop === "bottom" || prop === "left") && val === "auto") continue;

      styles[prop] = val;
    }
    return styles;
  }

  function getShortSelector(el) {
    let str = el.tagName.toLowerCase();
    if (el.id) str += `#${el.id}`;
    if (el.classList && el.classList.length > 0) {
      const classes = Array.from(el.classList)
        .filter(c => !c.startsWith("laxtract"))
        .slice(0, 3);
      if (classes.length) str += `.${classes.join(".")}`;
    }
    return str;
  }

  function pruneHTML(node, depth = 0, maxDepth = 4) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent.replace(/\s+/g, " ").trim();
      return text ? text : "";
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const tag = node.tagName.toLowerCase();
    if (["script", "style", "noscript", "template"].includes(tag)) return "";
    if (node.id && node.id.startsWith("laxtract-")) return "";

    // Collapse SVG internals to save massive tokens
    if (tag === "svg") {
      const cls = node.getAttribute("class");
      return `<svg${cls ? ` class="${cls}"` : ""}>[...]</svg>`;
    }

    // Filter attributes: keep structural/styling attributes, drop framework noise
    const keepAttrs = ["id", "class", "href", "src", "type", "placeholder", "role", "disabled", "checked"];
    let attrStr = "";
    for (const attr of Array.from(node.attributes)) {
      if (keepAttrs.includes(attr.name) && attr.value.trim() !== "") {
        let val = attr.value.trim();
        if (attr.name === "src" && val.startsWith("data:")) {
          val = "[base64-image]";
        }
        attrStr += ` ${attr.name}="${val}"`;
      }
    }

    const voidTags = ["img", "input", "br", "hr", "meta", "link"];
    if (voidTags.includes(tag)) {
      return `<${tag}${attrStr} />`;
    }

    if (depth >= maxDepth && node.children.length > 0) {
      return `<${tag}${attrStr}>[...${node.children.length} children]</${tag}>`;
    }

    const indent = "  ".repeat(depth);
    const childIndent = "  ".repeat(depth + 1);
    const childrenParts = [];

    for (const child of Array.from(node.childNodes)) {
      const rendered = pruneHTML(child, depth + 1, maxDepth);
      if (rendered) childrenParts.push(rendered);
    }

    if (childrenParts.length === 0) {
      return `<${tag}${attrStr}></${tag}>`;
    }
    if (childrenParts.length === 1 && !childrenParts[0].startsWith("<")) {
      return `<${tag}${attrStr}>${childrenParts[0]}</${tag}>`;
    }

    return `<${tag}${attrStr}>\n${childrenParts.map(c => childIndent + c).join("\n")}\n${indent}</${tag}>`;
  }

  function getParentContext(el) {
    const contexts = [];
    let curr = el.parentElement;
    let levels = 0;

    while (curr && curr !== document.documentElement && levels < 3) {
      const styles = extractMeaningfulCSS(curr, PARENT_LAYOUT_PROPS);
      const isLayoutContainer =
        styles.display?.includes("flex") ||
        styles.display?.includes("grid") ||
        (styles.position && styles.position !== "static") ||
        levels === 0; // Always include immediate parent

      if (isLayoutContainer && Object.keys(styles).length > 0) {
        contexts.push({
          level: levels === 0 ? "Immediate Parent" : `Ancestor (-${levels + 1})`,
          selector: getShortSelector(curr),
          styles
        });
      }
      curr = curr.parentElement;
      levels++;
    }
    return contexts;
  }

  function buildMarkdownPrompt(el) {
    const rect = el.getBoundingClientRect();
    const targetSelector = getShortSelector(el);
    const targetStyles = extractMeaningfulCSS(el);
    const parentContexts = getParentContext(el);
    const cleanHTML = pruneHTML(el);

    const formatCSSBlock = (stylesObj) =>
      Object.entries(stylesObj)
        .map(([k, v]) => `  ${k}: ${v};`)
        .join("\n");

    let md = `### UI Element Context (Extracted via Laxtract)\n`;
    md += `- **Target:** \`${targetSelector}\`\n`;
    md += `- **Rendered Size:** \`${Math.round(rect.width)}px × ${Math.round(rect.height)}px\`\n`;
    md += `- **Viewport:** \`${window.innerWidth}px × ${window.innerHeight}px\`\n\n`;

    md += `#### 1. Pruned HTML\n\`\`\`html\n${cleanHTML}\n\`\`\`\n\n`;

    md += `#### 2. Computed CSS (Non-Default)\n\`\`\`css\n${targetSelector} {\n${formatCSSBlock(targetStyles)}\n}\n\`\`\`\n\n`;

    if (parentContexts.length > 0) {
      md += `#### 3. Parent Layout Context\n\`\`\`css\n`;
      parentContexts.forEach((ctx) => {
        md += `/* ${ctx.level} */\n${ctx.selector} {\n${formatCSSBlock(ctx.styles)}\n}\n\n`;
      });
      md = md.trimEnd() + `\n\`\`\`\n`;
    }

    return md;
  }

  function showToast(selector, charCount) {
    const approxTokens = Math.ceil(charCount / 4);
    toast.innerHTML = `<strong>Copied to clipboard!</strong><br><code>${selector}</code> (~${approxTokens} tokens)`;
    toast.classList.add("laxtract-visible");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove("laxtract-visible");
    }, 3000);
  }

  function handleMouseMove(e) {
    if (!isActive) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || el.id?.startsWith("laxtract-")) return;

    hoveredEl = el;
    const rect = el.getBoundingClientRect();

    overlay.style.display = "block";
    overlay.style.top = `${rect.top}px`;
    overlay.style.left = `${rect.left}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;

    const badgeTop = rect.top > 28 ? rect.top - 24 : rect.bottom + 4;
    badge.style.display = "block";
    badge.style.top = `${Math.max(4, badgeTop)}px`;
    badge.style.left = `${Math.max(4, rect.left)}px`;
    badge.textContent = `${getShortSelector(el)} (${Math.round(rect.width)}×${Math.round(rect.height)})`;
  }

  async function handleClick(e) {
    if (!isActive || !hoveredEl) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const target = hoveredEl;
    const markdown = buildMarkdownPrompt(target);

    try {
      await navigator.clipboard.writeText(markdown);
      showToast(getShortSelector(target), markdown.length);
    } catch (err) {
      // Fallback copy mechanism
      const textarea = document.createElement("textarea");
      textarea.value = markdown;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      showToast(getShortSelector(target), markdown.length);
    }

    toggleInspector(false);
  }

  function handleKeyDown(e) {
    if (isActive && e.key === "Escape") {
      e.preventDefault();
      toggleInspector(false);
    }
  }

  function toggleInspector(forceState) {
    isActive = typeof forceState === "boolean" ? forceState : !isActive;

    if (isActive) {
      document.addEventListener("mousemove", handleMouseMove, true);
      document.addEventListener("click", handleClick, true);
      document.addEventListener("keydown", handleKeyDown, true);
      document.body.style.cursor = "crosshair";
    } else {
      document.removeEventListener("mousemove", handleMouseMove, true);
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("keydown", handleKeyDown, true);
      document.body.style.cursor = "";
      overlay.style.display = "none";
      badge.style.display = "none";
      hoveredEl = null;
    }
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === "TOGGLE_LAXTRACT") {
      toggleInspector();
    }
  });
})();