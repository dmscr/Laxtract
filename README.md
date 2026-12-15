# Laxtract

<img width="1024" height="1024" alt="image" src="https://github.com/user-attachments/assets/70d2006e-b6f0-414c-a371-b19786907ec7" />


![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Size](https://img.shields.io/badge/Size-Tiny-lightgrey)


**DOM-to-Prompt Context Extractor** for Chrome. Click any live element on a webpage to extract pruned HTML, non-default computed CSS, and parent flex/grid/positioning rules as a compact, token-efficient Markdown prompt—copied straight to your clipboard for AI coding assistants.

---

## Why Laxtract?

Copying raw HTML and full DevTools style panels into an LLM wastes context window tokens on framework noise, inline `<svg>` paths, and browser defaults. Laxtract is built specifically for debugging layout and styling issues with LLMs:

* **Token-lean HTML pruning:** Strips `<script>`, `<style>`, `<noscript>`, and `<template>` tags, collapses `<svg>` internals to `[...]`, replaces `data:` image URIs with `[base64-image]`, keeps high-signal attributes (`id`, `class`, `href`, `src`, `type`, `placeholder`, `role`, `disabled`, `checked`), and caps traversal depth.
* **Diff-based computed CSS:** Compares `getComputedStyle` against a clean element of the same tag inside a hidden `<iframe>` so default browser values and redundant `none`/`auto`/`0px` rules are filtered out.
* **Parent layout context:** Captures up to three ancestor levels—always including the immediate parent plus flex, grid, or positioned containers—so layout bugs caused by parent constraints are visible to the model.
* **On-demand injection:** Uses `activeTab` and `scripting` in Manifest V3 to inject `content.js` and `content.css` only when triggered, leaving untouched tabs alone.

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

## Installation (Unpacked)

1. Place `manifest.json`, `background.js`, `content.js`, `content.css`, and `icon.png` inside a `laxtract/` directory.
2. Open Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `laxtract/` folder.

---

## Usage

1. Navigate to the target page (`http://` or `https://`; Chrome blocks extension scripts on `chrome://` and `edge://` pages).
2. Click the **Laxtract** toolbar icon or press **`Alt + Shift + X`**.
3. Move your cursor to highlight elements with the overlay and selector/size badge.
4. **Click** the target element to copy the formatted Markdown prompt to your clipboard (with a `document.execCommand("copy")` fallback if `navigator.clipboard.writeText` is unavailable). Press **`Esc`** to exit without copying.
5. Paste (`Ctrl + V` / `Cmd + V`) into your LLM chat alongside your prompt.

---

## Example Output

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
```

---

## Permissions & Notes

* **`activeTab` & `scripting`:** Required to inject the inspector overlay and extraction script into the active tab on demand.
* **Token estimate:** The toast notification estimates tokens at roughly `Math.ceil(charCount / 4)` for quick reference.
