export function sampleReview(kind, restaurantId) {
  if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return null;

  const hash = [...`${kind}_${restaurantId}`].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0);
  return {
    rating: 3 + hash % 3,
    comment: "這是用於測試顯示的示範評論，並非真實用戶的心得。",
  };
}
