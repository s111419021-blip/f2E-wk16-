import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { auth } from "./firebase-client.js?v=zh-hant-1";
import { initAccountAvatar } from "./account-avatar.js";

const updateAvatar = initAccountAvatar(
  document.querySelector("#header-avatar"),
  document.querySelector("#header-avatar-fallback")
);

if (auth) onAuthStateChanged(auth, updateAvatar);
