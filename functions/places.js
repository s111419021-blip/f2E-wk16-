function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

async function requestPlaces(res, url, fields, options = {}) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) {
    sendJson(res, 503, { error: "尚未設定 API 金鑰。" });
    return;
  }
  if (/[^\x21-\x7e]/.test(key)) {
    console.error("Places API key contains invalid characters.");
    sendJson(res, 503, { error: "API 金鑰包含無效字元，請重新設定。" });
    return;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        ...(fields ? { "X-Goog-FieldMask": fields } : {}),
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      console.error(`Places API request failed: HTTP ${response.status}`);
      const details = await response.text();
      console.error("Places API error details:", details.replaceAll(key, "[REDACTED]"));
      sendJson(res, 502, { error: `Google 地圖搜尋錯誤（HTTP ${response.status}），請確認 API 設定。` });
      return;
    }
    sendJson(res, 200, await response.json());
  } catch (error) {
    console.error("Places API request failed:", error.message);
    if (typeof error.cause?.code === "string" && /^[A-Z0-9_]+$/.test(error.cause.code)) {
      console.error("Places API connection error code:", error.cause.code);
    }
    sendJson(res, 502, { error: "無法連線至 Google 地圖。" });
  }
}

async function handlePlaces(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "不允許此請求。" });
    return;
  }

  if (url.pathname === "/api/restaurants") {
    const pageToken = url.searchParams.get("pageToken");
    if (pageToken && pageToken.length > 4096) {
      sendJson(res, 400, { error: "頁面資訊不正確。" });
      return;
    }
    await requestPlaces(
      res,
      "https://places.googleapis.com/v1/places:searchText",
      "nextPageToken,places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.attributions,places.photos",
      {
        method: "POST",
        body: JSON.stringify({
          textQuery: "台灣 寵物友善餐廳",
          languageCode: "zh-TW",
          regionCode: "TW",
          pageSize: 20,
          ...(pageToken ? { pageToken } : {}),
        }),
      },
    );
  } else if (url.pathname === "/api/restaurant-match") {
    const name = url.searchParams.get("name");
    const address = url.searchParams.get("address");
    if (!name || !address || name.length > 200 || address.length > 300) {
      sendJson(res, 400, { error: "店名或地址不正確。" });
      return;
    }
    await requestPlaces(
      res,
      "https://places.googleapis.com/v1/places:searchText",
      "places.displayName,places.formattedAddress,places.attributions,places.photos",
      {
        method: "POST",
        body: JSON.stringify({
          textQuery: `${name} ${address}`,
          languageCode: "zh-TW",
          regionCode: "TW",
          pageSize: 5,
        }),
      },
    );
  } else if (url.pathname === "/api/restaurant") {
    const id = url.searchParams.get("id");
    if (!id || !/^[A-Za-z0-9_-]{1,256}$/.test(id)) {
      sendJson(res, 400, { error: "餐廳識別碼不正確。" });
      return;
    }
    const fields = url.searchParams.get("view") === "card"
      ? "id,displayName,formattedAddress,googleMapsUri,attributions,photos"
      : "displayName,formattedAddress,googleMapsUri,attributions,nationalPhoneNumber,regularOpeningHours,websiteUri,photos";
    await requestPlaces(
      res,
      `https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=zh-TW`,
      fields,
    );
  } else if (url.pathname === "/api/photo") {
    const name = url.searchParams.get("name");
    if (!name || name.length > 2048 || !/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(name)) {
      sendJson(res, 400, { error: "照片識別碼不正確。" });
      return;
    }
    const width = url.searchParams.get("size") === "large" ? 800 : 400;
    await requestPlaces(
      res,
      `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true`,
      null,
    );
  } else {
    sendJson(res, 404, { error: "找不到所需資料。" });
  }
}

module.exports = { handlePlaces, sendJson };
