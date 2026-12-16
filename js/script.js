const stores = [
  {
    name: "莫平方 m² café",
    aliases: ["莫平方", "m² café", "m²", "m2", "café", "cafe", "狗", "咖啡", "甜點"],
    href: "restaurant.html?id=restaurant1",
  },
  {
    name: "好運站",
    aliases: ["好運站", "好運", "運站", "狗", "寵物用品"],
    href: "restaurant.html?id=restaurant2",
  },
  {
    name: "MAO MAO LEE",
    aliases: ["mao mao lee", "maomao lee", "maomao", "mao", "寵物餐廳", "狗", "牛排", "義大利麵", "甜點"],
    href: "restaurant.html?id=restaurant3",
  },
  {
    name: "貳氖福商行",
    aliases: ["貳氖福", "氖福商行", "alive", "狗", "早午餐", "輕食", "甜點", "咖啡"],
    href: "restaurant.html?id=restaurant4",
  },
  {
    name: "Takeout Burger&Cafe",
    aliases: ["takeout burger", "takeout burger cafe", "貓", "漢堡", "美式料理"],
    href: "restaurant.html?id=restaurant5",
  },
  {
    name: "貓嶼 Cat Island",
    aliases: ["貓嶼", "cat island", "maoyu", "貓", "狗", "咖啡", "義大利麵", "甜點"],
    href: "restaurant.html?id=restaurant6",
  },
  {
    name: "狗窩 GoWoof",
    aliases: ["狗窩", "gowoof", "go woof", "狗", "早午餐", "輕食", "咖啡", "寵物美容", "貓咪美容"],
    href: "restaurant.html?id=restaurant7",
  },
  {
    name: "此木CIMU",
    aliases: ["此木", "cimu", "狗", "義式料理", "義大利麵", "燉飯", "甜點", "輕食"],
    href: "restaurant.html?id=restaurant8",
  },
  {
    name: "Spaccie Coffee",
    aliases: ["spaccie", "spaccie coffee", "寵物友善", "咖啡", "甜點", "輕食"],
    href: "restaurant.html?id=restaurant9",
  },
  {
    name: "御子柴｜Mikoshiba",
    aliases: ["御子柴", "mikoshiba", "狗", "咖啡", "甜點"],
    href: "restaurant.html?id=restaurant10",
  },
];

const normalize = (value) => value.trim().toLocaleLowerCase();
const SEARCH_HISTORY_KEY = "pet-moments.search-history";
const SEARCH_HISTORY_LIMIT = 5;

const loadSearchHistory = () => {
  try {
    const stored = window.localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      throw new TypeError("搜尋紀錄格式無效。");
    }

    const history = [];
    for (const value of parsed) {
      if (typeof value !== "string" || !value.trim()) continue;
      if (history.some((entry) => normalize(entry) === normalize(value))) continue;
      history.push(value.trim());
      if (history.length === SEARCH_HISTORY_LIMIT) break;
    }
    return history;
  } catch (error) {
    console.error("無法讀取搜尋紀錄。", error);
    return [];
  }
};

document.querySelectorAll(".search").forEach((form) => {
  const input = form.querySelector('input[type="search"]');
  const results = form.querySelector(".search-results");
  const clearHistoryButton = form.querySelector(".search-history-clear");

  if (!input || !results || !clearHistoryButton) {
    throw new Error("店名搜尋欄缺少必要的輸入框、建議清單或紀錄清除按鈕。");
  }

  let matches = [];
  let activeIndex = -1;
  let communityStores = [];
  let communitySearchState = "loading";
  const searchHistory = loadSearchHistory();

  const closeResults = () => {
    results.hidden = true;
    results.replaceChildren();
    results.classList.remove("search-results-history");
    results.setAttribute("aria-label", "餐廳搜尋結果");
    clearHistoryButton.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;
  };

  const saveSearch = (value) => {
    const query = value.trim();
    if (!query) return;

    const updatedHistory = [
      query,
      ...searchHistory.filter((entry) => normalize(entry) !== normalize(query)),
    ].slice(0, SEARCH_HISTORY_LIMIT);
    searchHistory.splice(0, searchHistory.length, ...updatedHistory);

    try {
      window.localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(searchHistory));
    } catch (error) {
      console.error("無法儲存搜尋紀錄。", error);
    }
  };

  const navigateToStore = (store, query) => {
    saveSearch(query);
    window.location.href = store.href;
  };

  const renderResults = () => {
    results.replaceChildren();
    results.classList.remove("search-results-history");
    results.setAttribute("aria-label", "餐廳搜尋結果");
    clearHistoryButton.hidden = true;
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;

    if (matches.length === 0 && communitySearchState === "ready") {
      const emptyMessage = document.createElement("li");
      emptyMessage.className = "search-empty";
      emptyMessage.textContent = "找不到符合的餐廳";
      results.append(emptyMessage);
    } else {
      matches.forEach((store, index) => {
        const item = document.createElement("li");
        const option = document.createElement("button");
        option.id = `search-option-${index}`;
        option.type = "button";
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.textContent = store.name;
        item.append(option);
        results.append(item);
      });
    }

    if (communitySearchState !== "ready") {
      const notice = document.createElement("li");
      notice.className = "search-empty";
      notice.textContent = communitySearchState === "loading"
        ? "正在載入投稿餐廳…"
        : "無法載入投稿餐廳，請重新整理後再試。";
      results.append(notice);
    }

    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  const renderSearchHistory = () => {
    if (searchHistory.length === 0) {
      closeResults();
      return;
    }

    results.replaceChildren();
    results.classList.add("search-results-history");
    results.setAttribute("aria-label", "最近的搜尋");
    clearHistoryButton.hidden = false;
    input.removeAttribute("aria-activedescendant");
    activeIndex = -1;

    searchHistory.forEach((query, index) => {
      const item = document.createElement("li");
      const option = document.createElement("button");
      option.id = `search-option-${index}`;
      option.type = "button";
      option.dataset.searchQuery = query;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.textContent = query;
      item.append(option);
      results.append(item);
    });

    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  const findStores = (query) => [...stores, ...communityStores].filter((store) =>
    [store.name, ...store.aliases].some((term) => normalize(term).includes(query)),
  );

  const updateResults = () => {
    const query = normalize(input.value);

    if (!query) {
      matches = [];
      renderSearchHistory();
      return;
    }

    matches = findStores(query);
    renderResults();
  };

  const updateCommunitySearchState = (state) => {
    communitySearchState = state;
    const query = normalize(input.value);
    if (!query) return;
    if (results.hidden) matches = findStores(query);
    else updateResults();
  };

  Promise.all([
    import("./firebase-client.js?v=zh-hant-1"),
    import("https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js"),
  ]).then(([{ db }, { collection, onSnapshot, query, where }]) => {
    if (!db) throw new Error("Firebase 設定不可用。");
    onSnapshot(query(collection(db, "restaurants"), where("createdBy", ">", "")), (snapshot) => {
      communityStores = snapshot.docs.flatMap((item) => {
        const name = item.data().name;
        if (typeof name !== "string" || !name.trim()) return [];
        return [{
          name: name.trim(),
          aliases: [],
          href: `restaurant-detail.html?source=community&id=${encodeURIComponent(item.id)}`,
        }];
      });
      updateCommunitySearchState("ready");
    }, (error) => {
      console.error("無法載入投稿餐廳搜尋資料。", error);
      updateCommunitySearchState("error");
    });
  }).catch((error) => {
    console.error("無法初始化投稿餐廳搜尋。", error);
    updateCommunitySearchState("error");
  });

  const setActiveOption = (index) => {
    const options = results.querySelectorAll('[role="option"]');

    if (options.length === 0) return;

    activeIndex = (index + options.length) % options.length;
    options.forEach((option, optionIndex) => {
      const isActive = optionIndex === activeIndex;
      option.setAttribute("aria-selected", String(isActive));

      if (isActive) {
        input.setAttribute("aria-activedescendant", option.id);
        option.scrollIntoView({ block: "nearest" });
      }
    });
  };

  const activateOption = (option) => {
    if (option.dataset.searchQuery !== undefined) {
      input.value = option.dataset.searchQuery;
      updateResults();
      input.focus();
      return;
    }

    const index = [...results.querySelectorAll('[role="option"]')].indexOf(option);
    if (index >= 0) navigateToStore(matches[index], input.value);
  };

  const selectOption = (event) => {
    if (!(event.target instanceof Element)) return;
    const option = event.target.closest('[role="option"]');
    if (option) activateOption(option);
  };

  input.addEventListener("focus", () => {
    if (!input.value.trim()) renderSearchHistory();
  });
  clearHistoryButton.addEventListener("click", () => {
    searchHistory.length = 0;
    try {
      window.localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch (error) {
      console.error("無法清除搜尋紀錄。", error);
    }
    closeResults();
    input.focus();
  });
  input.addEventListener("input", updateResults);

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeResults();
      return;
    }

    if (results.hidden) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveOption(activeIndex < 0 ? 0 : activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const optionCount = results.querySelectorAll('[role="option"]').length;
      setActiveOption(activeIndex < 0 ? optionCount - 1 : activeIndex - 1);
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const option = results.querySelectorAll('[role="option"]')[activeIndex];
      if (option) activateOption(option);
    }
  });

  results.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && event.button === 0) {
      selectOption(event);
    }
  });
  results.addEventListener("click", selectOption);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (matches.length > 0) {
      navigateToStore(matches[activeIndex >= 0 ? activeIndex : 0], input.value);
    }
    else updateResults();
  });

  form.addEventListener("focusout", (event) => {
    if (!form.contains(event.relatedTarget)) closeResults();
  });
});

document.querySelectorAll(".nav-toggle").forEach((toggle) => {
  const header = toggle.closest(".site-header");
  const navigation = document.getElementById(toggle.getAttribute("aria-controls"));

  if (!header || !navigation) {
    throw new Error("導覽選單按鈕缺少對應的頁首或導覽列。");
  }

  const closeMenu = () => {
    toggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    navigation.classList.toggle("is-open", !isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (toggle.getAttribute("aria-expanded") === "true" && !header.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      toggle.focus();
    }
  });
});

const restaurantList = document.querySelector(".restaurant-list");
if (restaurantList) {
  const filterToggle = document.querySelector("#restaurant-filter-toggle");
  const filterPanel = document.querySelector("#restaurant-filter-panel");
  const tagOptions = document.querySelector("#restaurant-tag-options");
  const selectedTagsContainer = document.querySelector("#restaurant-selected-tags");
  const filterReset = document.querySelector("#restaurant-filter-reset");
  const filterStatus = document.querySelector("#restaurant-filter-status");
  const layoutToggle = document.querySelector("#restaurant-layout-toggle");
  const sortMenu = document.querySelector("#restaurant-sort-menu");
  const sortToggle = document.querySelector("#restaurant-sort-toggle");
  const sortSelect = document.querySelector("#restaurant-sort");

  if (!filterToggle || !filterPanel || !tagOptions || !selectedTagsContainer || !filterReset || !filterStatus || !layoutToggle || !sortMenu || !sortToggle || !sortSelect) {
    throw new Error("餐廳列表缺少顯示切換所需的元件。");
  }

  sortSelect.addEventListener("change", () => {
    const label = `排序（${sortSelect.selectedOptions[0].textContent}）`;
    sortToggle.setAttribute("aria-label", label);
    sortToggle.title = label;
    sortToggle.dataset.sorted = String(sortSelect.value !== "default");
    sortMenu.open = false;
    sortToggle.focus();
  });
  document.addEventListener("click", (event) => {
    if (sortMenu.open && !sortMenu.contains(event.target)) sortMenu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && sortMenu.open) {
      sortMenu.open = false;
      sortToggle.focus();
    }
  });

  const selectedTags = new Set();

  const renderSelectedTags = () => {
    selectedTagsContainer.replaceChildren();
    selectedTags.forEach((tag) => {
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.setAttribute("aria-label", `移除標籤：${tag}`);
      removeButton.dataset.removeTag = tag;
      const label = document.createElement("span");
      label.textContent = tag;
      const removeIcon = document.createElement("span");
      removeIcon.className = "remove-filter-tag";
      removeIcon.setAttribute("aria-hidden", "true");
      removeIcon.textContent = "×";
      removeButton.append(label, removeIcon);
      selectedTagsContainer.append(removeButton);
    });
    tagOptions.querySelectorAll("button").forEach((option) => {
      option.setAttribute("aria-pressed", String(selectedTags.has(option.textContent)));
    });
  };

  const applyRestaurantFilter = () => {
    const selected = [...selectedTags];
    let visibleCount = 0;

    restaurantList.querySelectorAll(".restaurant-link").forEach((link) => {
      const restaurantTags = [...link.querySelectorAll(".theme-tag")].map((tag) => tag.textContent.trim());
      const matches = selected.every((tag) => restaurantTags.includes(tag));
      const item = link.closest(".restaurant-card-item") || link;
      item.hidden = !matches;
      if (matches) visibleCount++;
    });

    filterStatus.hidden = selected.length === 0;
    filterStatus.textContent = `同時符合「${selected.join("、")}」的餐廳：${visibleCount} 間`;
  };

  const renderTagOptions = () => {
    const links = [...restaurantList.querySelectorAll(".restaurant-link")];
    const tags = [...new Set(links.flatMap((link) =>
      [...link.querySelectorAll(".theme-tag")].map((tag) => tag.textContent.trim()),
    ))].sort((left, right) => left.localeCompare(right, "zh-Hant"));
    selectedTags.forEach((tag) => {
      if (!tags.includes(tag)) selectedTags.delete(tag);
    });
    tagOptions.replaceChildren();
    tags.forEach((tag) => {
      const option = document.createElement("button");
      option.type = "button";
      option.textContent = tag;
      option.setAttribute("aria-pressed", "false");
      option.addEventListener("click", () => {
        if (selectedTags.has(tag)) selectedTags.delete(tag);
        else selectedTags.add(tag);
        renderSelectedTags();
        applyRestaurantFilter();
      });
      tagOptions.append(option);
    });
    renderSelectedTags();
    applyRestaurantFilter();
  };

  renderTagOptions();
  new MutationObserver((mutations) => {
    const added = new Set(mutations.flatMap(({ addedNodes }) => [...addedNodes]));
    const removed = new Set(mutations.flatMap(({ removedNodes }) => [...removedNodes]));
    const changedTagsOrCards = mutations.some(({ target, addedNodes, removedNodes }) =>
      (target instanceof Element && target.closest(".theme-tag"))
      || [...addedNodes, ...removedNodes].some((node) =>
        node instanceof Element
        && !(added.has(node) && removed.has(node) && restaurantList.contains(node))
        && (node.matches(".restaurant-link, .theme-tag") || node.querySelector(".restaurant-link, .theme-tag"))));
    if (changedTagsOrCards) renderTagOptions();
  }).observe(restaurantList, { childList: true, subtree: true });

  filterToggle.addEventListener("click", () => {
    filterPanel.hidden = !filterPanel.hidden;
    filterToggle.setAttribute("aria-expanded", String(!filterPanel.hidden));
    const filterLabel = filterPanel.hidden ? "展開餐廳篩選" : "收合餐廳篩選";
    filterToggle.setAttribute("aria-label", filterLabel);
    filterToggle.title = filterLabel;
    if (!filterPanel.hidden && tagOptions.querySelector("button")) tagOptions.querySelector("button").focus();
  });

  selectedTagsContainer.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const removeButton = event.target.closest("[data-remove-tag]");
    if (!removeButton) return;
    const tag = removeButton.getAttribute("data-remove-tag");
    if (!tag) return;
    selectedTags.delete(tag);
    renderSelectedTags();
    applyRestaurantFilter();
    const option = [...tagOptions.querySelectorAll("button")]
      .find((button) => button.textContent === tag);
    if (option) option.focus();
  });

  filterReset.addEventListener("click", () => {
    selectedTags.clear();
    renderSelectedTags();
    applyRestaurantFilter();
    const option = tagOptions.querySelector("button");
    if (option) option.focus();
  });

  layoutToggle.addEventListener("click", () => {
    const isGrid = restaurantList.classList.toggle("is-grid");
    document.querySelector("#community-list")?.classList.toggle("is-grid", isGrid);
    layoutToggle.setAttribute("aria-pressed", String(isGrid));
    layoutToggle.title = isGrid ? "切換為一般排版" : "切換為雙欄排版";
  });
}