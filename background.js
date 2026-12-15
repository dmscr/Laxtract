chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_LAXTRACT" });
  } catch (err) {
    // Content script not injected yet; inject CSS and JS now
    await chrome.scripting.insertCSS({
      target: { tabId: tab.id },
      files: ["content.css"]
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
    // Activate immediately after injection
    await chrome.tabs.sendMessage(tab.id, { action: "TOGGLE_LAXTRACT" });
  }
});
