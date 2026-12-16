const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { handlePlaces, sendJson } = require("./places");

initializeApp({ projectId: "pet-moment-2d27e" });

const pagesOrigin = process.env.GITHUB_PAGES_ORIGIN;
if (pagesOrigin && !/^https:\/\/[a-z0-9-]+\.github\.io$/i.test(pagesOrigin)) {
  throw new Error("GITHUB_PAGES_ORIGIN must be an HTTPS GitHub Pages origin.");
}

exports.api = onRequest({ secrets: ["GOOGLE_MAPS_API_KEY"], maxInstances: 2, cors: pagesOrigin || false }, async (req, res) => {
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  if (!match) {
    sendJson(res, 401, { error: "請使用 Google 登入。" });
    return;
  }
  try {
    const token = await getAuth().verifyIdToken(match[1]);
    if (token.firebase?.sign_in_provider !== "google.com") {
      sendJson(res, 403, { error: "請使用 Google 登入。" });
      return;
    }
  } catch (error) {
    console.error("Firebase token verification failed:", error.code || error.message);
    sendJson(res, 401, { error: "無法確認登入狀態，請重新登入。" });
    return;
  }
  await handlePlaces(req, res);
});
