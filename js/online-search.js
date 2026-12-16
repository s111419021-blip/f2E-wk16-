import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { collection, doc, getDocs, limit, query, writeBatch } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { auth, db, requireUser } from "./firebase-client.js?v=zh-hant-1";
import { appendPlaceAttributions, appendPlacePhoto } from "./places-common.js?v=zh-hant-1";
import { apiUrl } from "./api-config.js?v=zh-hant-1";

const onlineButton = document.querySelector("#online-search-button");
const savedButton = document.querySelector("#show-saved-button");
const onlineStatus = document.querySelector("#online-search-status");
const onlineResults = document.querySelector("#online-search-results");
const onlineList = document.querySelector("#online-search-list");
const validId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,256}$/.test(id);
let version = 0;

async function requestApi(path, token) {
  const response = await fetch(apiUrl(path), {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "無法取得 Google 地圖資訊。");
  return data;
}

async function searchPlaces(token) {
  const places = [];
  const ids = new Set();
  const tokens = new Set();
  let pageToken = "";
  do {
    const suffix = pageToken ? `?pageToken=${encodeURIComponent(pageToken)}` : "";
    const data = await requestApi(`/api/restaurants${suffix}`, token);
    if (!Array.isArray(data.places)) {
      if (data.places !== undefined) throw new Error("搜尋結果格式不正確。");
    } else {
      for (const place of data.places) {
        if (!validId(place.id)) throw new Error("搜尋結果的識別碼不正確。");
        if (!ids.has(place.id) && places.length < 30) {
          ids.add(place.id);
          places.push(place);
        }
      }
    }
    pageToken = data.nextPageToken || "";
    if (pageToken && tokens.has(pageToken)) throw new Error("無法載入搜尋結果頁面。");
    if (pageToken) tokens.add(pageToken);
  } while (pageToken && places.length < 30 && tokens.size < 60);
  if (pageToken && places.length < 30) throw new Error("搜尋結果頁數超過上限。");
  return places;
}

async function savePlaceIds(places) {
  if (!db) throw new Error("需要先設定 Firebase。");
  if (!places.length) return;
  const batch = writeBatch(db);
  for (const place of places) {
    batch.set(doc(db, "savedPlaces", place.id), { placeId: place.id });
  }
  await batch.commit();
}

async function runConcurrent(items, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      await worker(items[index], index);
    }
  }));
}

function createCard(place, container, token) {
  container.className = "google-place-card";
  const photo = document.createElement("figure");
  const link = document.createElement("a");
  link.className = "restaurant-link";
  link.href = `restaurant-detail.html?id=${encodeURIComponent(place.id)}`;
  const card = document.createElement("article");
  card.className = "restaurant-card";
  const copy = document.createElement("div");
  copy.className = "restaurant-card-copy";
  const label = document.createElement("span");
  label.className = "restaurant-type";
  label.textContent = "GOOGLE MAPS";
  const name = document.createElement("h3");
  name.textContent = place.displayName?.text || "沒有名稱";
  const address = document.createElement("p");
  address.textContent = place.formattedAddress || "沒有地址資訊";
  const arrow = document.createElement("span");
  arrow.className = "restaurant-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  copy.append(label, name, address);
  card.append(copy, arrow);
  link.append(card);
  container.replaceChildren(photo, link);
  appendPlaceAttributions(container, place.attributions);
  return appendPlacePhoto(photo, place.photos?.[0], token);
}

async function displayPlaces(places, token, currentVersion) {
  onlineList.replaceChildren();
  onlineResults.hidden = false;
  const slots = places.map(() => {
    const slot = document.createElement("div");
    onlineList.append(slot);
    return slot;
  });
  await runConcurrent(places, async (place, index) => {
    if (currentVersion !== version) return;
    await createCard(place, slots[index], token);
  });
}

async function loadSavedPlaces(user, currentVersion) {
  try {
    onlineStatus.textContent = "正在載入已儲存的餐廳…";
    const snapshot = await getDocs(query(collection(db, "savedPlaces"), limit(30)));
    if (currentVersion !== version) return;
    if (snapshot.empty) {
      onlineStatus.textContent = "目前沒有已儲存的餐廳。";
      return;
    }
    const token = await user.getIdToken();
    onlineList.replaceChildren();
    onlineResults.hidden = false;
    const slots = snapshot.docs.map(() => {
      const slot = document.createElement("div");
      slot.textContent = "正在載入餐廳資訊…";
      onlineList.append(slot);
      return slot;
    });
    let failures = 0;
    await runConcurrent(snapshot.docs, async (saved, index) => {
      if (currentVersion !== version) return;
      try {
        if (!validId(saved.id)) throw new Error("餐廳識別碼不正確。");
        const place = await requestApi(`/api/restaurant?view=card&id=${encodeURIComponent(saved.id)}`, token);
        if (currentVersion !== version) return;
        if (!validId(place.id) || place.id !== saved.id) throw new Error("餐廳資訊不正確。");
        await createCard(place, slots[index], token);
      } catch (error) {
        failures++;
        console.error("Could not load saved place:", error);
        slots[index].textContent = `無法載入餐廳資訊：${error.message}`;
      }
    });
    if (currentVersion === version) {
      onlineStatus.textContent = failures
        ? `${snapshot.size} 間餐廳中有 ${failures} 間無法載入。`
        : `已顯示 ${snapshot.size} 間儲存的餐廳。`;
    }
  } catch (error) {
    console.error("Could not load saved places:", error);
    if (currentVersion === version) onlineStatus.textContent = `無法載入已儲存的餐廳：${error.message}`;
  }
}

if (auth && db) {
  onAuthStateChanged(auth, (user) => {
    ++version;
    onlineList.replaceChildren();
    onlineResults.hidden = true;
    onlineStatus.textContent = user
      ? "按下按鈕後會搜尋 Google 或顯示已儲存的餐廳。"
      : "搜尋與顯示已儲存的餐廳前請先登入。";
  }, (error) => {
    console.error("Authentication state failed:", error);
    onlineStatus.textContent = "無法確認登入狀態。";
  });
}

savedButton.addEventListener("click", async () => {
  savedButton.disabled = true;
  const currentVersion = ++version;
  try {
    const user = await requireUser();
    if (currentVersion === version) await loadSavedPlaces(user, currentVersion);
  } catch (error) {
    console.error("Could not display saved places:", error);
    if (currentVersion === version) onlineStatus.textContent = `無法載入已儲存的餐廳：${error.message}`;
  } finally {
    savedButton.disabled = false;
  }
});

onlineButton.addEventListener("click", async () => {
  onlineButton.disabled = true;
  const currentVersion = ++version;
  onlineStatus.textContent = "搜尋中…";
  onlineResults.hidden = true;
  onlineList.replaceChildren();

  try {
    const user = await requireUser();
    const token = await user.getIdToken();
    const places = await searchPlaces(token);
    if (currentVersion !== version) return;
    if (!places.length) {
      onlineStatus.textContent = "找不到餐廳。";
      return;
    }
    await savePlaceIds(places);
    if (currentVersion !== version) return;
    onlineStatus.textContent = `已儲存 ${places.length} 間餐廳，正在載入照片…`;
    await displayPlaces(places, token, currentVersion);
    if (currentVersion === version) onlineStatus.textContent = `已儲存 ${places.length} 間餐廳。`;
  } catch (error) {
    console.error("Could not search or save places:", error);
    if (currentVersion === version) {
      onlineStatus.textContent = location.protocol === "file:"
        ? "請透過本機伺服器開啟網站以使用搜尋。"
        : `搜尋或儲存失敗：${error.message}`;
    }
  } finally {
    onlineButton.disabled = false;
  }
});
