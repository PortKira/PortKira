(() => {
  const { games, menus, download } = window.PORTKIRA;
  const $ = id => document.getElementById(id);
  const tabs = $("tabs");
  const search = $("search");
  const category = $("category");
  const cards = $("cards");
  const dialog = $("lightbox");
  let active = "bo2";

  $("game-count").textContent = games.length;
  $("menu-count").textContent = menus.length;
  $("download-meta").textContent = `Portable ZIP · ${download.size} · Windows`;
  $("checksum").textContent = download.sha256;

  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  const featured = [
    ["bo2", "BLAZE"],
    ["bo2", "Destiny"],
    ["bo3", "SubVersion"]
  ];
  for (const [game, name] of featured) {
    const menu = menus.find(m => m.game === game && m.name === name && m.image);
    if (!menu) continue;
    const tile = element("div", "hero-tile");
    const img = element("img");
    img.src = menu.image;
    img.alt = `${menu.name} preview`;
    tile.append(img);
    $("hero-art").append(tile);
  }

  const tabGames = [...games, { id: "all", short: "All games", title: "All games", note: "Browse every menu included with PortKira.", color: "#ff8a3d" }];

  for (const game of tabGames) {
    const tab = element("button", "tab", game.short);
    tab.type = "button";
    tab.id = `tab-${game.id}`;
    tab.dataset.game = game.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "cards");
    tab.addEventListener("click", () => selectGame(game.id));
    tab.addEventListener("keydown", event => {
      const index = tabGames.findIndex(g => g.id === active);
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % tabGames.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabGames.length) % tabGames.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabGames.length - 1;
      else return;
      event.preventDefault();
      selectGame(tabGames[next].id);
      const target = $(`tab-${tabGames[next].id}`);
      target.focus();
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    tabs.append(tab);
  }

  function selectGame(id) {
    active = id;
    category.value = "";
    updateCategories();
    render();
  }

  function updateCategories() {
    const previous = category.value;
    const modes = [...new Set(menus.filter(m => active === "all" || m.game === active).map(m => m.mode))];
    category.replaceChildren(new Option("All categories", ""));
    for (const mode of modes) category.add(new Option(mode, mode));
    category.value = modes.includes(previous) ? previous : "";
    category.disabled = modes.length < 2;
  }

  function openPreview(menu, game) {
    $("lightbox-title").textContent = menu.name;
    $("lightbox-meta").textContent = `${game.title} · ${menu.mode}`;
    $("lightbox-image").src = menu.image;
    $("lightbox-image").alt = `${menu.name} preview`;
    dialog.showModal();
  }

  function render() {
    const game = tabGames.find(g => g.id === active);
    const query = search.value.trim().toLowerCase();
    for (const tab of tabs.children) {
      const selected = tab.dataset.game === active;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    cards.setAttribute("aria-labelledby", `tab-${active}`);
    $("game-title").textContent = game.title;
    $("game-title").style.color = game.color;
    $("game-note").textContent = game.note;
    const dinerBanner = active === "bo2" || active === "all";
    $("diner-load").hidden = !dinerBanner;
    $("diner-custom").hidden = !dinerBanner;

    const filtered = menus.filter(menu => {
      const g = games.find(item => item.id === menu.game);
      return (active === "all" || menu.game === active)
        && (!category.value || menu.mode === category.value)
        && (!query || `${menu.name} ${menu.mode} ${g.title} ${g.short}`.toLowerCase().includes(query));
    });

    const fragment = document.createDocumentFragment();
    for (const menu of filtered) {
      const g = games.find(item => item.id === menu.game);
      const card = element("article", "card");
      card.style.setProperty("--game", g.color);
      let visual;
      if (menu.image) {
        visual = element("button", "card-image");
        visual.type = "button";
        visual.setAttribute("aria-label", `View ${menu.name} preview`);
        visual.style.setProperty("--bg-image", `url("${menu.image}")`);
        const img = element("img");
        img.src = menu.image;
        img.alt = "";
        img.loading = "lazy";
        visual.append(img);
        visual.addEventListener("click", () => openPreview(menu, g));
      } else {
        visual = element("div", "card-image placeholder");
        visual.setAttribute("aria-hidden", "true");
        visual.append(element("span", "", g.id === "mwr" ? "MWR" : g.short));
      }
      const info = element("div", "card-info");
      info.append(element("h4", "", menu.name));
      if (menu.load) info.append(element("p", "diner-load", menu.load));
      info.append(element("p", "", active === "all" ? `${g.short} · ${menu.mode}` : menu.mode));
      if (menu.how) info.append(element("p", "diner-how", menu.how));
      if (menu.custom) info.append(element("p", "diner-custom", menu.custom));
      card.append(visual, info);
      fragment.append(card);
    }
    cards.replaceChildren(fragment);
    $("empty").hidden = filtered.length !== 0;
    $("results").textContent = `${filtered.length} ${filtered.length === 1 ? "menu" : "menus"} shown`;
  }

  search.addEventListener("input", () => {
    if (search.value.trim() && active !== "all") {
      active = "all";
      category.value = "";
      updateCategories();
    }
    render();
  });
  category.addEventListener("change", render);
  $("clear").addEventListener("click", () => {
    search.value = "";
    selectGame("all");
    search.focus();
  });
  $("close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  updateCategories();
  render();
})();
