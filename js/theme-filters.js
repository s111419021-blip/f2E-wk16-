function normalize(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replaceAll("台", "臺").trim();
}

export function getThemeTags(restaurant) {
  const address = typeof restaurant.address === "string" ? restaurant.address : "";
  const location = address.match(/^(.+?[市縣])(.+?[區鄉鎮市])/);
  const city = location ? location[1].replaceAll("台", "臺") : "";
  const district = location ? location[2] : "";
  const theme = typeof restaurant.petTheme === "string" ? restaurant.petTheme : "";
  const animals = [];
  if (/猫|貓|cat/i.test(theme)) animals.push("貓");
  if (/犬|狗|dog/i.test(theme)) animals.push("狗");

  const description = `${restaurant.name || ""} ${theme}`;
  const food = [];
  if (/caf[eéè]|coffee|咖啡|珈琲|カフェ/i.test(description)) food.push("咖啡");
  if (/brunch|早午餐/i.test(description)) food.push("早午餐");
  if (/pizza|披薩|ピザ/i.test(description)) food.push("披薩");
  if (/甜食|甜點|dessert/i.test(description)) food.push("甜點");
  if (!food.length) food.push("未確認");

  return { city, district, theme, animals, food };
}

export function matchesThemeFilters(restaurant, tags, filters) {
  const search = normalize(filters.search);
  const searchable = normalize([
    restaurant.name, restaurant.address, tags.city, tags.district, tags.theme,
    ...tags.animals, ...tags.food,
  ].join(" "));
  return (!search || searchable.includes(search))
    && (!filters.city || tags.city === filters.city)
    && (!filters.district || tags.district === filters.district)
    && (!filters.animal || tags.animals.includes(filters.animal))
    && (!filters.food || tags.food.includes(filters.food));
}
