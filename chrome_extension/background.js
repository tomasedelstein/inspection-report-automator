// Create Context Menus on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "capture-profile",
    title: "📷 Enviar Perfil a LOTBA",
    contexts: ["page", "link"]
  });

  chrome.contextMenus.create({
    id: "capture-story",
    title: "📢 Enviar Promoción (Historia/Post) a LOTBA",
    contexts: ["page"]
  });

  chrome.contextMenus.create({
    id: "capture-reg",
    title: "📝 Enviar Registro de Casino a LOTBA",
    contexts: ["page"]
  });

  chrome.contextMenus.create({
    id: "capture-login",
    title: "🎰 Enviar Ingreso/Home a LOTBA",
    contexts: ["page"]
  });

  chrome.contextMenus.create({
    id: "capture-chat",
    title: "💬 Enviar Chat de WhatsApp a LOTBA",
    contexts: ["page"]
  });

  chrome.contextMenus.create({
    id: "capture-cajero-reg",
    title: "🔑 Enviar Ingreso (Cajero) a LOTBA",
    contexts: ["page"]
  });
});

// Listen for Context Menu Click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab) return;
  
  const type = info.menuItemId === "capture-profile" ? "profile" :
               info.menuItemId === "capture-story" ? "story" :
               info.menuItemId === "capture-reg" ? "reg_img" :
               info.menuItemId === "capture-login" ? "login_img" :
               info.menuItemId === "capture-chat" ? "chat_img" : "reg_img_cajero";
               
  let fullScreen = false;
  try {
    const res = await chrome.storage.local.get("fullScreenActive");
    fullScreen = !!res.fullScreenActive;
  } catch (e) {}
               
  await processCapture(tab, type, fullScreen);
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "captureActiveTab") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs && tabs[0]) {
        try {
          await processCapture(tabs[0], request.type || "story", request.fullScreen);
          sendResponse({ success: true });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
      } else {
        sendResponse({ success: false, error: "No active tab found" });
      }
    });
    return true; // Keep message channel open for async response
  }
});

// Capture process worker
async function processCapture(tab, type, fullScreen = false) {
  let extractData = { url: "", handle: "", followers: "", fullname: "" };
  
  // Try requesting data from content script with a timeout fallback to prevent hanging
  try {
    extractData = await new Promise((resolve) => {
      let resolved = false;
      const timer = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          console.log("Content script message timed out, proceeding with fallbacks");
          resolve({ handle: "", followers: "", fullname: "" });
        }
      }, 1500);

      chrome.tabs.sendMessage(tab.id, { action: "extractData" }, (response) => {
        clearTimeout(timer);
        if (!resolved) {
          resolved = true;
          if (chrome.runtime.lastError || !response) {
            resolve({ handle: "", followers: "", fullname: "" });
          } else {
            resolve(response);
          }
        }
      });
    });
  } catch (e) {
    console.log("Could not communicate with content script: ", e);
  }
  
  // Clean values if blank (fallback to URL parsing)
  const currentUrl = extractData.url || tab.url;
  if (!extractData.handle && currentUrl.includes("instagram.com")) {
    const parts = new URL(currentUrl).pathname.split("/").filter(Boolean);
    if (parts.length > 0 && parts[0] !== "stories" && parts[0] !== "p") {
      extractData.handle = "@" + parts[0];
    }
  }

  // Get screen-share settings from storage if context menu triggered
  let isFullScreen = false;
  if (fullScreen === undefined || fullScreen === null) {
    try {
      const res = await chrome.storage.local.get("fullScreenActive");
      isFullScreen = !!res.fullScreenActive;
    } catch (e) {}
  } else {
    isFullScreen = !!fullScreen;
  }

  // Capture screen
  let screenshotUrl = "";
  try {
    if (isFullScreen) {
      // Post to Flask Local Server using OS Capture API
      const payload = {
        url: extractData.url || tab.url,
        type: type,
        handle: extractData.handle,
        fullname: extractData.fullname,
        followers: extractData.followers,
        sticker_text: extractData.stickerText || "",
        username: extractData.username || "",
        password: extractData.password || "",
        email: extractData.email || "",
        reg_method: extractData.reg_method || ""
      };

      const serverUrl = "http://localhost:5000/api/queue/add_os_capture";
      const response = await fetch(serverUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`El servidor devolvió el código ${response.status}`);
      }

      // Success native notification (chrome notification)
      chrome.action.setBadgeText({ text: "OK" });
      chrome.action.setBadgeBackgroundColor({ color: "#22c55e" });
      setTimeout(() => chrome.action.setBadgeText({ text: "" }), 3000);
      return; // Stop here, since the queue item was added directly by the server taking the screenshot
    } else {
      // Capture standard viewport
      screenshotUrl = await new Promise((resolve, reject) => {
        chrome.tabs.captureVisibleTab(null, { format: "png" }, (dataUrl) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(dataUrl);
          }
        });
      });
    }

    // Post to Flask Local Server
    const payload = {
      url: extractData.url || tab.url,
      screenshot: screenshotUrl,
      type: type,
      handle: extractData.handle,
      fullname: extractData.fullname,
      followers: extractData.followers,
      sticker_text: extractData.stickerText || "",
      username: extractData.username || "",
      password: extractData.password || "",
      email: extractData.email || "",
      reg_method: extractData.reg_method || ""
    };

    const serverUrl = "http://localhost:5000/api/queue/add";
    const response = await fetch(serverUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Server returned code ${response.status}`);
    }

    // Success native notification (chrome notification)
    chrome.action.setBadgeText({ text: "OK" });
    chrome.action.setBadgeBackgroundColor({ color: "#22c55e" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 3000);

  } catch (err) {
    console.error("Capture failure:", err);
    chrome.action.setBadgeText({ text: "ERR" });
    chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
    setTimeout(() => chrome.action.setBadgeText({ text: "" }), 3000);
    
    // Inject alert into active tab to notify user of exact error
    try {
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (msg) => { alert("Error de Captura LOTBA:\n" + msg); },
        args: [err.message || String(err)]
      });
    } catch (e) {
      console.log("Could not show error alert on tab:", e);
    }
    
    throw err;
  }
}

// Auto-detect type based on active page URL
function getCaptureTypeForUrl(url) {
  if (!url) return "story";
  if (url.includes("instagram.com") || url.includes("facebook.com")) {
    if (url.includes("/stories/") || url.includes("/p/") || url.includes("/reel/")) {
      return "story";
    }
    return "profile";
  } else if (url.includes("whatsapp.com")) {
    return "chat_img";
  } else {
    return "reg_img";
  }
}

// Listen for keyboard shortcut command
chrome.commands.onCommand.addListener((command) => {
  if (command === "capture-shortcut") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs && tabs[0]) {
        try {
          const tab = tabs[0];
          const type = getCaptureTypeForUrl(tab.url);
          
          // Get saved preference for fullscreen, default to true for shortcut capture
          let fullScreen = true;
          try {
            const res = await chrome.storage.local.get("fullScreenActive");
            if (res.fullScreenActive !== undefined) {
              fullScreen = !!res.fullScreenActive;
            }
          } catch (e) {}

          await processCapture(tab, type, fullScreen);
        } catch (err) {
          console.error("Shortcut capture error:", err);
        }
      }
    });
  }
});
