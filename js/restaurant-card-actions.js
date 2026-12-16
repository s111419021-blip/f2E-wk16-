import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { average, collection, count, deleteDoc, getAggregateFromServer, onSnapshot, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db } from "./firebase-client.js?v=zh-hant-1";
import { favoriteHref, favoriteRef } from "./favorites.js?v=zh-hant-1";
import { registerRestaurantCard, setRestaurantRating } from "./restaurant-sort.js?v=zh-hant-1";
import { sampleReview } from "./sample-reviews.js?v=zh-hant-1";

const cards = new Set();
let user = null;
let favorites = new Set();
let favoritesReady = false;
let authGeneration = 0;
let unsubscribeFavorites;
let favoriteError = "";

function renderFavorite(entry) {
  const selected = favorites.has(`${entry.kind}_${entry.id}`);
  entry.button.setAttribute("aria-pressed", String(selected));
  entry.button.setAttribute("aria-label", `${selected ? "取消收藏" : "收藏"} ${entry.name}`);
  entry.button.title = selected ? "取消收藏" : "加入收藏";
  entry.button.disabled = entry.busy || !favoritesReady || !entry.valid;
  if (favoriteError) entry.status.textContent = favoriteError;
}

if (auth && db) {
  onAuthStateChanged(auth, (currentUser) => {
    authGeneration++;
    unsubscribeFavorites?.();
    user = currentUser;
    favorites = new Set();
    favoriteError = "";
    favoritesReady = !user;
    cards.forEach((entry) => {
      entry.status.textContent = "";
      renderFavorite(entry);
    });
    if (!user) return;
    const generation = authGeneration;
    unsubscribeFavorites = onSnapshot(collection(db, "users", user.uid, "favorites"), (snapshot) => {
      if (generation !== authGeneration) return;
      favorites = new Set(snapshot.docs.map((item) => item.id));
      favoritesReady = true;
      const previousError = favoriteError;
      favoriteError = "";
      cards.forEach((entry) => {
        if (previousError && entry.status.textContent === previousError) entry.status.textContent = "";
        renderFavorite(entry);
      });
    }, (error) => {
      if (generation !== authGeneration) return;
      console.error("Could not load favorites:", error);
      favoritesReady = false;
      favoriteError = "無法載入收藏。";
      cards.forEach(renderFavorite);
    });
  }, (error) => {
    console.error("Could not check authentication:", error);
    authGeneration++;
    unsubscribeFavorites?.();
    user = null;
    favoritesReady = false;
    favoriteError = "無法確認登入狀態。";
    cards.forEach(renderFavorite);
  });
} else {
  favoriteError = "使用收藏功能需要設定 Firebase。";
}

export function initRestaurantCard(link, kind, id) {
  const card = link.querySelector(".restaurant-card");
  const copy = link.querySelector(".restaurant-card-copy");
  const name = link.querySelector("h3")?.textContent.trim();
  if (!card || !copy || !name) throw new Error("餐廳卡片缺少必要資訊。");

  const wrapper = document.createElement("div");
  wrapper.className = "restaurant-card-item";
  wrapper.hidden = link.hidden;
  link.replaceWith(wrapper);
  wrapper.append(link);
  registerRestaurantCard(wrapper);

  const rating = document.createElement("span");
  rating.className = "restaurant-card-rating";
  rating.hidden = true;
  copy.append(rating);

  const button = document.createElement("button");
  button.type = "button";
  button.className = "restaurant-card-favorite";
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5 4.2 13A5.2 5.2 0 0 1 11.6 5.7l.4.4.4-.4A5.2 5.2 0 0 1 19.8 13Z"></path></svg>';
  const status = document.createElement("p");
  status.className = "restaurant-card-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  wrapper.append(button, status);

  const entry = { kind, id, name, button, status, busy: false, valid: Boolean(favoriteHref(kind, id)) };
  cards.add(entry);
  renderFavorite(entry);
  if (!entry.valid) status.textContent = "餐廳識別碼不正確。";

  button.addEventListener("click", async () => {
    if (!user) {
      status.textContent = "請先從個人頁面登入以使用收藏功能。";
      return;
    }
    if (entry.busy || !favoritesReady) return;
    const activeUser = user;
    const generation = authGeneration;
    const selected = favorites.has(`${kind}_${id}`);
    entry.busy = true;
    status.textContent = "";
    renderFavorite(entry);
    try {
      const ref = favoriteRef(activeUser, kind, id);
      if (selected) {
        await deleteDoc(ref);
      } else {
        await runTransaction(db, async (transaction) => {
          if (!(await transaction.get(ref)).exists()) {
            transaction.set(ref, { kind, restaurantId: id, createdAt: serverTimestamp() });
          }
        });
      }
    } catch (error) {
      console.error("Could not update favorite:", error);
      if (generation === authGeneration) status.textContent = "無法更新收藏。";
    } finally {
      entry.busy = false;
      renderFavorite(entry);
    }
  });

  if (db && entry.valid) {
    const reviews = collection(db, "restaurantReviews", `${kind}_${id}`, "reviews");
    getAggregateFromServer(reviews, { average: average("rating"), count: count() }).then((snapshot) => {
      if (!wrapper.isConnected) return;
      const result = snapshot.data();
      if (!result.count) {
        const sample = sampleReview(kind, id);
        if (sample) {
          rating.textContent = `★ ${sample.rating.toFixed(1)}（示範）`;
          rating.setAttribute("aria-label", `示範評分，滿分 5 分中的 ${sample.rating} 分`);
          rating.hidden = false;
          document.querySelector("#restaurant-sample-note").hidden = false;
          setRestaurantRating(wrapper, sample.rating);
        }
        return;
      }
      if (typeof result.average !== "number" || !Number.isFinite(result.average)) {
        throw new Error("評分資料不正確。");
      }
      rating.textContent = `★ ${result.average.toFixed(1)}（${result.count}）`;
      rating.setAttribute("aria-label", `滿分 5 分中的 ${result.average.toFixed(1)} 分，${result.count} 則評論`);
      rating.hidden = false;
      setRestaurantRating(wrapper, result.average);
    }).catch((error) => {
      if (!wrapper.isConnected) return;
      console.error("Could not load restaurant rating:", error);
      rating.textContent = "無法載入評分。";
      rating.hidden = false;
    });
  } else if (!db) {
    rating.textContent = "無法載入評分。";
    rating.hidden = false;
  }

  return () => cards.delete(entry);
}
