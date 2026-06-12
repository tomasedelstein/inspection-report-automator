// Listen for requests from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "extractData") {
    const data = extractSocialMediaData();
    sendResponse(data);
  }
});

// Helper to scrape metadata from Instagram and Facebook
function extractSocialMediaData() {
  const result = {
    url: window.location.href,
    handle: "",
    followers: "",
    fullname: "",
    stickerText: "",
    username: "",
    password: "",
    email: "",
    reg_method: "one_click"
  };

  try {
    const url = window.location.href;

    if (url.includes("instagram.com")) {
      // 1. Extract Handle / Username
      const pageTitle = document.title || "";
      const handleMatch = pageTitle.match(/@([a-zA-Z0-9._]+)/);
      if (handleMatch) {
        result.handle = "@" + handleMatch[1];
      } else {
        // Fallback to URL path parsing
        const pathSegments = new URL(url).pathname.split("/").filter(Boolean);
        if (pathSegments.length > 0) {
          if (pathSegments[0] === "stories" && pathSegments[1]) {
            result.handle = "@" + pathSegments[1];
          } else if (pathSegments[0] !== "p" && pathSegments[0] !== "reel") {
            result.handle = "@" + pathSegments[0];
          }
        }
      }

      // 2. Extract Followers
      // Fallback 1: Query DOM anchor pointing to /followers/ (verify it is not a mutual follower link)
      const followersLink = Array.from(document.querySelectorAll('a[href*="/followers/"]')).find(a => {
        const href = a.getAttribute('href') || '';
        return !href.includes('/mutual/') && !href.includes('mutual_');
      });
      if (followersLink) {
        // Try to get precise title count if available (e.g. title="283.421")
        const spanWithTitle = followersLink.querySelector('span[title]');
        if (spanWithTitle) {
          const titleVal = spanWithTitle.getAttribute('title').trim();
          if (/^\d+[\d.,]*$/.test(titleVal)) {
            result.followers = titleVal;
          }
        }
        
        if (!result.followers) {
          const text = followersLink.innerText || followersLink.textContent || "";
          const match = text.match(/(\d+[\d.,]*(?:\s*(?:mil|millon|millones|k|m|b))?)/i);
          if (match) {
            result.followers = match[1].trim();
          }
        }
      }
      
      // Fallback 2: Look at meta description tags with flexible Spanish/English regex (prevent boundary crossing by matching non-spaces)
      if (!result.followers) {
        const metaDesc = document.querySelector('meta[name="description"]') || 
                         document.querySelector('meta[property="og:description"]');
        if (metaDesc) {
          const content = metaDesc.getAttribute("content") || "";
          const followersMatch = content.match(/(\d+[\d.,]*(?:\s*(?:mil|millon|millones|k|m|b))?)\s*(?:de\s*)?(?:followers|seguidores)/i);
          if (followersMatch) {
            result.followers = followersMatch[1].trim();
          }
        }
      }

      // Fallback 3: DOM scan for any element containing number + seguidores/followers (useful for logged out or mobile web)
      if (!result.followers) {
        const candidates = Array.from(document.querySelectorAll('span, a, li, p, div'));
        for (const el of candidates) {
          if (el.children.length > 2) continue; // Skip complex blocks
          const text = (el.innerText || el.textContent || "").trim();
          if (/seguidores|followers/i.test(text)) {
            const match = text.match(/(\d+[\d.,]*(?:\s*(?:mil|millon|millones|k|m|b))?)\s*(?:de\s*)?(?:followers|seguidores)/i);
            if (match) {
              result.followers = match[1].trim();
              break;
            }
          }
        }
      }

      // 3. Extract Full Name
      const metaTitle = document.querySelector('meta[property="og:title"]') ||
                        document.querySelector('meta[name="title"]');
      const titleText = metaTitle ? (metaTitle.getAttribute("content") || "") : pageTitle;
      if (titleText) {
        const nameMatch = titleText.match(/^([^\(]+)\s*\(@/);
        if (nameMatch) {
          result.fullname = nameMatch[1].trim();
        }
      }

      // 4. Extract Story Link Sticker Text (require link to redirect via l.instagram.com with non-empty text)
      if (url.includes("/stories/")) {
        const storyLinks = Array.from(document.querySelectorAll('a')).filter(a => {
          const href = a.getAttribute('href') || '';
          const text = (a.innerText || a.textContent || "").trim();
          return href && href.includes('l.instagram.com') && text.length > 0;
        });
        if (storyLinks.length > 0) {
          result.stickerText = (storyLinks[0].innerText || storyLinks[0].textContent || "").trim();
        }
      }
      
    } else if (url.includes("facebook.com")) {
      // Facebook Profile parsing helper
      const pageTitle = document.title || "";
      result.fullname = pageTitle.replace(" | Facebook", "").trim();
      
      // Attempt to extract page handle
      const pathSegments = new URL(url).pathname.split("/").filter(Boolean);
      if (pathSegments.length > 0 && pathSegments[0] !== "profile.php") {
        result.handle = pathSegments[0];
      }
    } else {
      // For generic web pages (e.g. casinos), default the fullname to the document title
      result.fullname = document.title || "";
      
      // Scrape any typed credentials inside the registration inputs on the screen using a scoring system
      try {
        const inputs = Array.from(document.querySelectorAll('input'));
        
        let usernameScore = 0;
        let emailScore = 0;
        let passwordScore = 0;
        
        inputs.forEach(input => {
          const val = (input.value || "").trim();
          if (!val || val.length < 2) return; // Ignore empty or single-char inputs
          
          const type = (input.getAttribute('type') || '').toLowerCase();
          const name = (input.getAttribute('name') || '').toLowerCase();
          const id = (input.getAttribute('id') || '').toLowerCase();
          const placeholder = (input.getAttribute('placeholder') || '').toLowerCase();
          const ariaLabel = (input.getAttribute('aria-label') || '').toLowerCase();
          const className = (input.getAttribute('class') || '').toLowerCase();
          
          const searchStr = `${name} ${id} ${placeholder} ${ariaLabel} ${className}`;
          
          // Password matching
          if (type === 'password' || searchStr.includes('password') || searchStr.includes('contraseña') || searchStr.includes('clave')) {
            if (passwordScore <= 100) {
              result.password = val;
              passwordScore = 100;
            }
          }
          // Email matching
          else if (type === 'email' || searchStr.includes('email') || searchStr.includes('correo') || searchStr.includes('mail') || val.includes('@')) {
            if (emailScore <= 100) {
              result.email = val;
              emailScore = 100;
            }
          }
          // Username / Phone matching
          else {
            let currentScore = 0;
            if (searchStr.includes('username') || searchStr.includes('usuario') || searchStr.includes('login') || searchStr.includes('nick')) {
              currentScore = 100;
            } else if (searchStr.includes('phone') || searchStr.includes('tel') || searchStr.includes('celular') || type === 'tel') {
              currentScore = 90;
            } else if (type === 'text') {
              currentScore = 10; // generic fallback text input
            }
            
            // Exclude interface junk values like language, search or code fields
            const isJunk = val === 'en' || val === 'es' || val === 'ar' || val === 'true' || val === 'false' || 
                            searchStr.includes('search') || searchStr.includes('buscar') || searchStr.includes('lang') || 
                            searchStr.includes('idioma') || searchStr.includes('promo');
            
            if (currentScore > 0 && !isJunk && currentScore > usernameScore) {
              result.username = val;
              usernameScore = currentScore;
            }
          }
        });
        
        if (result.email) {
          result.reg_method = "email";
        } else if (result.username && (/^\+?[\d\s-]{8,}$/.test(result.username) || usernameScore === 90)) {
          result.reg_method = "phone";
        }
      } catch (err) {
        console.error("Error reading typed credentials from inputs:", err);
      }
    }
  } catch (err) {
    console.error("Error extracting LOTBA web page metadata:", err);
  }

  return result;
}
