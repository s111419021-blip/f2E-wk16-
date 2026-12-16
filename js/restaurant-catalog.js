import { collection, getDocs } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { db } from "./firebase-client.js?v=zh-hant-1";
import { initRestaurantCard } from "./restaurant-card-actions.js?v=zh-hant-1";

const list = document.querySelector("#restaurant-list");
const status = document.querySelector("#restaurant-catalog-status");

if (!list || !status) {
  throw new Error("餐廳目錄缺少清單或狀態提示元素。");
}

const fallbackLinks = [...list.querySelectorAll(".restaurant-link")].map((link) => link.cloneNode(true));
let cardCleanups = [];

function initCards() {
  cardCleanups = [...list.querySelectorAll(".restaurant-link")].map((link) =>
    initRestaurantCard(link, "static", getRestaurantId(link)));
}

function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

function getRestaurantId(link) {
  return new URL(link.href, location.href).searchParams.get("id");
}

function readFallback(link) {
  const image = link.querySelector("img");
  return {
    name: link.querySelector("h3")?.textContent.trim() || "",
    cardType: link.querySelector(".restaurant-type")?.textContent.trim() || "PET FRIENDLY",
    cardImage: image?.getAttribute("src") || "",
    cardAlt: image?.alt || "",
    tags: [...link.querySelectorAll(".theme-tag")].map((tag) => tag.textContent.trim()),
  };
}

function makeRestaurantLink(id, data, fallback) {
  const name = typeof data.name === "string" && data.name.trim() ? data.name.trim() : fallback?.name;
  const cardImage = typeof data.cardImage === "string" && data.cardImage.trim()
    ? data.cardImage.trim()
    : fallback?.cardImage;
  if (!name || !cardImage) return null;

  const tags = Array.isArray(data.tags)
    ? data.tags.filter((tag) => typeof tag === "string" && tag.trim()).map((tag) => tag.trim())
    : fallback?.tags || [];
  const link = document.createElement("a");
  link.className = "restaurant-link";
  link.href = `restaurant.html?id=${encodeURIComponent(id)}`;

  const card = document.createElement("article");
  card.className = "restaurant-card";
  const image = document.createElement("img");
  image.src = cardImage;
  const cloudAlt = typeof data.cardAlt === "string" ? data.cardAlt : "";
  image.alt = fallback?.cardImage === cardImage && /[\u3040-\u30ff]/.test(cloudAlt)
    ? fallback.cardAlt
    : cloudAlt || fallback?.cardAlt || name;
  image.loading = "lazy";

  const copy = document.createElement("div");
  copy.className = "restaurant-card-copy";
  const type = document.createElement("span");
  type.className = "restaurant-type";
  type.textContent = typeof data.cardType === "string" && data.cardType.trim()
    ? data.cardType.trim()
    : fallback?.cardType || "PET FRIENDLY";
  const heading = document.createElement("h3");
  heading.textContent = name;
  const tagList = document.createElement("div");
  tagList.className = "theme-tags";
  tagList.setAttribute("aria-label", "餐廳標籤");
  tags.forEach((tag) => {
    const item = document.createElement("span");
    item.className = "theme-tag";
    item.textContent = tag;
    tagList.append(item);
  });
  copy.append(type, heading, tagList);

  const arrow = document.createElement("span");
  arrow.className = "restaurant-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  card.append(image, copy, arrow);
  link.append(card);
  return link;
}

async function loadCatalog() {
  if (!db) {
    initCards();
    showStatus("Firebase 設定不可用，目前顯示既有餐廳清單。");
    return;
  }

  try {
    const snapshot = await getDocs(collection(db, "restaurantCatalog"));
    if (snapshot.empty) {
      initCards();
      showStatus("雲端餐廳目錄尚未建立，目前顯示既有清單。");
      return;
    }

    const records = new Map(snapshot.docs.map((item) => [item.id, item.data()]));
    const rendered = [];
    const consumed = new Set();
    const invalidRecords = [];

    fallbackLinks.forEach((template, index) => {
      const id = getRestaurantId(template);
      if (!id) return;
      const data = records.get(id) || {};
      if (data.published === false) {
        consumed.add(id);
        return;
      }
      if (records.has(id)) consumed.add(id);
      const link = makeRestaurantLink(id, data, readFallback(template));
      if (!link) {
        invalidRecords.push(id);
        return;
      }
      rendered.push({
        link,
        order: Number.isFinite(data.order) ? data.order : index,
        index,
      });
    });

    let extraIndex = fallbackLinks.length;
    snapshot.docs.forEach((item) => {
      if (consumed.has(item.id)) return;
      const data = item.data();
      if (data.published === false) return;
      const link = makeRestaurantLink(item.id, data, null);
      if (!link) {
        invalidRecords.push(item.id);
        return;
      }
      rendered.push({
        link,
        order: Number.isFinite(data.order) ? data.order : extraIndex,
        index: extraIndex++,
      });
    });

    rendered.sort((left, right) => left.order - right.order || left.index - right.index);
    cardCleanups.forEach((cleanup) => cleanup());
    list.replaceChildren(...rendered.map(({ link }) => link));
    initCards();

    if (invalidRecords.length) {
      showStatus(`有 ${invalidRecords.length} 筆雲端餐廳資料缺少必要欄位，請檢查 name 和 cardImage。`);
    } else if (!rendered.length) {
      showStatus("目前沒有已公開的餐廳資料。");
    } else {
      status.hidden = true;
      status.textContent = "";
    }
  } catch (error) {
    console.error("Could not load restaurant catalog:", error);
    if (!cardCleanups.length) initCards();
    showStatus("無法連接雲端餐廳目錄，目前顯示既有清單。");
  }
}

loadCatalog();
