const translations = new Map([
  ["猫カフェ", "貓咪咖啡廳"],
  ["店犬", "店狗"],
  ["店猫", "店貓"],
  ["猫をモチーフにした空間", "貓咪主題空間"],
  ["店猫と店犬", "店貓與店狗"],
  ["ペットの同伴可否・条件は未確認です。必ず店舗に直接ご確認ください。", "寵物是否可以同行及相關條件尚未確認，請務必直接向店家詢問。"],
  ["紹介記事ではペット同伴不可とされています。現在の条件は店舗にご確認ください。", "介紹文章指出不可攜帶寵物，目前的規定請向店家確認。"],
]);

export function translateCuratedRestaurant(restaurant) {
  if (restaurant.source !== "curated-pet-themed") return restaurant;
  return {
    ...restaurant,
    petTheme: translations.get(restaurant.petTheme) || restaurant.petTheme,
    petPolicy: translations.get(restaurant.petPolicy) || restaurant.petPolicy,
  };
}
