import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { db, requireUser } from "./firebase-client.js?v=zh-hant-1";
import { appendPlaceAttributions, appendPlacePhoto, safeHttpsUrl } from "./places-common.js?v=zh-hant-1";
import { apiUrl } from "./api-config.js?v=zh-hant-1";
import { initFavoriteButton } from "./favorites.js?v=zh-hant-1";
import { initReviews } from "./reviews.js?v=zh-hant-1";
import { translateCuratedRestaurant } from "./curated-text.js?v=zh-hant-1";

const detailStatus = document.querySelector("#detail-status");
const detailResult = document.querySelector("#detail-result");
const id = new URLSearchParams(location.search).get("id");
const source = new URLSearchParams(location.search).get("source");

function updateRestaurantDetails(name, address, policy, theme) {
  document.querySelector("#detail-heading").textContent = `${name} 餐廳資訊`;
  document.querySelector("#detail-address").textContent = address || "暫無資訊";
  document.querySelector("#detail-address-summary").textContent = address || "暫無資訊";
  document.querySelector("#detail-policy-summary").textContent = policy || "請向店家確認。";
  document.querySelector("#detail-policy").textContent = policy || "請向店家確認。";
  document.querySelector("#detail-theme-heading").textContent = theme || "餐廳介紹";
  document.querySelector("#detail-theme").textContent = theme
    ? `${name} 的寵物主題：${theme}`
    : "餐廳特色請參考資料來源。";
  const tagline = document.querySelector("#detail-tagline");
  tagline.textContent = theme || "";
  tagline.hidden = !theme;
}

function updateMap(address, restaurantName) {
  const map = document.querySelector("#detail-map");
  if (!address) {
    map.hidden = true;
    map.closest(".visit-info").classList.add("map-unavailable");
    return;
  }
  map.src = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  map.title = `${restaurantName} 地圖`;
}

async function loadRestaurant() {
  if (!id || !/^[A-Za-z0-9_-]{1,256}$/.test(id)) {
    detailStatus.textContent = "餐廳識別碼不正確，請從列表重新選擇。";
    return;
  }

  try {
    if (source === "community") {
      if (!db) throw new Error("需要先設定 Firebase。");
      const snapshot = await getDoc(doc(db, "restaurants", id));
      if (!snapshot.exists()) throw new Error("找不到餐廳。");
      const restaurant = translateCuratedRestaurant(snapshot.data());
      document.title = `${restaurant.name}｜Pet Moments`;
      initFavoriteButton("community", id);
      document.querySelector("#detail-title").textContent = restaurant.name;
      updateRestaurantDetails(restaurant.name, restaurant.address, restaurant.petPolicy, restaurant.petTheme);
      const isUserSubmission = !restaurant.source && Boolean(restaurant.createdBy);
      document.body.classList.toggle("user-submitted-restaurant", isUserSubmission);
      document.querySelector("#detail-summary-category").textContent = isUserSubmission ? "特色／寵物同行條件" : "特色";
      document.querySelector("#detail-policy-summary").textContent = restaurant.petTheme || (isUserSubmission ? restaurant.petPolicy : "") || "目前沒有特色資訊。";
      ["#detail-theme-eyebrow", "#detail-theme-heading", "#detail-theme"].forEach((selector) => {
        document.querySelector(selector).hidden = true;
      });
      document.querySelector("#services").setAttribute("aria-labelledby", "detail-access-heading");
      updateMap(restaurant.address, restaurant.name);
      document.querySelector("#detail-policy-row").hidden = isUserSubmission || !restaurant.petPolicy;
      document.querySelector("#detail-phone-row").hidden = !isUserSubmission;
      document.querySelector("#detail-hours-row").hidden = !isUserSubmission;
      document.querySelector("#detail-menu-row").hidden = !isUserSubmission;
      if (isUserSubmission) {
        document.querySelector("#detail-phone").textContent = restaurant.phone || "未提供";
        document.querySelector("#detail-hours").textContent = restaurant.openingHours || "未提供";
        const menu = document.querySelector("#detail-menu");
        const menuText = typeof restaurant.menu === "string" ? restaurant.menu.trim() : "";
        const menuUrl = safeHttpsUrl(menuText);
        if (menuUrl) {
          const link = document.createElement("a");
          link.href = menuUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "查看菜單";
          menu.replaceChildren(link);
        } else {
          menu.textContent = menuText || "未提供";
        }
      }
      document.querySelector("#detail-photos").hidden = true;
      if (restaurant.source === "curated-pet-themed") {
        const attribution = document.querySelector("#detail-attributions");
        const sourceUrl = safeHttpsUrl(restaurant.sourceUrl);
        if (sourceUrl) {
          const sourceLink = document.createElement("a");
          sourceLink.href = sourceUrl;
          sourceLink.target = "_blank";
          sourceLink.rel = "noopener noreferrer";
          sourceLink.textContent = "查看資料來源";
          attribution.append("資料來源：", sourceLink);
        } else {
          attribution.textContent = "無法確認資料來源。";
        }
      }
      if (restaurant.source === "taoyuan-open-data-2026") {
        const sourceLink = document.createElement("a");
        sourceLink.href = "https://data.gov.tw/dataset/170831";
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        sourceLink.textContent = "桃園市政府農業局（2026年）「桃園市寵物友善空間名單」（無版本編號）";
        const licenseLink = document.createElement("a");
        licenseLink.href = "https://data.gov.tw/license";
        licenseLink.target = "_blank";
        licenseLink.rel = "noopener noreferrer";
        licenseLink.textContent = "政府資料開放授權條款－第1版";
        const attribution = document.querySelector("#detail-attributions");
        attribution.append("資料來源：", sourceLink, "。本資料依", licenseLink, "使用。");
        const meal = document.createElement("p");
        const mealSource = safeHttpsUrl(restaurant.petMealSource);
        if (mealSource) {
          const mealLink = document.createElement("a");
          mealLink.href = mealSource;
          mealLink.target = "_blank";
          mealLink.rel = "noopener noreferrer";
          const year = Number.isInteger(restaurant.petMealSourceYear) ? `${restaurant.petMealSourceYear} 年` : "";
          mealLink.textContent = `${year}介紹文章`;
          meal.append("寵物餐點：", mealLink, "曾有記載，目前供應情況請向店家確認。");
        } else {
          meal.textContent = "寵物餐點：尚未確認，請向店家詢問。";
        }
        attribution.append(meal);
      }
      detailResult.hidden = false;
      initReviews("community", id);
      if (restaurant.source === "taoyuan-open-data-2026") {
        detailStatus.textContent = "資料來自桃園市政府開放資料，最新資訊請向店家確認。";
      } else if (restaurant.source === "curated-pet-themed") {
        detailStatus.textContent = "本餐廳資訊依據公開資料整理，營業狀況及店內動物請向店家確認。";
      } else {
        detailStatus.textContent = "此資訊由使用者投稿。";
      }
      return;
    }
    const user = await requireUser();
    const token = await user.getIdToken();
    const response = await fetch(apiUrl(`/api/restaurant?id=${encodeURIComponent(id)}`), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const place = await response.json();
    if (!response.ok) throw new Error(place.error || "無法取得餐廳資訊。");

    const name = place.displayName?.text || "沒有名稱";
    initFavoriteButton("place", id);
    document.title = `${name}｜Pet Moments`;
    document.querySelector("#detail-title").textContent = name;
    updateRestaurantDetails(name, place.formattedAddress, "", place.editorialSummary?.text || "");
    updateMap(place.formattedAddress, name);
    document.querySelector("#detail-policy-row").hidden = true;
    document.querySelector("#detail-phone-row").hidden = false;
    document.querySelector("#detail-hours-row").hidden = false;
    document.querySelector("#detail-phone").textContent = place.nationalPhoneNumber || "暫無資訊";

    const hours = document.querySelector("#detail-hours");
    const days = place.regularOpeningHours?.weekdayDescriptions;
    if (days?.length) {
      const list = document.createElement("ul");
      list.className = "online-detail-hours";
      days.forEach((day) => {
        const item = document.createElement("li");
        item.textContent = day;
        list.append(item);
      });
      hours.append(list);
    } else {
      hours.textContent = "暫無資訊";
    }

    const links = document.querySelector("#detail-links");
    [
      [place.googleMapsUri, "在 Google 地圖中查看"],
      [place.websiteUri, "餐廳網站"],
    ].forEach(([value, label]) => {
      const href = safeHttpsUrl(value);
      if (!href) return;
      const link = document.createElement("a");
      link.className = "button button-dark";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = label;
      links.append(link);
    });
    appendPlaceAttributions(document.querySelector("#detail-attributions"), place.attributions);
    detailResult.hidden = false;
    initReviews("place", id);
    detailStatus.textContent = "";
    const photos = document.querySelector("#detail-photos");
    const detailPhotos = (place.photos || []).slice(1, 3);
    if (detailPhotos.length) {
      photos.hidden = false;
      document.querySelector("#detail-empty-gallery").hidden = true;
    } else {
      document.querySelector("#detail-empty-gallery").hidden = false;
    }
    await Promise.all(detailPhotos.map(async (photo) => {
      const figure = document.createElement("figure");
      photos.append(figure);
      await appendPlacePhoto(figure, photo, token, "large");
    }));
  } catch (error) {
    detailStatus.textContent = `無法載入餐廳資訊：${error.message}`;
  }
}

loadRestaurant();

