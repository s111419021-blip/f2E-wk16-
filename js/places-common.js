import { apiUrl } from "./api-config.js?v=zh-hant-1";

export function safeHttpsUrl(value) {
  if (typeof value !== "string") return null;
  if (value.startsWith("//")) value = `https:${value}`;
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" ? url.href : null;
}

export async function appendPlacePhoto(container, photo, token, size = "small") {
  const source = safeHttpsUrl(photo?.googleMapsUri);
  if (!photo?.name || !source) {
    container.textContent = "沒有照片或照片來源資訊。";
    return;
  }

  container.textContent = "正在載入照片…";
  try {
    const params = new URLSearchParams({ name: photo.name, size });
    const response = await fetch(apiUrl(`/api/photo?${params}`), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "無法取得照片。");
    const imageUrl = safeHttpsUrl(data.photoUri);
    if (!imageUrl) throw new Error("照片網址不正確。");

    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = "Google 地圖餐廳照片";
    image.loading = "lazy";
    const credit = document.createElement("figcaption");
    credit.className = "photo-credit";
    const googleLogo = document.createElement("img");
    googleLogo.src = "img/google-maps-attribution.png";
    googleLogo.alt = "Google Maps";
    googleLogo.className = "photo-google-attribution";
    const sourceLink = document.createElement("a");
    sourceLink.href = source;
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.textContent = "在 Google 地圖查看照片";
    credit.append(googleLogo, sourceLink);
    for (const author of photo.authorAttributions || []) {
      if (!author.displayName) continue;
      const authorLink = document.createElement(safeHttpsUrl(author.uri) ? "a" : "span");
      if (authorLink.tagName === "A") {
        authorLink.href = safeHttpsUrl(author.uri);
        authorLink.target = "_blank";
        authorLink.rel = "noopener noreferrer";
      }
      const avatar = safeHttpsUrl(author.photoUri);
      if (avatar) {
        const avatarImage = document.createElement("img");
        avatarImage.src = avatar;
        avatarImage.alt = "";
        avatarImage.className = "photo-author-avatar";
        authorLink.append(avatarImage);
      }
      authorLink.append(document.createTextNode(author.displayName));
      credit.append(document.createTextNode(" · "), authorLink);
    }
    image.addEventListener("error", () => {
      image.replaceWith(document.createTextNode("無法顯示照片。"));
    }, { once: true });
    container.replaceChildren(image, credit);
  } catch (error) {
    console.error("Could not load Google Maps photo:", error);
    container.textContent = `無法載入照片：${error.message}`;
  }
}

export function appendPlaceAttributions(container, attributions = []) {
  attributions.forEach((attribution) => {
    if (!attribution.provider) return;
    const credit = document.createElement("p");
    credit.className = "online-card-credit";
    const href = safeHttpsUrl(attribution.providerUri);
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = attribution.provider;
      credit.append(link);
    } else {
      credit.textContent = attribution.provider;
    }
    container.append(credit);
  });
}
