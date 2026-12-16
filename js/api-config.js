// Set this to the deployed Cloud Function URL before publishing on GitHub Pages.
const githubPagesApiBase = "";

export function apiUrl(path) {
  if (!path.startsWith("/api/")) throw new Error("API 路徑不正確。");
  if (!location.hostname.endsWith(".github.io")) return path;
  if (!githubPagesApiBase) throw new Error("尚未設定 GitHub Pages 照片 API。");
  const base = new URL(githubPagesApiBase);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
    throw new Error("照片 API 網址不正確。");
  }
  return `${base.href.replace(/\/$/, "")}${path}`;
}
