import { GoogleAuthProvider, signInWithCredential } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { auth } from "./firebase-client.js?v=zh-hant-1";

const clientId = "587132784859-5j8ngmj0h986ajsg6506lmeri99itool.apps.googleusercontent.com";
const supportedOrigins = new Set([
  "https://s111419021-blip.github.io",
  "https://pet-moment-2d27e.firebaseapp.com",
  "https://pet-moment-2d27e.web.app",
]);

export function setupMobileGoogleSignIn(button, status) {
  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!isAppleMobile || !supportedOrigins.has(location.origin) || !auth) return () => {};

  const container = document.createElement("div");
  container.hidden = true;
  button.insertAdjacentElement("afterend", container);
  let ready = false;
  let user = null;
  const update = (currentUser) => {
    user = currentUser;
    container.hidden = !ready || Boolean(user);
    button.hidden = ready || Boolean(user);
  };
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.onload = () => {
    if (!window.google?.accounts?.id) {
      status.textContent = "無法載入手機登入，請重新整理後再試。";
      console.error("Google Identity Services did not initialize.");
      return;
    }
    window.google.accounts.id.initialize({
      client_id: clientId,
      ux_mode: "popup",
      itp_support: true,
      callback: async (response) => {
        try {
          if (!response.credential) throw new Error("Google 未提供登入憑證。");
          await signInWithCredential(auth, GoogleAuthProvider.credential(response.credential));
        } catch (error) {
          console.error("Could not sign in with Google:", error);
          status.textContent = "Google 登入失敗，請重新整理後再試。";
        }
      },
    });
    window.google.accounts.id.renderButton(container, {
      theme: "outline",
      size: "large",
      text: "signin_with",
      locale: "zh_TW",
    });
    ready = true;
    update(user);
  };
  script.onerror = () => {
    console.error("Could not load Google Identity Services.");
    status.textContent = "無法載入手機登入，請檢查網路連線。";
  };
  document.head.append(script);
  return update;
}
