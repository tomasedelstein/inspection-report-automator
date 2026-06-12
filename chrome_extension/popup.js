document.addEventListener("DOMContentLoaded", async () => {
  const statusBadge = document.getElementById("connectionStatus");
  const btnCapture = document.getElementById("btnCapture");
  const feedbackText = document.getElementById("feedbackText");
  const captureType = document.getElementById("captureType");
  const fullScreenCapture = document.getElementById("fullScreenCapture");

  const serverUrl = "http://localhost:5000/api/queue/list";

  // Check if server is running
  try {
    const response = await fetch(serverUrl);
    if (response.ok) {
      statusBadge.textContent = "● Conectado a Servidor LOTBA";
      statusBadge.classList.remove("status-disconnected");
      statusBadge.classList.add("status-connected");
    } else {
      throw new Error();
    }
  } catch (err) {
    statusBadge.textContent = "● Servidor LOTBA Desconectado";
    statusBadge.classList.remove("status-connected");
    statusBadge.classList.add("status-disconnected");
    btnCapture.disabled = true;
    feedbackText.textContent = "Por favor, inicia la aplicación ejecutando run.bat antes de usar la extensión.";
    feedbackText.style.color = "#f43f5e";
    return;
  }

  // Load and bind screen capture settings
  try {
    const res = await chrome.storage.local.get("fullScreenActive");
    fullScreenCapture.checked = !!res.fullScreenActive;
  } catch (e) {}

  fullScreenCapture.addEventListener("change", (e) => {
    chrome.storage.local.set({ fullScreenActive: e.target.checked });
  });

  // Pre-select capture type based on active tab URL
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs && tabs[0]) {
      const url = tabs[0].url || "";
      if (url.includes("instagram.com") || url.includes("facebook.com")) {
        if (url.includes("/stories/")) {
          captureType.value = "story";
        } else if (url.includes("/p/") || url.includes("/reel/")) {
          captureType.value = "story";
        } else {
          captureType.value = "profile";
        }
        feedbackText.textContent = "Detectado Instagram/Facebook. Listo para capturar.";
        feedbackText.style.color = "#22d3ee";
      } else if (url.includes("whatsapp.com")) {
        captureType.value = "chat_img";
        feedbackText.textContent = "Detectado WhatsApp. Listo para capturar chat.";
        feedbackText.style.color = "#22c55e";
      } else {
        captureType.value = "reg_img";
        feedbackText.textContent = "Listo para capturar sitio web de juego/casino.";
        feedbackText.style.color = "#eab308";
      }
    }
  });

  // Handle Capture Trigger
  btnCapture.addEventListener("click", () => {
    btnCapture.disabled = true;
    btnCapture.textContent = "Procesando captura...";
    feedbackText.textContent = "Capturando pantalla y recolectando datos...";
    feedbackText.style.color = "#94a3b8";

    const isFullScreen = fullScreenCapture.checked;

    if (isFullScreen) {
      chrome.runtime.sendMessage({
        action: "captureActiveTab",
        type: captureType.value,
        fullScreen: true
      });
      // Close the popup window immediately so it's not captured by python screenshot
      window.close();
    } else {
      chrome.runtime.sendMessage({
        action: "captureActiveTab",
        type: captureType.value,
        fullScreen: false
      }, (response) => {
        if (response && response.success) {
          feedbackText.textContent = "✓ Captura enviada a la bandeja de entrada.";
          feedbackText.style.color = "#22c55e";
          btnCapture.textContent = "¡Enviado!";
          setTimeout(() => window.close(), 1200);
        } else {
          const errMsg = response ? response.error : "Conexión rechazada por el servidor.";
          feedbackText.textContent = `✗ Error: ${errMsg}`;
          feedbackText.style.color = "#f43f5e";
          btnCapture.disabled = false;
          btnCapture.textContent = "📷 Capturar y Enviar";
        }
      });
    }
  });
});
