# Laxtract

<img width="256" height="256" alt="image" src="https://github.com/user-attachments/assets/70d2006e-b6f0-414c-a371-b19786907ec7" />


![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Size](https://img.shields.io/badge/Size-Tiny-lightgrey)


Turn any live UI element on a webpage into a clean, token-efficient Markdown prompt for your AI coding assistant—with a single click.

Instead of copying messy HTML, digging through computed DevTools styles, or losing context when an element breaks inside a flex or grid container, **Laxtract** extracts only what matters and copies a ready-to-paste prompt straight to your clipboard.

---

## Key Features

* **Point-and-Click Live Inspector:** Toggle inspector mode anytime with the toolbar icon or **`Alt + Shift + X`**. Hover over any element to preview its green highlight box, short selector (`tag#id.class`), and live pixel dimensions (`width×height`). Click to extract and copy, or press **`Esc`** to cancel.
* **Smart HTML Pruning for Token Savings:** Automatically removes `<script>`, `<style>`, `<noscript>`, and `<template>` tags, collapses `<svg>` internals to `[...]`, replaces `data:` image strings with `[base64-image]`, keeps useful attributes (`id`, `class`, `href`, `src`, `type`, `placeholder`, `role`, `disabled`, `checked`), and caps nesting depth to avoid dumping giant subtrees.
* **Non-Default Computed CSS Extraction:** Compares the selected element's `getComputedStyle` values against a clean reference element of the same tag inside a hidden `<iframe>`—stripping inherited/default browser styles and redundant `none`, `auto`, or `0px` declarations so you only send active styling rules.
* **Parent Layout Context:** Inspects up to three ancestor levels—always including the immediate parent plus `flex`, `grid`, or positioned (`relative`, `absolute`, `fixed`, `sticky`) containers—giving your LLM visibility into parent constraints that cause clipping, overflow, or alignment bugs.
* **Instant Clipboard Copy & Token Estimate:** Formats the element, dimensions, viewport size, pruned HTML, target CSS, and parent layout CSS into structured Markdown, copies it to your clipboard (with a `document.execCommand("copy")` fallback), and shows a toast with an approximate token count (`Math.ceil(charCount / 4)`).
* **Zero Background Overhead:** Built on Manifest V3 using `activeTab` and `scripting`, injecting `content.js` and `content.css` only when you activate Laxtract on a tab.

---

## What Gets Extracted

Every click copies a structured Markdown bundle containing:

1. **Element & Viewport Metadata:** Target selector, rendered pixel size (`width × height`), and current browser viewport size (`width × height`).
2. **Pruned HTML:** Clean, indented HTML structure with noisy attributes and heavy assets stripped out.
3. **Computed CSS (Non-Default):** Layout, sizing, spacing, typography, color, border, and visual properties that differ from clean tag defaults.
4. **Parent Layout Context:** Relevant flex, grid, positioning, and sizing rules from surrounding containers.

---

## Project Structure

```text
laxtract/
├── manifest.json
├── background.js
├── content.js
├── content.css
├── icon.png
└── README.md
```

---

## Getting Started

1. Save `manifest.json`, `background.js`, `content.js`, `content.css`, and `icon.png` in a folder named `laxtract/`.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Turn on **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `laxtract/` folder.

---

## How to Use It with Your AI Assistant

1. Open the page you are debugging or styling (works on standard `http://` and `https://` pages; restricted on internal browser pages like `chrome://` or `edge://`).
2. Click the **Laxtract** icon (`LX`) in your toolbar or press **`Alt + Shift + X`**.
3. Hover over the element you want to fix or restyle and **click** it.
4. Watch for the bottom-right confirmation toast showing your selector and estimated token count.
5. Paste (`Ctrl + V` / `Cmd + V`) into Claude, ChatGPT, Gemini, or your editor chat and ask your question—for example:
   > *"Why is this submit button wrapping onto two lines inside this flex footer at 390px width?"*

---

## Example Copied Prompt

```markdown
### UI Element Context (Extracted via Laxtract)
- **Target:** `button.btn-primary.submit-cta`
- **Rendered Size:** `142px × 40px`
- **Viewport:** `1440px × 900px`

#### 1. Pruned HTML
```html
<button class="btn-primary submit-cta" type="submit">
  <svg class="icon-arrow">[...]</svg>
  Save Changes
</button>
```

#### 2. Computed CSS (Non-Default)
```css
button.btn-primary.submit-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  color: rgb(255, 255, 255);
  background-color: rgb(16, 185, 129);
  border-radius: 6px;
}
```

#### 3. Parent Layout Context
```css
/* Immediate Parent */
div.card-footer.actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  width: 320px;
}
```

---

## Permissions & Privacy

* **`activeTab` & `scripting`:** Used strictly when you trigger Laxtract to inject the hover highlighter and DOM extractor into the active tab. Nothing is extracted or copied unless you click an element while inspector mode is active.
