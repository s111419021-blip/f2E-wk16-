import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, startAfter, where } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db, requireUser } from "./firebase-client.js?v=zh-hant-1";
import { findCuratedPlaceWithPhotos } from "./curated-photos.js?v=zh-hant-1";
import { getThemeTags, matchesThemeFilters } from "./theme-filters.js?v=zh-hant-1";
import { translateCuratedRestaurant } from "./curated-text.js?v=zh-hant-1";
import { initAccountAvatar } from "./account-avatar.js";
import { initRestaurantCard } from "./restaurant-card-actions.js?v=zh-hant-1";
import { setupMobileGoogleSignIn } from "./mobile-google-signin.js?v=1";

const signInButton = document.querySelector("#sign-in");
const authStatus = document.querySelector("#community-auth-status");
const status = document.querySelector("#community-status");
const form = document.querySelector("#community-form");
const list = document.querySelector("#community-list");
const filterForm = document.querySelector("#theme-filters");
const filterStatus = document.querySelector("#theme-filter-status");
const search = document.querySelector("#theme-search");
const city = document.querySelector("#theme-city");
const district = document.querySelector("#theme-district");
const animal = document.querySelector("#theme-animal");
const food = document.querySelector("#theme-food");
const reset = document.querySelector("#theme-reset");
const updateAvatar = initAccountAvatar(document.querySelector("#home-avatar"), document.querySelector("#home-avatar-fallback"));
const updateMobileSignIn = setupMobileGoogleSignIn(signInButton, authStatus);
const filters = { search: "", city: "", district: "", animal: "", food: "" };
let themeCards = [];
let loadVersion = 0;
let cardCleanups = [];

function clearCommunityCards() {
  cardCleanups.forEach((cleanup) => cleanup());
  cardCleanups = [];
  list.replaceChildren();
}

function updateOptions(group, key, values) {
  const options = [...new Set(values.filter(Boolean))];
  if (!options.includes(filters[key])) filters[key] = "";
  group.replaceChildren();
  ["", ...options].forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = value || "全部";
    button.dataset.value = value;
    button.setAttribute("aria-pressed", String(filters[key] === value));
    group.append(button);
  });
}

function updateFilterButtons() {
  const sorted = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-Hant"));
  updateOptions(city, "city", sorted(themeCards.map(({ tags }) => tags.city)));
  updateOptions(district, "district", sorted(themeCards
    .filter(({ tags }) => !filters.city || tags.city === filters.city)
    .map(({ tags }) => tags.district)));
  updateOptions(animal, "animal", ["貓", "狗"]);
  updateOptions(food, "food", ["咖啡", "早午餐", "披薩", "甜點", "未確認"]);
}

function applyFilters() {
  let count = 0;
  for (const { link, data, tags } of themeCards) {
    const item = link.closest(".restaurant-card-item") || link;
    item.hidden = !matchesThemeFilters(data, tags, filters);
    if (!item.hidden) count++;
  }
  filterStatus.textContent = `已確認照片的主題餐廳：共 ${themeCards.length} 間，顯示 ${count} 間。`;
}

[[city, "city"], [district, "district"], [animal, "animal"], [food, "food"]].forEach(([group, key]) => {
  group.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !group.contains(button)) return;
    filters[key] = button.dataset.value;
    updateFilterButtons();
    [...group.children].find((item) => item.dataset.value === filters[key])?.focus();
    applyFilters();
  });
});
search.addEventListener("input", () => {
  filters.search = search.value;
  applyFilters();
});
reset.addEventListener("click", () => {
  search.value = "";
  Object.keys(filters).forEach((key) => { filters[key] = ""; });
  updateFilterButtons();
  applyFilters();
});

async function loadCommunity(user) {
  const currentVersion = ++loadVersion;
  filterForm.disabled = true;
  filterStatus.textContent = user ? "正在確認主題餐廳照片…" : "登入後可搜尋有照片的主題餐廳。";
  const candidates = [];
  let cursor;
  let hasMore = true;
  while (candidates.length < 30 && hasMore) {
    const constraints = [orderBy("createdAt", "desc")];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(30));
    const snapshot = await getDocs(query(collection(db, "restaurants"), ...constraints));
    for (const restaurant of snapshot.docs) {
      if (restaurant.data().source !== "taoyuan-open-data-2026") candidates.push(restaurant);
      if (candidates.length === 30) break;
    }
    hasMore = snapshot.size === 30;
    cursor = snapshot.docs[snapshot.docs.length - 1];
  }
  const curatedSnapshot = await getDocs(query(collection(db, "restaurants"), where("source", "==", "curated-pet-themed")));
  const candidateIds = new Set(candidates.map((restaurant) => restaurant.id));
  curatedSnapshot.docs.forEach((restaurant) => {
    if (!candidateIds.has(restaurant.id)) candidates.push(restaurant);
  });
  let failures = 0;
  const visible = new Array(candidates.length).fill(false);
  const curated = candidates.map((restaurant, index) => ({ restaurant, index }))
    .filter(({ restaurant }) => restaurant.data().source === "curated-pet-themed");
  candidates.forEach((restaurant, index) => {
    if (restaurant.data().source !== "curated-pet-themed") visible[index] = true;
  });
  if (user && curated.length) {
    const token = await user.getIdToken();
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(4, curated.length) }, async () => {
      while (next < curated.length && currentVersion === loadVersion) {
        const { restaurant, index } = curated[next++];
        try {
          visible[index] = Boolean(await findCuratedPlaceWithPhotos(restaurant.data(), token));
        } catch (error) {
          failures++;
          console.error("Could not check restaurant photos:", restaurant.id, error);
        }
      }
    }));
  }
  if (currentVersion !== loadVersion) return;
  const restaurants = candidates.filter((_, index) => visible[index]);
  clearCommunityCards();
  themeCards = [];
  restaurants.forEach((restaurant) => {
    const data = translateCuratedRestaurant(restaurant.data());
    const link = document.createElement("a");
    link.className = "restaurant-link";
    link.href = `restaurant-detail.html?source=community&id=${encodeURIComponent(restaurant.id)}`;
    const card = document.createElement("article");
    card.className = "restaurant-card";
    const icon = document.createElement("span");
    icon.className = "online-card-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "✦";
    const copy = document.createElement("div");
    copy.className = "restaurant-card-copy";
    const label = document.createElement("span");
    label.className = "restaurant-type";
    label.textContent = data.source === "curated-pet-themed" ? "PET THEME" : "COMMUNITY";
    const name = document.createElement("h3");
    name.textContent = data.name;
    const address = document.createElement("p");
    address.textContent = data.address;
    const arrow = document.createElement("span");
    arrow.className = "restaurant-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    copy.append(label, name, address);
    if (data.source === "curated-pet-themed") {
      const theme = document.createElement("p");
      theme.textContent = `${data.petTheme}（最新資訊請向店家確認）`;
      copy.append(theme);
      const tags = getThemeTags(data);
      const tagList = document.createElement("div");
      tagList.className = "theme-tags";
      [tags.city, tags.district, tags.theme, ...tags.food.map((value) => `餐飲：${value}`)]
        .filter(Boolean).forEach((value) => {
          const tag = document.createElement("span");
          tag.className = "theme-tag";
          tag.textContent = value;
          tagList.append(tag);
        });
      copy.append(tagList);
      themeCards.push({ link, data, tags });
    }
    card.append(icon, copy, arrow);
    link.append(card);
    list.append(link);
    cardCleanups.push(initRestaurantCard(link, "community", restaurant.id));
  });
  updateFilterButtons();
  if (user) {
    filterForm.disabled = false;
    applyFilters();
  }
  if (!user && curated.length) {
    status.textContent = "登入後可確認並顯示有 Google 地圖照片的主題餐廳。";
  } else if (failures) {
    status.textContent = "";
  } else {
    status.textContent = restaurants.length ? "" : "目前沒有可顯示的餐廳。";
  }
}

if (!auth || !db) {
  authStatus.textContent = "需要先設定 Firebase。";
} else {
  signInButton.disabled = false;
  onAuthStateChanged(auth, (user) => {
    updateAvatar(user);
    signInButton.hidden = Boolean(user);
    updateMobileSignIn(user);
    form.hidden = !user;
    authStatus.textContent = user ? "已使用 Google 登入。" : "投稿或查看主題餐廳前請先登入。";
    clearCommunityCards();
    status.textContent = "正在確認餐廳照片…";
    const loading = loadCommunity(user);
    const currentVersion = loadVersion;
    loading.catch((error) => {
      console.error("Could not load community restaurants:", error);
      if (currentVersion === loadVersion) {
        status.textContent = "無法載入投稿餐廳。";
        filterStatus.textContent = "無法載入主題餐廳，請重新整理後再試。";
      }
    });
  }, (error) => {
    console.error("Authentication state failed:", error);
    updateAvatar(null);
    authStatus.textContent = "無法確認登入狀態。";
  });
  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    authStatus.textContent = "請確認 Google 登入視窗。";
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      console.error("Google sign-in failed:", error);
      const messages = {
        "auth/popup-blocked": "登入視窗遭到封鎖，請在瀏覽器中允許彈出式視窗。",
        "auth/popup-closed-by-user": "登入視窗已關閉，請再試一次。",
        "auth/cancelled-popup-request": "登入請求已取消，請再試一次。",
        "auth/unauthorized-domain": "Firebase 未允許此網站網址。",
        "auth/operation-not-allowed": "Firebase 尚未啟用 Google 登入。",
      };
      authStatus.textContent = messages[error.code] || `登入失敗（${error.code || "發生錯誤"}）。`;
    } finally {
      signInButton.disabled = false;
    }
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const user = await requireUser();
      const values = new FormData(form);
      const name = String(values.get("name") || "").trim();
      const address = String(values.get("address") || "").trim();
      const petPolicy = String(values.get("petPolicy") || "").trim();
      if (!name || !address || !petPolicy) throw new Error("請填寫所有欄位。");
      const restaurant = {
        name, address, petPolicy, createdBy: user.uid, createdAt: serverTimestamp(),
      };
      for (const key of ["openingHours", "phone", "menu"]) {
        const value = String(values.get(key) || "").trim();
        if (value) restaurant[key] = value;
      }
      await addDoc(collection(db, "restaurants"), restaurant);
      form.reset();
      try {
        await loadCommunity(user);
        status.textContent = "餐廳已新增。";
      } catch (error) {
        console.error("Could not refresh community restaurants:", error);
        status.textContent = "餐廳已新增，但無法更新列表。";
      }
    } catch (error) {
      console.error("Could not add restaurant:", error);
      status.textContent = error.code === "permission-denied"
        ? "無法新增餐廳，請確認登入狀態及 Firebase 資料庫規則。"
        : `無法新增餐廳：${error.message}`;
    } finally {
      submit.disabled = false;
    }
  });
}
