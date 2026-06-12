// Listen for start capture message from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "startCapture" && request.streamId) {
    captureScreen(request.streamId);
    sendResponse({ success: true });
  }
});

// Notify background.js that we are loaded and ready
chrome.runtime.sendMessage({ action: "capturePageReady" });

function captureScreen(streamId) {
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      mandatory: {
        chromeMediaSource: "desktop",
        chromeMediaSourceId: streamId
      }
    }
  }).then((stream) => {
    // Create a temporary video element to receive the screen stream
    const video = document.createElement("video");
    video.srcObject = stream;
    video.onloadedmetadata = () => {
      video.play();
      // Wait a moment (600ms) to ensure stream is active and rendering
      setTimeout(() => {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);
        
        const dataUrl = canvas.toDataURL("image/png");
        
        // Stop all tracks to release the screen stream
        stream.getTracks().forEach(track => track.stop());
        
        // Message screenshot back to background.js
        chrome.runtime.sendMessage({
          action: "screenshotCaptured",
          screenshotUrl: dataUrl
        });
      }, 600);
    };
  }).catch((err) => {
    console.error("getUserMedia error:", err);
    chrome.runtime.sendMessage({
      action: "screenshotFailed",
      error: err.message
    });
  });
}
