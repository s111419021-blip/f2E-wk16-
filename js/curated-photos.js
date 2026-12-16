import { apiUrl } from "./api-config.js?v=zh-hant-1";
import { safeHttpsUrl } from "./places-common.js?v=zh-hant-1";

function normalizePlaceText(value) {
  return value.normalize("NFKC").toLowerCase().replaceAll("台", "臺").replace(/[^\p{L}\p{N}]/gu, "");
}

function isMatchingPlace(place, restaurant) {
  if (typeof place?.displayName?.text !== "string" || typeof place.formattedAddress !== "string") return false;
  const name = normalizePlaceText(restaurant.name);
  const candidateName = normalizePlaceText(place.displayName.text);
  const addressParts = restaurant.address.match(/^(.+?[市縣])(.+?[區鄉鎮市])(.+?號)/);
  if (name.length < 3 || !addressParts) return false;
  const candidateAddress = normalizePlaceText(place.formattedAddress);
  const street = addressParts[3].replace(/^.*?里/, "");
  return candidateName.includes(name)
    && [addressParts[1], addressParts[2], street]
      .every((part) => candidateAddress.includes(normalizePlaceText(part)));
}

export async function findCuratedPlaceWithPhotos(restaurant, token) {
  if (typeof restaurant.name !== "string" || typeof restaurant.address !== "string" || !restaurant.address) {
    throw new Error("缺少店名或地址，無法比對照片。");
  }
  const params = new URLSearchParams({ name: restaurant.name, address: restaurant.address });
  const response = await fetch(apiUrl(`/api/restaurant-match?${params}`), {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "無法取得 Google 地圖照片。");
  if (data.places !== undefined && !Array.isArray(data.places)) throw new Error("搜尋結果格式不正確。");
  const matches = (data.places || []).filter((place) => isMatchingPlace(place, restaurant));
  if (matches.length !== 1) throw new Error("無法確定店名與地址相符的餐廳。");
  const place = matches[0];
  if (place.photos !== undefined && !Array.isArray(place.photos)) throw new Error("照片資訊格式不正確。");
  if (!place.photos?.length) return null;
  const photos = place.photos.filter((photo) => typeof photo?.name === "string" && photo.name && safeHttpsUrl(photo.googleMapsUri));
  if (!photos.length) throw new Error("無法確認可用照片的來源。");
  return { ...place, photos };
}
