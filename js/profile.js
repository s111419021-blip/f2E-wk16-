import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, deleteDoc, doc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db } from "./firebase-client.js?v=zh-hant-1";
import { favoriteHref, staticRestaurants } from "./favorites.js?v=zh-hant-1";
import { apiUrl } from "./api-config.js?v=zh-hant-1";
import { initAccountAvatar } from "./account-avatar.js";
import { setupMobileGoogleSignIn } from "./mobile-google-signin.js?v=1";

const signInButton = document.querySelector("#profile-sign-in");
const signOutButton = document.querySelector("#profile-sign-out");
const authStatus = document.querySelector("#profile-auth-status");
const profileTitle = document.querySelector("#profile-title");
const avatar = document.querySelector("#profile-avatar");
const avatarFallback = document.querySelector("#profile-avatar-fallback");
const status = document.querySelector("#profile-favorites-status");
const list = document.querySelector("#profile-favorites-list");
let unsubscribe;
let generation = 0;
const updateAvatar = initAccountAvatar(avatar, avatarFallback);
const updateMobileSignIn = setupMobileGoogleSignIn(signInButton, authStatus);

function renderAccount(user) {
  const googleProfile = user?.providerData.find((provider) => provider.providerId === "google.com");
  const name = user?.displayName || googleProfile?.displayName || "訪客";
  profileTitle.textContent = name;
  updateAvatar(user);
  authStatus.textContent = user ? "" : "請使用 Google 登入以使用收藏功能。";
}

async function restaurantName(data, user) {
  if (data.kind === "static") return staticRestaurants[data.restaurantId];
  if (data.kind === "community") {
    const snapshot = await getDoc(doc(db, "restaurants", data.restaurantId));
    if (!snapshot.exists()) throw new Error("找不到餐廳資訊。");
    const name = snapshot.data().name;
    if (typeof name !== "string" || !name.trim()) throw new Error("無法確認餐廳名稱。");
    return name;
  }
  const token = await user.getIdToken();
  const response = await fetch(apiUrl(`/api/restaurant?view=card&id=${encodeURIComponent(data.restaurantId)}`), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  const place = await response.json();
  if (!response.ok) throw new Error(place.error || "無法取得餐廳資訊。");
  if (typeof place.displayName?.text !== "string" || !place.displayName.text.trim()) throw new Error("無法確認餐廳名稱。");
  return place.displayName.text;
}

function renderFavorites(snapshot, user, activeGeneration) {
  list.replaceChildren();
  const entries = [...snapshot.docs].sort((a, b) => (b.data().createdAt?.toMillis() || 0) - (a.data().createdAt?.toMillis() || 0));
  status.textContent = entries.length ? `已收藏 ${entries.length} 間餐廳` : "目前沒有收藏的餐廳。";
  for (const entry of entries) {
    const data = entry.data();
    const card = document.createElement("article");
    card.className = "profile-favorite-card";
    const copy = document.createElement("div");
    const label = document.createElement("span");
    label.className = "restaurant-type";
    label.textContent = "FAVORITE";
    const heading = document.createElement("h3");
    heading.textContent = "正在確認餐廳…";
    const message = document.createElement("p");
    message.className = "profile-card-status";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "profile-remove";
    remove.textContent = "♡ 取消收藏";
    remove.addEventListener("click", async () => {
      remove.disabled = true;
      try {
        await deleteDoc(entry.ref);
      } catch (error) {
        console.error("Could not remove favorite:", error);
        message.textContent = "無法取消收藏，請再試一次。";
        remove.disabled = false;
      }
    });
    copy.append(label, heading, message);
    card.append(copy, remove);
    list.append(card);

    const href = favoriteHref(data.kind, data.restaurantId);
    if (!href || entry.id !== `${data.kind}_${data.restaurantId}`) {
      heading.textContent = "餐廳資訊不正確。";
      continue;
    }
    restaurantName(data, user).then((name) => {
      if (activeGeneration !== generation || !card.isConnected) return;
      const link = document.createElement("a");
      link.href = href;
      link.textContent = name;
      heading.replaceChildren(link);
      remove.setAttribute("aria-label", `取消收藏 ${name}`);
    }).catch((error) => {
      if (activeGeneration !== generation || !card.isConnected) return;
      console.error("Could not load favorite restaurant:", error);
      heading.textContent = "無法載入餐廳資訊。";
      message.textContent = error.message;
    });
  }
}

if (!auth || !db) {
  authStatus.textContent = "需要先設定 Firebase。";
} else {
  signInButton.disabled = false;
  onAuthStateChanged(auth, (user) => {
    const activeGeneration = ++generation;
    unsubscribe?.();
    list.replaceChildren();
    signInButton.hidden = Boolean(user);
    updateMobileSignIn(user);
    signOutButton.hidden = !user;
    renderAccount(user);
    if (!user) {
      status.textContent = "登入後即可查看收藏。";
      return;
    }
    status.textContent = "正在載入收藏…";
    unsubscribe = onSnapshot(collection(db, "users", user.uid, "favorites"), (snapshot) => {
      if (activeGeneration === generation) renderFavorites(snapshot, user, activeGeneration);
    }, (error) => {
      if (activeGeneration !== generation) return;
      console.error("Could not load favorites:", error);
      list.replaceChildren();
      status.textContent = "無法載入收藏，請確認網路連線與設定。";
    });
  }, (error) => {
    generation++;
    unsubscribe?.();
    list.replaceChildren();
    renderAccount(null);
    console.error("Could not check authentication:", error);
    authStatus.textContent = "無法確認登入狀態。";
    status.textContent = "無法顯示收藏。";
  });

  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error("Could not sign in:", error);
      const messages = {
        "auth/popup-blocked": "登入視窗遭到封鎖，請允許彈出式視窗。",
        "auth/popup-closed-by-user": "登入視窗已關閉，請再試一次。",
        "auth/unauthorized-domain": "此網址未獲登入授權，請使用 localhost 或確認 Firebase 的授權網域。",
        "auth/operation-not-allowed": "Firebase 尚未啟用 Google 登入。",
      };
      authStatus.textContent = messages[error.code] || `登入失敗：${error.code || "發生錯誤"}`;
    } finally {
      signInButton.disabled = false;
    }
  });
  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Could not sign out:", error);
      authStatus.textContent = "無法登出。";
    } finally {
      signOutButton.disabled = false;
    }
  });
}
