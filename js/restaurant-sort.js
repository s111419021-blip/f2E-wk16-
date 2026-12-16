const select = document.querySelector("#restaurant-sort");
const lists = [...document.querySelectorAll("#restaurant-list, #community-list")];
const entries = new WeakMap();
let nextIndex = 0;
let scheduled = false;

function sortLists() {
  scheduled = false;
  for (const list of lists) {
    const focused = list.contains(document.activeElement) ? document.activeElement : null;
    const items = [...list.children].filter((item) => entries.has(item));
    const sorted = [...items].sort((a, b) => {
      const left = entries.get(a);
      const right = entries.get(b);
      if (select.value !== "default") {
        if (left.rating === null && right.rating !== null) return 1;
        if (left.rating !== null && right.rating === null) return -1;
        if (left.rating !== null && right.rating !== null && left.rating !== right.rating) {
          return select.value === "high" ? right.rating - left.rating : left.rating - right.rating;
        }
      }
      return left.index - right.index;
    });
    sorted.forEach((item, index) => {
      const current = list.children[index];
      if (current !== item) list.insertBefore(item, current || null);
    });
    if (focused && focused.isConnected && document.activeElement !== focused) {
      focused.focus({ preventScroll: true });
    }
  }
}

function scheduleSort() {
  if (scheduled || !select || select.value === "default") return;
  scheduled = true;
  queueMicrotask(sortLists);
}

if (select) select.addEventListener("change", sortLists);

export function registerRestaurantCard(wrapper) {
  entries.set(wrapper, { index: nextIndex++, rating: null });
  scheduleSort();
}

export function setRestaurantRating(wrapper, rating) {
  const entry = entries.get(wrapper);
  if (!entry) throw new Error("排序餐廳尚未登記。");
  entry.rating = rating;
  scheduleSort();
}
