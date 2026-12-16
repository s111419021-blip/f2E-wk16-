import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { deleteDoc, doc, onSnapshot, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db } from "./firebase-client.js?v=zh-hant-1";

export const staticRestaurants = {
  restaurant1: "莫平方 m² café",
  restaurant2: "好運站",
  restaurant3: "MAO MAO LEE",
  restaurant4: "貳氖福商行",
  restaurant5: "Takeout Burger&Cafe",
  restaurant6: "貓嶼 Cat Island",
  restaurant7: "狗窩 GoWoof",
  restaurant8: "此木CIMU",
  restaurant9: "Spaccie Coffee",
  restaurant10: "御子柴｜Mikoshiba",
};

export function favoriteHref(kind, restaurantId) {
  if (typeof restaurantId !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(restaurantId)) return null;
  if (kind === "static") return Object.hasOwn(staticRestaurants, restaurantId) ? `restaurant.html?id=${encodeURIComponent(restaurantId)}` : null;
  if (kind === "community") return `restaurant-detail.html?source=community&id=${encodeURIComponent(restaurantId)}`;
  if (kind === "place") return `restaurant-detail.html?id=${encodeURIComponent(restaurantId)}`;
  return null;
}

export function favoriteRef(user, kind, restaurantId) {
  if (!favoriteHref(kind, restaurantId)) throw new Error("餐廳識別碼不正確。");
  return doc(db, "users", user.uid, "favorites", `${kind}_${restaurantId}`);
}

export function initFavoriteButton(kind, restaurantId) {
  const button = document.querySelector("#favorite-button");
  const status = document.querySelector("#favorite-status");
  if (!button || !status) throw new Error("找不到收藏按鈕。");
  button.hidden = false;
  if (!auth || !db) {
    status.textContent = "使用收藏功能需要設定 Firebase。";
    return;
  }
  if (!favoriteHref(kind, restaurantId)) {
    status.textContent = "餐廳識別碼不正確。";
    return;
  }
  let unsubscribe;
  let selected = false;
  let currentUser = null;
  let busy = false;
  let ready = false;
  let generation = 0;
  onAuthStateChanged(auth, (user) => {
    generation++;
    unsubscribe?.();
    currentUser = user;
    selected = false;
    busy = false;
    ready = false;
    button.disabled = true;
    button.textContent = "♡ 收藏";
    button.setAttribute("aria-pressed", "false");
    if (!user) {
      status.textContent = "請先從個人頁面登入以使用收藏功能。";
      return;
    }
    status.textContent = "正在確認收藏…";
    const activeGeneration = generation;
    unsubscribe = onSnapshot(favoriteRef(user, kind, restaurantId), (snapshot) => {
      if (activeGeneration !== generation) return;
      selected = snapshot.exists();
      ready = true;
      button.textContent = selected ? "♥ 取消收藏" : "♡ 收藏";
      button.setAttribute("aria-pressed", String(selected));
      button.disabled = busy;
      status.textContent = "";
    }, (error) => {
      if (activeGeneration !== generation) return;
      console.error("Could not read favorite:", error);
      ready = false;
      button.disabled = true;
      status.textContent = "無法載入收藏。";
    });
  }, (error) => {
    generation++;
    unsubscribe?.();
    currentUser = null;
    button.disabled = true;
    console.error("Could not check authentication:", error);
    status.textContent = "無法確認登入狀態。";
  });
  button.addEventListener("click", async () => {
    const user = currentUser;
    if (!user || busy) return;
    const activeGeneration = generation;
    busy = true;
    button.disabled = true;
    try {
      const ref = favoriteRef(user, kind, restaurantId);
      if (selected) {
        await deleteDoc(ref);
      } else {
        await runTransaction(db, async (transaction) => {
          if (!(await transaction.get(ref)).exists()) {
            transaction.set(ref, { kind, restaurantId, createdAt: serverTimestamp() });
          }
        });
      }
    } catch (error) {
      console.error("Could not update favorite:", error);
      if (activeGeneration === generation) status.textContent = "無法更新收藏，請確認網路連線與設定。";
    } finally {
      if (activeGeneration === generation) {
        busy = false;
        button.disabled = !ready;
      }
    }
  });
}
