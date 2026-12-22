/* ==========================================================================
   THE FIRST FLAME CODEX — Complete Unified Dark Souls Trilogy Web Application
   100% Offline, Zero-CORS, GitHub Pages Ready Static Client (`assets/app.js`)
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.DS_DATA || {};
  const STORY = DATA.story || { overview: {}, eras: [], mysteries_resolved: [] };
  const CHARS_DATA = DATA.characters || { characters: [] };
  const ENDINGS_DATA = DATA.endings || { endings: [] };
  const WORLD = DATA.world || {
    outer_gods_and_divine_forces: [],
    factions_and_orders: [],
    regions: [],
    lineage_graph: { nodes: [], edges: [] },
    gazetteer: { npcs: [], places: [], bonfires: [] }
  };
  const ITEMS_DATA = DATA.items || { items: [], loading_screens: [], continuity_groups: {} };
  const DIALOGUE_DATA = DATA.dialogue || { speakers: [] };
  const MEDIA = DATA.media || { places: {}, characters: {}, items: {} };
  const XREF = DATA.xref || {
    counts_by_game: {},
    totals: {},
    entity_chip_map: {},

    char_to_items: {},
    item_to_chars: {},
    char_to_speakers: {},
    char_to_chapters: {},
    char_to_mysteries: {},
    char_to_endings: {},
    item_by_fmg: {},
    npc_by_fmg: {}
  };

  const CHARACTERS = CHARS_DATA.characters || [];
  const ITEMS = ITEMS_DATA.items || [];
  const LOADING_SCREENS = ITEMS_DATA.loading_screens || [];
  const CONTINUITY_GROUPS = ITEMS_DATA.continuity_groups || {};
  const SPEAKERS = DIALOGUE_DATA.speakers || [];
  const ENDINGS = ENDINGS_DATA.endings || [];
  const ERAS = STORY.eras || [];
  const MYSTERIES = STORY.mysteries_resolved || [];
  const FORCES = WORLD.outer_gods_and_divine_forces || [];
  const FACTIONS = WORLD.factions_and_orders || [];
  const REGIONS = WORLD.regions || [];
  const LINEAGE = WORLD.lineage_graph || { nodes: [], edges: [] };
  const GAZETTEER = WORLD.gazetteer || { npcs: [], places: [], bonfires: [] };

  const GAME_SHORT = {
    "Dark Souls": "DS1",
    "Dark Souls II": "DS2",
    "Dark Souls III": "DS3"
  };

  const GAME_BADGE_CLASS = {
    "Dark Souls": "badge-ds1",
    "Dark Souls II": "badge-ds2",
    "Dark Souls III": "badge-ds3"
  };

  const GAME_BIT = {
    "Dark Souls": 1,
    "Dark Souls II": 2,
    "Dark Souls III": 4
  };

  const DLC_OPTIONS_BY_GAME = {
    "all": [
      "All Releases",
      "Base Game",
      "Artorias of the Abyss",
      "Crown of the Sunken King",
      "Crown of the Old Iron King",
      "Crown of the Ivory King",
      "Ashes of Ariandel",
      "The Ringed City"
    ],
    "Dark Souls": [
      "All Releases",
      "Base Game",
      "Artorias of the Abyss"
    ],
    "Dark Souls II": [
      "All Releases",
      "Base Game",
      "Crown of the Sunken King",
      "Crown of the Old Iron King",
      "Crown of the Ivory King"
    ],
    "Dark Souls III": [
      "All Releases",
      "Base Game",
      "Ashes of Ariandel",
      "The Ringed City"
    ]
  };

  // Extended Dark Souls Stopwords (blocks generic single/multi-word moniker hijacks)
  const EXTENDED_DS_STOPWORDS = new Set([
    "dark", "soul", "souls", "fire", "flame", "flames", "knight", "knights",
    "king", "kings", "queen", "queens", "lord", "lords", "ring", "rings",
    "dragon", "dragons", "great", "old", "black", "silver", "white", "hollow",
    "hollows", "undead", "abyss", "chaos", "sun", "sunlight", "crystal",
    "deep", "cinder", "cinders", "shadow", "shadows", "crown", "crowns",
    "first", "ancient", "lost", "ash", "ashes", "ashen", "blood", "stone",
    "giant", "giants", "witch", "witches", "saint", "saints", "prince",
    "princes", "princess", "father", "mother", "child", "children", "son",
    "sons", "daughter", "daughters", "sister", "sisters", "brother", "brothers",
    "hand", "hands", "eye", "eyes", "order", "church", "legion", "city",
    "tower", "keep", "valley", "wood", "woods", "swamp", "cathedral", "shrine",
    "throne", "keeper", "keepers", "watcher", "watchers", "guardian",
    "guardians", "warrior", "warriors", "master", "masters", "scholar",
    "scholars", "priest", "priestess", "deacon", "deacons", "pilgrim",
    "pilgrims", "chosen", "bearer", "curse", "cursed", "sin", "want", "light",
    "life", "death", "god", "gods", "goddess", "royal", "high", "elder",
    "young", "true", "pale", "red", "blue", "gold", "golden", "gray", "grey",
    "painted", "world", "land", "realm", "realms", "clan", "covenant", "way",
    "blade", "blades", "spear", "spears", "sword", "shield", "armor", "helm",
    "staff", "chime", "talisman", "tome", "scroll", "ember", "embers",
    "humanity", "effigy", "vessel", "demon", "demons", "head", "heads", "body",
    "sorcerer", "sorcerers", "cleric", "clerics", "pyromancer", "pyromancers",
    "merchant", "merchants", "soldier", "soldiers", "archer", "archers",
    "sentinel", "sentinels", "warden", "wardens", "exile", "exiles",
    "male", "female", "cut", "content", "unused",
    "the", "of", "and", "in", "at", "to", "from", "for", "with", "by", "on", "a", "an", "or"
  ]);

  const RELATIONAL_RE = /^(?:the\s+)?(?:child|children|son|daughter|mother|father|sister|brother|wife|consort|queen|king|lord|lady|knight|servant|bride|shard|fragment|heir|vessel|disciple|student|mentor|voice|shadow|ghost|phantom|echo|legacy)\s+of\b/i;

  // --------------------------------------------------------------------------
  // String Normalization, Hygiene, Quote Stripping & FMG Tag Formatting
  // --------------------------------------------------------------------------
  function escHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function foldText(str) {
    if (!str) return "";
    return String(str)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u2018\u2019`]/g, "'")
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/&/g, " and ")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function foldKey(str) {
    if (!str) return "";
    return foldText(str)
      .replace(/'/g, "")
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripLeadingThe(k) {
    return k.startsWith("the ") && k.length > 4 ? k.slice(4).trim() : k;
  }

  function tokenizeWords(str) {
    const k = foldKey(str);
    return k ? k.split(" ").filter(Boolean) : [];
  }

  function isStopwordOnly(str) {
    const words = tokenizeWords(str);
    if (!words.length) return true;
    return words.every((w) => EXTENDED_DS_STOPWORDS.has(w));
  }

  /**
   * Strip outer quotes ONLY if the entire string is wrapped in a single pair,
   * preserving multi-clause dialogue like: `"Fear not," he said, "let the feast begin."`
   */
  function stripOuterQuotesIfWhole(str) {
    if (!str) return "";
    let t = String(str).trim();
    for (let pass = 0; pass < 2; pass++) {
      if (t.length >= 2 && t.startsWith('"') && t.endsWith('"')) {
        const inner = t.slice(1, -1);
        if (!inner.includes('"')) {
          t = inner.trim();
          continue;
        }
      }
      if (t.length >= 2 && t.startsWith("\u201c") && t.endsWith("\u201d")) {
        const inner = t.slice(1, -1);
        if (!inner.includes("\u201c") && !inner.includes("\u201d")) {
          t = inner.trim();
          continue;
        }
      }
      break;
    }
    return t;
  }

  /**
   * Safe inline Markdown formatter (`**bold**`, `*italic*`, `` `code` ``)
   * Guarantees 0 raw Markdown asterisks leak into rendered DOM.
   */
  function escMd(str) {
    if (!str) return "";
    let out = escHtml(str);
    out = out.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    // Strip any stray unmatched asterisk so 0 raw markdown asterisks remain
    out = out.replace(/\*/g, "");
    return out;
  }

  const FMG_KEY_MAP = {
    "kg_a": "A / Cross",
    "kg_b": "B / Circle",
    "kg_x": "X / Square",
    "kg_y": "Y / Triangle",
    "kg_lb": "L1 / LB",
    "kg_rb": "R1 / RB",
    "kg_lt": "L2 / LT",
    "kg_rt": "R2 / RT",
    "kg_ls": "L3",
    "kg_rs": "R3",
    "kg_l3": "L3",
    "kg_r3": "R3",
    "kg_dpadup": "D-Pad ↑",
    "kg_dpaddown": "D-Pad ↓",
    "kg_dpadleft": "D-Pad ←",
    "kg_dpadright": "D-Pad →",
    "kg_dpad": "D-Pad",
    "kg_start": "Menu",
    "kg_select": "View",
    "okicon": "Confirm",
    "cancelicon": "Cancel",
    "actionbutton": "Interact",
    "dashbutton": "Dash"
  };

  function resolveFmgItemName(fmgId, game) {
    const idStr = String(fmgId);
    if (game && XREF.item_by_fmg && XREF.item_by_fmg[game] && XREF.item_by_fmg[game][idStr]) {
      return XREF.item_by_fmg[game][idStr];
    }
    for (const g of ["Dark Souls", "Dark Souls II", "Dark Souls III"]) {
      if (XREF.item_by_fmg && XREF.item_by_fmg[g] && XREF.item_by_fmg[g][idStr]) {
        return XREF.item_by_fmg[g][idStr];
      }
    }
    return "Item #" + idStr;
  }

  function resolveFmgNpcName(fmgId, game) {
    const idStr = String(fmgId);
    if (game && XREF.npc_by_fmg && XREF.npc_by_fmg[game] && XREF.npc_by_fmg[game][idStr]) {
      return XREF.npc_by_fmg[game][idStr];
    }
    for (const g of ["Dark Souls", "Dark Souls II", "Dark Souls III"]) {
      if (XREF.npc_by_fmg && XREF.npc_by_fmg[g] && XREF.npc_by_fmg[g][idStr]) {
        return XREF.npc_by_fmg[g][idStr];
      }
    }
    return "NPC #" + idStr;
  }

  /**
   * Formats raw FromSoftware FMG `<img src="KG_...">` and `<?...?>` tags into
   * styled `<kbd class="fmg-keycap">` & `.fmg-entity-badge` elements (0 raw XML leaks).
   */
  function formatFmgText(rawStr, game) {
    if (!rawStr) return "";
    const placeholders = [];
    const putToken = (htmlSnippet) => {
      const idx = placeholders.length;
      placeholders.push(htmlSnippet);
      return `\u0000FMGTOK${idx}\u0000`;
    };

    let working = String(rawStr);

    // 1. <img src="KG_..." ...>
    working = working.replace(/<img\b[^>]*>/gi, (match) => {
      const srcMatch = match.match(/src\s*=\s*["']?([^"'\s/>]+)["']?/i);
      const codeRaw = srcMatch ? srcMatch[1].replace(/\.[a-z0-9]+$/i, "") : "Button";
      const low = codeRaw.toLowerCase();
      let label = FMG_KEY_MAP[low];
      if (!label) {
        for (const [k, v] of Object.entries(FMG_KEY_MAP)) {
          if (low.includes(k)) {
            label = v;
            break;
          }
        }
      }
      if (!label) {
        label = codeRaw.replace(/^KG_/i, "").replace(/_/g, " ").trim() || "Key";
      }
      return putToken(`<kbd class="fmg-keycap">${escHtml(label)}</kbd>`);
    });

    // 2. <?...?> processing instructions
    working = working.replace(/<\?([^?]*)\?>/g, (_, innerRaw) => {
      const inner = String(innerRaw || "").trim();
      const low = inner.toLowerCase();
      let m;
      if ((m = inner.match(/^(?:gdsparam|itemname|weaponname|protectorname|accessoryname|magicname)@(\d+)/i))) {
        return putToken(`<span class="fmg-entity-badge">[${escHtml(resolveFmgItemName(m[1], game))}]</span>`);
      }
      if ((m = inner.match(/^(?:npcnameid|npcname|chrname)@(\d+)/i))) {
        return putToken(`<span class="fmg-entity-badge">[${escHtml(resolveFmgNpcName(m[1], game))}]</span>`);
      }
      if (low === "pcname" || low === "playername" || low === "hero") {
        const title = game === "Dark Souls II" ? "Bearer of the Curse" : (game === "Dark Souls III" ? "Ashen One" : "Chosen Undead");
        return putToken(`<span class="fmg-entity-badge">[${title}]</span>`);
      }
      if (FMG_KEY_MAP[low]) {
        return putToken(`<kbd class="fmg-keycap">${escHtml(FMG_KEY_MAP[low])}</kbd>`);
      }
      if (low.includes("icon") || low.includes("keyguide") || low.includes("button") || low.includes("pad")) {
        const cleanKey = inner.replace(/^(?:KeyGuide|Icon)@?/i, "").replace(/Icon$/i, "").trim() || "Action";
        return putToken(`<kbd class="fmg-keycap">${escHtml(cleanKey)}</kbd>`);
      }
      const cleanEntity = inner.replace(/@/g, " #").trim() || "Token";
      return putToken(`<span class="fmg-entity-badge">[${escHtml(cleanEntity)}]</span>`);
    });

    let safeHtml = escMd(working);
    safeHtml = safeHtml.replace(/\u0000FMGTOK(\d+)\u0000/g, (_, idxStr) => placeholders[Number(idxStr)] || "");
    return safeHtml;
  }

  /**
   * Renders a verbatim quote cleanly without doubled or unbalanced outer quotation marks.
   */
  function renderQuotedHtml(rawStr, game) {
    const clean = stripOuterQuotesIfWhole(rawStr);
    if (!clean) return "";
    const formatted = formatFmgText(clean, game);
    if (clean.startsWith('"') || clean.startsWith("\u201c")) {
      return formatted;
    }
    return `\u201c${formatted}\u201d`;
  }

  // --------------------------------------------------------------------------
  // Editorial Codex Media Helpers, Lightbox (<dialog>) & In-Place Switchers
  // --------------------------------------------------------------------------
  const MEDIA_KIND_LABELS = {
    screenshot: "In-Game Screenshot",
    official_art: "Official Artwork",
    icon: "In-Game Icon",
    emblem: "Emblematic Relic"
  };

  function getMedia(section, id) {
    if (!section || !id) return [];
    const store = (window.DS_DATA && window.DS_DATA.media) || MEDIA;
    const bucket = store && store[section];
    if (!bucket || !Object.prototype.hasOwnProperty.call(bucket, id)) return [];
    const list = bucket[id];
    if (!Array.isArray(list)) return [];
    return list.filter((img) => img && typeof img.file === "string" && img.file.trim().length > 0);
  }

  function getMediaKindLabel(kind) {
    return MEDIA_KIND_LABELS[kind] || "Archival Image";
  }

  function safeObjectPosition(pos, fallback = "50% 20%") {
    const s = typeof pos === "string" ? pos.trim() : "";
    return /^[0-9a-zA-Z%.\s-]+$/.test(s) ? s : fallback;
  }

  function safeExternalUrl(url) {
    const s = typeof url === "string" ? url.trim() : "";
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function mediaDimsAttrs(img) {
    return (img && img.width && img.height)
      ? ` width="${Number(img.width)}" height="${Number(img.height)}"`
      : "";
  }

  function getPortraitCaptionParts(img) {
    const label = (img && img.label ? String(img.label) : "").trim();
    const rawCap = (img && img.caption ? String(img.caption) : "").trim();
    const cap = rawCap && rawCap.toLowerCase() !== label.toLowerCase()
      ? rawCap
      : (!label ? (img && img.alt ? String(img.alt) : "").trim() : "");
    return { label, cap };
  }

  function getMediaEntityTitle(section, id) {
    if (section === "characters") return IDX.charById.get(id)?.name || "";
    if (section === "places") return IDX.regionById.get(id)?.name || "";
    if (section === "items") {
      const it = IDX.itemById.get(id);
      if (it) return it.variant_label ? `${it.name} (${it.variant_label})` : it.name;
      return IDX.loadingById.get(id)?.title || "";
    }
    return "";
  }

  const lightboxState = {
    section: "",
    id: "",
    images: [],
    index: 0,
    opener: null
  };

  function ensureMediaLightbox() {
    let dlg = document.getElementById("media-lightbox");
    if (dlg) return dlg;
    dlg = document.createElement("dialog");
    dlg.id = "media-lightbox";
    dlg.className = "media-lightbox";
    dlg.setAttribute("aria-labelledby", "media-lightbox-title");
    dlg.innerHTML = `
      <div class="media-lightbox-shell">
        <div class="media-lightbox-header">
          <div class="media-lightbox-heading">
            <h2 id="media-lightbox-title" class="media-lightbox-title"></h2>
            <div id="media-lightbox-badges" class="badge-row"></div>
          </div>
          <button type="button" class="media-lightbox-close" data-lightbox-close aria-label="Close image viewer (Esc)">
            <svg width="18" height="18" aria-hidden="true"><use href="#icon-close"></use></svg>
          </button>
        </div>
        <div id="media-lightbox-stage" class="media-lightbox-stage">
          <button type="button" class="media-lightbox-nav media-lightbox-prev" data-lightbox-prev aria-label="Previous image" hidden>&#8249;</button>
          <figure id="media-lightbox-figure" class="media-lightbox-figure">
            <img id="media-lightbox-img" class="media-lightbox-img" loading="eager" decoding="async" alt="">
          </figure>
          <button type="button" class="media-lightbox-nav media-lightbox-next" data-lightbox-next aria-label="Next image" hidden>&#8250;</button>
        </div>
        <div class="media-lightbox-footer">
          <p id="media-lightbox-caption" class="media-lightbox-caption"></p>
          <div class="media-lightbox-meta">
            <a id="media-lightbox-source" class="media-lightbox-source" target="_blank" rel="noopener noreferrer" hidden></a>
            <div id="media-lightbox-thumbs" class="media-lightbox-thumbs" role="group" aria-label="Select image" hidden></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(dlg);

    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) {
        dlg.close();
        return;
      }
      if (e.target.closest("[data-lightbox-close]")) {
        dlg.close();
        return;
      }
      if (e.target.closest("[data-lightbox-prev]")) {
        stepMediaLightbox(-1);
        return;
      }
      if (e.target.closest("[data-lightbox-next]")) {
        stepMediaLightbox(1);
        return;
      }
      const jumpBtn = e.target.closest("[data-lightbox-jump]");
      if (jumpBtn) {
        const idx = Number(jumpBtn.dataset.lightboxJump);
        if (Number.isInteger(idx)) {
          lightboxState.index = idx;
          renderMediaLightboxSlide();
        }
      }
    });

    dlg.addEventListener("keydown", (e) => {
      if (lightboxState.images.length > 1) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepMediaLightbox(-1);
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          stepMediaLightbox(1);
          return;
        }
      }
    });

    dlg.addEventListener("close", () => {
      const imgEl = dlg.querySelector("#media-lightbox-img");
      if (imgEl) imgEl.removeAttribute("src");
      const opener = lightboxState.opener;
      lightboxState.opener = null;
      if (opener && opener.isConnected && typeof opener.focus === "function") {
        opener.focus({ preventScroll: true });
      }
    });

    return dlg;
  }

  const mediaLightboxEl = ensureMediaLightbox();

  function renderMediaLightboxSlide() {
    const dlg = ensureMediaLightbox();
    const imgs = lightboxState.images;
    if (!imgs.length) return;
    const total = imgs.length;
    const idx = ((lightboxState.index % total) + total) % total;
    lightboxState.index = idx;
    const img = imgs[idx];

    const entityTitle = getMediaEntityTitle(lightboxState.section, lightboxState.id);
    const titleEl = dlg.querySelector("#media-lightbox-title");
    const badgesEl = dlg.querySelector("#media-lightbox-badges");
    const stageEl = dlg.querySelector("#media-lightbox-stage");
    const figEl = dlg.querySelector("#media-lightbox-figure");
    const imgEl = dlg.querySelector("#media-lightbox-img");
    const capEl = dlg.querySelector("#media-lightbox-caption");
    const srcEl = dlg.querySelector("#media-lightbox-source");
    const prevBtn = dlg.querySelector("[data-lightbox-prev]");
    const nextBtn = dlg.querySelector("[data-lightbox-next]");
    const thumbsEl = dlg.querySelector("#media-lightbox-thumbs");

    const titleText = entityTitle
      ? (img.label && img.label.toLowerCase() !== entityTitle.toLowerCase() ? `${entityTitle} — ${img.label}` : entityTitle)
      : (img.label || img.alt || "Archival Plate");
    if (titleEl) titleEl.textContent = titleText;

    if (badgesEl) {
      const badgeParts = [];
      if (img.game) {
        const gCls = GAME_BADGE_CLASS[img.game] || "badge-dlc";
        badgeParts.push(`<span class="badge ${gCls}">${escHtml(img.game)}</span>`);
      }
      badgeParts.push(`<span class="badge badge-media-kind">${escHtml(getMediaKindLabel(img.kind))}</span>`);
      if (total > 1) {
        badgeParts.push(`<span class="badge badge-fmg">${idx + 1} / ${total}</span>`);
      }
      badgesEl.innerHTML = badgeParts.join("");
    }

    if (stageEl) stageEl.classList.toggle("is-single", total <= 1);
    const isCompactSpecimen = img.kind === "icon" || (img.kind === "emblem" && img.width && img.height && img.width <= 260 && img.height <= 260);
    if (figEl) figEl.classList.toggle("is-icon", Boolean(isCompactSpecimen));
    if (imgEl) {
      imgEl.src = img.file;
      imgEl.alt = img.alt || titleText;
      if (img.width && img.height) {
        imgEl.width = Number(img.width);
        imgEl.height = Number(img.height);
      } else {
        imgEl.removeAttribute("width");
        imgEl.removeAttribute("height");
      }
    }

    const capText = (img.caption || img.alt || "").trim();
    if (capEl) {
      capEl.textContent = capText;
      capEl.hidden = !capText;
    }

    const href = safeExternalUrl(img.source_url);
    if (srcEl) {
      if (href) {
        srcEl.href = href;
        srcEl.textContent = `Source: ${img.source_name || "External Archive"} \u2197`;
        srcEl.hidden = false;
      } else {
        srcEl.removeAttribute("href");
        srcEl.textContent = "";
        srcEl.hidden = true;
      }
    }

    if (prevBtn) prevBtn.hidden = total <= 1;
    if (nextBtn) nextBtn.hidden = total <= 1;

    if (thumbsEl) {
      if (total > 1) {
        thumbsEl.hidden = false;
        thumbsEl.innerHTML = imgs.map((im, i) => `
          <button type="button" class="media-lightbox-thumb${i === idx ? " is-active" : ""}" data-lightbox-jump="${i}" aria-pressed="${i === idx ? "true" : "false"}">${escHtml(im.label || im.game || `View ${i + 1}`)}</button>
        `).join("");
      } else {
        thumbsEl.hidden = true;
        thumbsEl.replaceChildren();
      }
    }
  }

  function stepMediaLightbox(delta) {
    if (lightboxState.images.length <= 1) return;
    lightboxState.index = (lightboxState.index + delta + lightboxState.images.length) % lightboxState.images.length;
    renderMediaLightboxSlide();
  }

  function openMediaLightbox(section, id, startIndex = 0, opener = document.activeElement) {
    const imgs = getMedia(section, id);
    if (!imgs.length) return;
    const dlg = ensureMediaLightbox();
    lightboxState.section = section;
    lightboxState.id = id;
    lightboxState.images = imgs;
    lightboxState.index = Math.max(0, Math.min(imgs.length - 1, Number(startIndex) || 0));
    lightboxState.opener = opener || null;
    renderMediaLightboxSlide();
    if (!dlg.open) dlg.showModal();
    dlg.querySelector("[data-lightbox-close]")?.focus({ preventScroll: true });
  }

  function switchMediaInPlace(switcherEl, targetIdx) {
    const section = switcherEl.dataset.mediaSwitcher;
    const id = switcherEl.dataset.entityId;
    const imgs = getMedia(section, id);
    if (!imgs.length || targetIdx < 0 || targetIdx >= imgs.length) return;
    const img = imgs[targetIdx];

    if (section === "characters") {
      const trigger = switcherEl.querySelector(".dossier-portrait-trigger");
      const imgEl = switcherEl.querySelector(".dossier-portrait-img");
      const emblemPill = switcherEl.querySelector(".media-emblem-pill");
      const labelEl = switcherEl.querySelector(".dossier-portrait-label");
      const capEl = switcherEl.querySelector(".dossier-portrait-captext");
      const entityName = getMediaEntityTitle("characters", id);
      if (imgEl) {
        imgEl.src = img.file;
        imgEl.alt = img.alt || entityName;
        imgEl.style.objectPosition = safeObjectPosition(img.position, "50% 20%");
        if (img.width && img.height) {
          imgEl.width = Number(img.width);
          imgEl.height = Number(img.height);
        } else {
          imgEl.removeAttribute("width");
          imgEl.removeAttribute("height");
        }
      }
      if (trigger) {
        trigger.dataset.lightboxIndex = String(targetIdx);
        trigger.classList.toggle("is-emblem", img.kind === "emblem");
        trigger.setAttribute("aria-label", `Inspect full image: ${img.alt || entityName}`);
      }
      if (emblemPill) emblemPill.hidden = img.kind !== "emblem";
      const { label, cap } = getPortraitCaptionParts(img);
      if (labelEl) {
        labelEl.textContent = label;
        labelEl.hidden = !label;
      }
      if (capEl) {
        capEl.textContent = cap;
        capEl.hidden = !cap;
      }
      switcherEl.querySelectorAll(".dossier-thumb-btn").forEach((btn) => {
        const isActive = Number(btn.dataset.switchMediaIndex) === targetIdx;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
    } else if (section === "places") {
      const trigger = switcherEl.querySelector(".region-vista-trigger");
      const imgEl = switcherEl.querySelector(".region-vista-img");
      const capEl = switcherEl.querySelector(".region-vista-caption");
      const entityName = getMediaEntityTitle("places", id);
      if (imgEl) {
        imgEl.src = img.file;
        imgEl.alt = img.alt || entityName;
        imgEl.style.objectPosition = safeObjectPosition(img.position, "50% 45%");
        if (img.width && img.height) {
          imgEl.width = Number(img.width);
          imgEl.height = Number(img.height);
        } else {
          imgEl.removeAttribute("width");
          imgEl.removeAttribute("height");
        }
      }
      if (trigger) {
        trigger.dataset.lightboxIndex = String(targetIdx);
        trigger.setAttribute("aria-label", `Inspect full vista: ${img.alt || entityName}`);
      }
      if (capEl) {
        capEl.textContent = img.label || img.caption || entityName;
      }
      switcherEl.querySelectorAll(".region-vista-pill").forEach((btn) => {
        const isActive = Number(btn.dataset.switchMediaIndex) === targetIdx;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
    }
  }

  // --------------------------------------------------------------------------
  // In-Memory O(1) Lookup Indexes & Zero-Hijack Entity Resolver
  // --------------------------------------------------------------------------
  const IDX = {
    charById: new Map(),
    itemById: new Map(),
    loadingById: new Map(),
    speakerById: new Map(),
    chapterById: new Map(),
    mysteryById: new Map(),
    endingById: new Map(),
    forceById: new Map(),
    factionById: new Map(),
    regionById: new Map(),
    exactCharPrimary: new Map(),
    exactFactionByName: new Map(),
    exactForceByName: new Map(),
    exactRegionByName: new Map(),
    uniqueCharAlias: new Map(),
    itemsByNameFold: new Map()
  };

  (function buildIndexes() {
    for (const fac of FACTIONS) {
      IDX.factionById.set(fac.id, fac);
      const fk = foldKey(fac.name);
      if (fk) {
        IDX.exactFactionByName.set(fk, fac.id);
        IDX.exactFactionByName.set(stripLeadingThe(fk), fac.id);
      }
    }
    for (const frc of FORCES) {
      IDX.forceById.set(frc.id, frc);
      const fk = foldKey(frc.name);
      if (fk) {
        IDX.exactForceByName.set(fk, frc.id);
        IDX.exactForceByName.set(stripLeadingThe(fk), frc.id);
      }
    }
    for (const reg of REGIONS) {
      IDX.regionById.set(reg.id, reg);
      const rk = foldKey(reg.name);
      if (rk) {
        IDX.exactRegionByName.set(rk, reg.id);
        IDX.exactRegionByName.set(stripLeadingThe(rk), reg.id);
      }
      for (const sr of reg.subregions || []) {
        const srk = foldKey(sr.name);
        if (srk && !IDX.exactRegionByName.has(srk)) {
          IDX.exactRegionByName.set(srk, reg.id);
        }
      }
    }

    const aliasCounts = new Map();
    const aliasOwner = new Map();
    for (const ch of CHARACTERS) {
      IDX.charById.set(ch.id, ch);
      const pk = foldKey(ch.name);
      if (pk) {
        IDX.exactCharPrimary.set(pk, ch.id);
        if (!IDX.exactCharPrimary.has(stripLeadingThe(pk))) {
          IDX.exactCharPrimary.set(stripLeadingThe(pk), ch.id);
        }
      }
      for (const al of ch.aliases || []) {
        if (isStopwordOnly(al) || RELATIONAL_RE.test(al)) continue;
        const ak = foldKey(al);
        if (ak.length >= 3) {
          aliasCounts.set(ak, (aliasCounts.get(ak) || 0) + 1);
          aliasOwner.set(ak, ch.id);
        }
      }
    }
    for (const [ak, cnt] of aliasCounts.entries()) {
      if (cnt === 1) IDX.uniqueCharAlias.set(ak, aliasOwner.get(ak));
    }

    for (const it of ITEMS) {
      IDX.itemById.set(it.id, it);
      const nk = foldKey(it.name);
      if (!IDX.itemsByNameFold.has(nk)) IDX.itemsByNameFold.set(nk, []);
      IDX.itemsByNameFold.get(nk).push(it);
    }
    for (const ld of LOADING_SCREENS) IDX.loadingById.set(ld.id, ld);
    for (const sp of SPEAKERS) IDX.speakerById.set(sp.speaker_id, sp);
    for (const era of ERAS) {
      for (const ch of era.chapters || []) IDX.chapterById.set(ch.id, ch);
    }
    for (const mys of MYSTERIES) IDX.mysteryById.set(mys.id, mys);
    for (const end of ENDINGS) IDX.endingById.set(end.id, end);
  })();

  function resolveCharacterByName(rawName) {
    if (!rawName) return null;
    if (IDX.charById.has(rawName)) return IDX.charById.get(rawName);

    const tryKey = (cand) => {
      const k = foldKey(cand);
      if (!k) return null;
      const kNoThe = stripLeadingThe(k);
      if (IDX.exactCharPrimary.has(k)) return IDX.charById.get(IDX.exactCharPrimary.get(k));
      if (IDX.exactCharPrimary.has(kNoThe)) return IDX.charById.get(IDX.exactCharPrimary.get(kNoThe));
      if (IDX.uniqueCharAlias.has(k)) return IDX.charById.get(IDX.uniqueCharAlias.get(k));
      if (IDX.uniqueCharAlias.has(kNoThe)) return IDX.charById.get(IDX.uniqueCharAlias.get(kNoThe));
      return null;
    };

    // 1. Full name
    let hit = tryKey(rawName);
    if (hit) return hit;

    // 2. Full parenthetical-stripped `noParen` BEFORE `.split(",")[0]`
    const noParen = String(rawName).replace(/\s*\([^)]*\)\s*/g, " ").trim();
    if (noParen && noParen !== rawName) {
      hit = tryKey(noParen);
      if (hit) return hit;
    }

    // 3. Comma-head (only >= 5 chars and not all stopwords; NEVER unanchored <5-char substring)
    const base = noParen || String(rawName);
    if (base.includes(",")) {
      const head = base.split(",")[0].trim();
      if (head.length >= 5 && !isStopwordOnly(head)) {
        hit = tryKey(head);
        if (hit) return hit;
      }
    }
    return null;
  }

  /**
   * Zero-hijack chip resolution:
   *  - O(1) precompiled XREF.entity_chip_map first
   *  - Exact primary character.name
   *  - Exact faction.name BEFORE fuzzy resolveCharacterByName!
   *  - Exact force.name
   *  - resolveCharacterByName (noParen before comma split)
   *  - Exact region.name
   */
  function resolveEntityChip(rawLabel) {
    const lbl = String(rawLabel || "").trim();
    if (!lbl) return null;
    if (XREF.entity_chip_map && XREF.entity_chip_map[lbl]) {
      return XREF.entity_chip_map[lbl];
    }
    if (IDX.charById.has(lbl)) {
      return { kind: "character", id: lbl, name: IDX.charById.get(lbl).name };
    }
    const noParen = lbl.replace(/\s*\([^)]*\)\s*/g, " ").trim();
    for (const cand of [lbl, noParen]) {
      if (!cand) continue;
      const ck = foldKey(cand);
      const ckNoThe = stripLeadingThe(ck);
      if (IDX.exactCharPrimary.has(ck)) return { kind: "character", id: IDX.exactCharPrimary.get(ck) };
      if (IDX.exactCharPrimary.has(ckNoThe)) return { kind: "character", id: IDX.exactCharPrimary.get(ckNoThe) };
      // Check exact faction.name BEFORE non-exact resolveCharacterByName!
      if (IDX.exactFactionByName.has(ck)) return { kind: "faction", id: IDX.exactFactionByName.get(ck) };
      if (IDX.exactFactionByName.has(ckNoThe)) return { kind: "faction", id: IDX.exactFactionByName.get(ckNoThe) };
      if (IDX.exactForceByName.has(ck)) return { kind: "force", id: IDX.exactForceByName.get(ck) };
      if (IDX.exactForceByName.has(ckNoThe)) return { kind: "force", id: IDX.exactForceByName.get(ckNoThe) };
    }
    const ch = resolveCharacterByName(lbl);
    if (ch) return { kind: "character", id: ch.id };
    for (const cand of [lbl, noParen]) {
      const rk = foldKey(cand);
      if (IDX.exactRegionByName.has(rk)) return { kind: "region", id: IDX.exactRegionByName.get(rk) };
    }
    return null;
  }

  function renderFigureChips(labels) {
    if (!labels || !labels.length) return '<span class="text-muted">None listed</span>';
    return `<div class="chip-list">${labels.map((lbl) => {
      const res = resolveEntityChip(lbl);
      if (!res) {
        return `<span class="entity-chip">${escMd(lbl)}</span>`;
      }
      if (res.kind === "character") {
        return `<a class="entity-chip" href="#characters?id=${encodeURIComponent(res.id)}" data-chip-kind="character" data-chip-id="${escHtml(res.id)}">${escMd(lbl)}</a>`;
      }
      if (res.kind === "faction") {
        return `<a class="entity-chip chip-faction" href="#world?tab=factions&id=${encodeURIComponent(res.id)}" data-chip-kind="faction" data-chip-id="${escHtml(res.id)}">${escMd(lbl)}</a>`;
      }
      if (res.kind === "force") {
        return `<a class="entity-chip chip-force" href="#world?tab=forces&id=${encodeURIComponent(res.id)}" data-chip-kind="force" data-chip-id="${escHtml(res.id)}">${escMd(lbl)}</a>`;
      }
      if (res.kind === "region") {
        return `<a class="entity-chip chip-region" href="#world?tab=regions&id=${encodeURIComponent(res.id)}" data-chip-kind="region" data-chip-id="${escHtml(res.id)}">${escMd(lbl)}</a>`;
      }
      return `<span class="entity-chip">${escMd(lbl)}</span>`;
    }).join("")}</div>`;
  }

  function renderLocationChips(labels) {
    if (!labels || !labels.length) return "";
    return `<div class="chip-list">${labels.map((lbl) => {
      const pre = XREF.location_chip_map && XREF.location_chip_map[lbl];
      const noP = String(lbl || "").replace(/\s*\([^)]*\)\s*/g, " ").trim();
      const rk = foldKey(lbl);
      const rkNoP = foldKey(noP);
      const regId = (pre && pre.id) || IDX.exactRegionByName.get(rk) || IDX.exactRegionByName.get(stripLeadingThe(rk))
        || IDX.exactRegionByName.get(rkNoP) || IDX.exactRegionByName.get(stripLeadingThe(rkNoP));
      if (regId) {
        return `<a class="badge badge-dlc" style="padding:4px 10px;font-size:0.78rem" href="#world?tab=regions&id=${encodeURIComponent(regId)}">${escMd(lbl)}</a>`;
      }
      return `<span class="badge badge-dlc" style="padding:4px 10px;font-size:0.78rem">${escMd(lbl)}</span>`;
    }).join("")}</div>`;
  }

  function renderAffiliationChips(labels) {
    if (!labels || !labels.length) return "";
    return `<div class="chip-list">${labels.map((lbl) => {
      const res = resolveEntityChip(lbl);
      if (res && res.kind === "faction") {
        return `<a class="entity-chip chip-faction" href="#world?tab=factions&id=${encodeURIComponent(res.id)}">${escMd(lbl)}</a>`;
      }
      if (res && res.kind === "character") {
        return `<a class="entity-chip" href="#characters?id=${encodeURIComponent(res.id)}">${escMd(lbl)}</a>`;
      }
      if (res && res.kind === "force") {
        return `<a class="entity-chip chip-force" href="#world?tab=forces&id=${encodeURIComponent(res.id)}">${escMd(lbl)}</a>`;
      }
      return `<span class="badge badge-cat" style="padding:4px 10px;font-size:0.77rem">${escMd(lbl)}</span>`;
    }).join("")}</div>`;
  }

  function renderItemChips(itemNames, preferredGame, ownerChar) {
    if (!itemNames || !itemNames.length) return "";
    const ownerItemSet = (ownerChar && XREF.char_to_items && XREF.char_to_items[ownerChar.id])
      ? new Set(XREF.char_to_items[ownerChar.id])
      : null;
    return `<div class="chip-list">${itemNames.map((nm) => {
      const nk = foldKey(nm);
      const noP = foldKey(String(nm).replace(/\s*\([^)]*\)\s*/g, " "));
      const cands = IDX.itemsByNameFold.get(nk) || IDX.itemsByNameFold.get(noP) || [];
      const chosen = (ownerItemSet ? cands.find((i) => ownerItemSet.has(i.id)) : null)
        || (preferredGame ? cands.find((i) => i.game === preferredGame) : null)
        || cands[0];
      if (chosen) {
        return `<button type="button" class="entity-chip" data-open-item="${escHtml(chosen.id)}">${escMd(nm)}</button>`;
      }
      return `<span class="entity-chip">${escMd(nm)}</span>`;
    }).join("")}</div>`;
  }

  // --------------------------------------------------------------------------
  // Global Reactive State & Game / DLC Scope Helpers
  // --------------------------------------------------------------------------
  const state = {
    route: "overview",
    params: {},
    gameScope: "all", // "all" | "Dark Souls" | "Dark Souls II" | "Dark Souls III"
    dlcScope: "all",  // "all" | "Base Game" | specific DLC name
    charSearch: "",
    charCategory: "all",
    itemSearch: "",
    itemCategory: "all",
    itemRenderLimit: 120,
    dialogueSearch: "",
    gazetteerSearch: "",
    gazetteerType: "bonfires",
    drawerCompareAll: false
  };

  function matchesScope(rec, gameScope = state.gameScope, dlcScope = state.dlcScope) {
    if (!rec) return false;
    if (gameScope !== "all") {
      const gList = rec.games || (rec.game ? [rec.game] : []);
      if (!gList.includes(gameScope) && rec.game !== gameScope && rec.primary_game !== gameScope) {
        return false;
      }
    }
    if (dlcScope !== "all") {
      const dList = rec.dlcs || (rec.dlc ? [rec.dlc] : ["Base Game"]);
      if (dlcScope === "Base Game") {
        if (!dList.includes("Base Game") && !dList.includes("Scholar of the First Sin") && rec.dlc !== "Base Game") {
          return false;
        }
      } else if (!dList.includes(dlcScope) && rec.dlc !== dlcScope) {
        return false;
      }
    }
    return true;
  }

  function renderGameBadges(rec, includeDlc = true) {
    const games = rec.games || (rec.game ? [rec.game] : ["Dark Souls"]);
    const parts = [];
    if (games.length > 1) {
      parts.push('<span class="badge badge-trilogy">TRILOGY</span>');
    }
    for (const g of games) {
      const cls = GAME_BADGE_CLASS[g] || "badge-ds1";
      const short = GAME_SHORT[g] || g;
      parts.push(`<span class="badge ${cls}">${escHtml(short)}</span>`);
    }
    if (includeDlc && rec.dlc && rec.dlc !== "Base Game") {
      parts.push(`<span class="badge badge-dlc">${escHtml(rec.dlc)}</span>`);
    }
    return parts.join("");
  }

  function syncDlcDropdownOptions() {
    const select = document.getElementById("global-dlc-filter");
    if (!select) return;
    const allowed = DLC_OPTIONS_BY_GAME[state.gameScope] || DLC_OPTIONS_BY_GAME.all;
    const prevVal = state.dlcScope;
    const validVals = allowed.map((label) => (label === "All Releases" ? "all" : label));
    if (!validVals.includes(prevVal)) {
      state.dlcScope = "all";
    }
    select.innerHTML = allowed.map((label) => {
      const val = label === "All Releases" ? "all" : label;
      const sel = val === state.dlcScope ? " selected" : "";
      return `<option value="${escHtml(val)}"${sel}>${escHtml(label)}</option>`;
    }).join("");
  }

  function updateScopeBarUI() {
    document.body.dataset.activeGame = state.gameScope;
    document.body.dataset.activeDlc = state.dlcScope;
    document.querySelectorAll("#global-game-selector .game-pill").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.gameScope === state.gameScope));
      btn.classList.toggle("is-active", btn.dataset.gameScope === state.gameScope);
    });
    syncDlcDropdownOptions();

    const charCount = CHARACTERS.filter((c) => matchesScope(c)).length;
    const itemCount = ITEMS.filter((i) => matchesScope(i)).length;
    const spCount = SPEAKERS.filter((s) => matchesScope(s)).reduce((acc, s) => acc + (s.line_count || 0), 0);
    const scopeName = state.gameScope === "all" ? "Unified Trilogy" : state.gameScope;
    const dlcNote = state.dlcScope === "all" ? "" : ` · ${state.dlcScope}`;
    const statsEl = document.getElementById("scope-live-stats");
    if (statsEl) {
      statsEl.textContent = `${scopeName}${dlcNote} · ${charCount.toLocaleString()} Dossiers · ${itemCount.toLocaleString()} Items · ${spCount.toLocaleString()} Lines`;
    }
  }

  // --------------------------------------------------------------------------
  // Primary-Title-Weighted Global Search Engine (<20 ms across Full Trilogy)
  // --------------------------------------------------------------------------
  const SEARCH_DOCS = [];

  (function buildSearchIndex() {
    const makeMask = (games) => (games || []).reduce((m, g) => m | (GAME_BIT[g] || 0), 0) || 7;

    for (const ch of CHARACTERS) {
      const titleKey = foldKey(ch.name);
      const idKey = foldKey(ch.id.replace(/_/g, " "));
      const aliasKey = (ch.aliases || []).map(foldKey).join(" ");
      const bioText = (ch.biography || []).map((b) => `${b.heading} ${(b.paragraphs || []).join(" ")}`).join(" ");
      const quoteText = (ch.iconic_quotes || []).map((q) => q.quote).join(" ");
      const bodyRaw = `${ch.summary || ""} ${ch.lineage || ""} ${bioText} ${(ch.quest_or_encounter || []).join(" ")} ${quoteText}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "character",
        typeLabel: "Character Dossier",
        id: ch.id,
        title: ch.name,
        subtitle: ch.category,
        excerpt: ch.summary || "",
        href: `#characters?id=${encodeURIComponent(ch.id)}`,
        games: ch.games,
        gamesMask: makeMask(ch.games),
        isMultiGame: Boolean(ch.is_multi_game),
        dlc: ch.dlc,
        dlcs: ch.dlcs,
        rec: ch,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey,
        paddedAlias: ` ${aliasKey} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${aliasKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const it of ITEMS) {
      const fullTitle = it.variant_label ? `${it.name} (${it.variant_label})` : it.name;
      const titleKey = foldKey(it.name);
      const idKey = foldKey(it.id.replace(/_/g, " "));
      const aliasKey = foldKey(`${it.variant_label || ""} ${it.category || ""} ${it.subcategory || ""}`);
      const bodyRaw = `${it.info || ""} ${it.caption || ""}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "item",
        typeLabel: it.category || "Item",
        id: it.id,
        title: fullTitle,
        subtitle: `${it.category}${it.subcategory ? " · " + it.subcategory : ""}`,
        excerpt: it.caption || it.info || "",
        openItem: it.id,
        href: `#items?item=${encodeURIComponent(it.id)}`,
        games: it.games,
        gamesMask: makeMask(it.games),
        isMultiGame: Boolean(it.is_cross_trilogy),
        dlc: it.dlc,
        dlcs: it.dlcs,
        rec: it,
        hasPossessiveTitle: /'s\b|s'\b|\u2019s\b|s\u2019\b/i.test(it.name),
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey,
        paddedAlias: ` ${aliasKey} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${aliasKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const ld of LOADING_SCREENS) {
      const titleKey = foldKey(ld.title);
      const idKey = foldKey(ld.id.replace(/_/g, " "));
      const bodyFold = foldText(ld.text);
      const bodyKey = foldKey(ld.text);
      SEARCH_DOCS.push({
        type: "item",
        typeLabel: "Class, Gift & Loading Lore",
        id: ld.id,
        title: ld.title,
        subtitle: "Classes, Gifts & Loading Lore",
        excerpt: ld.text,
        openLoading: ld.id,
        href: `#items?loading=${encodeURIComponent(ld.id)}`,
        games: ld.games,
        gamesMask: makeMask(ld.games),
        isMultiGame: false,
        dlc: ld.dlc,
        dlcs: ld.dlcs,
        rec: ld,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: "loading screen origin class gift",
        paddedAlias: " loading screen origin class gift ",
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} loading screen origin class gift ${bodyKey} ${bodyFold}`
      });
    }

    for (const sp of SPEAKERS) {
      const titleKey = foldKey(sp.speaker_name);
      const idKey = foldKey(sp.speaker_id.replace(/_/g, " "));
      const allLines = [];
      for (const sec of sp.sections || []) {
        for (const ln of sec.lines || []) {
          allLines.push(ln.text);
        }
      }
      const bodyRaw = `${sp.role || ""} ${allLines.join(" \n ")}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "dialogue",
        typeLabel: "Verbatim Dialogue",
        id: sp.speaker_id,
        title: sp.speaker_name,
        subtitle: `${sp.role || "Speaker"} · ${sp.line_count || allLines.length} lines`,
        excerpt: allLines[0] || sp.role || "",
        rawLines: allLines,
        href: `#dialogue?speaker=${encodeURIComponent(sp.speaker_id)}`,
        games: sp.games,
        gamesMask: makeMask(sp.games),
        isMultiGame: false,
        dlc: sp.dlc,
        dlcs: sp.dlcs,
        rec: sp,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: foldKey((sp.regions || []).join(" ")),
        paddedAlias: ` ${foldKey((sp.regions || []).join(" "))} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const era of ERAS) {
      for (const ch of era.chapters || []) {
        const titleKey = foldKey(ch.title);
        const idKey = foldKey(ch.id.replace(/_/g, " "));
        const aliasKey = foldKey((ch.key_figures || []).join(" "));
        const bodyRaw = `${ch.summary || ""} ${(ch.narrative || []).join(" ")}`;
        const bodyFold = foldText(bodyRaw);
        const bodyKey = foldKey(bodyRaw);
        SEARCH_DOCS.push({
          type: "story",
          typeLabel: "Chronicle Chapter",
          id: ch.id,
          title: ch.title,
          subtitle: era.title,
          excerpt: ch.summary || "",
          href: `#story?chapter=${encodeURIComponent(ch.id)}`,
          games: ch.games,
          gamesMask: makeMask(ch.games),
          isMultiGame: Boolean(ch.is_multi_game),
          dlc: ch.dlc,
          dlcs: ch.dlcs,
          rec: ch,
          idKey,
          paddedId: ` ${idKey} `,
          titleKey,
          titleNoThe: stripLeadingThe(titleKey),
          paddedTitle: ` ${titleKey} `,
          aliasKey,
          paddedAlias: ` ${aliasKey} `,
          bodyFold,
          bodyKey,
          allFold: `${titleKey} ${idKey} ${aliasKey} ${bodyKey} ${bodyFold}`
        });
      }
    }

    for (const mys of MYSTERIES) {
      const titleKey = foldKey(mys.title);
      const idKey = foldKey(mys.id.replace(/_/g, " "));
      const bodyRaw = `${mys.answer_short} ${mys.counterpoint} ${mys.question || ""} ${(mys.synthesis || []).join(" ")}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "mystery",
        typeLabel: "Central Mystery",
        id: mys.id,
        title: mys.title,
        subtitle: mys.question,
        excerpt: mys.answer_short,
        href: `#mysteries?id=${encodeURIComponent(mys.id)}`,
        games: mys.games,
        gamesMask: makeMask(mys.games),
        isMultiGame: Boolean(mys.is_multi_game),
        dlc: mys.dlc,
        dlcs: mys.dlcs,
        rec: mys,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: "",
        paddedAlias: " ",
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const end of ENDINGS) {
      const titleKey = foldKey(end.name);
      const idKey = foldKey(end.id.replace(/_/g, " "));
      const bodyRaw = `${end.summary || ""} ${end.age_ushered || ""} ${(end.lore_analysis || []).join(" ")}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "ending",
        typeLabel: "Ending or epilogue",
        id: end.id,
        title: end.name,
        subtitle: `${end.age_ushered || "Conclusion"} · ${end.classification || ""}`,
        excerpt: end.summary || "",
        href: `#endings?id=${encodeURIComponent(end.id)}`,
        games: end.games,
        gamesMask: makeMask(end.games),
        isMultiGame: false,
        dlc: end.dlc,
        dlcs: end.dlcs,
        rec: end,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: foldKey(end.patron_or_architect || ""),
        paddedAlias: ` ${foldKey(end.patron_or_architect || "")} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const frc of FORCES) {
      const titleKey = foldKey(frc.name);
      const idKey = foldKey(frc.id.replace(/_/g, " "));
      const bodyRaw = `${frc.domain || ""} ${(frc.lore || []).join(" ")}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "world",
        typeLabel: "Cosmic Force & Lord Soul",
        id: frc.id,
        title: frc.name,
        subtitle: frc.domain || "Cosmic Principle",
        excerpt: (frc.lore && frc.lore[0]) || frc.domain || "",
        href: `#world?tab=forces&id=${encodeURIComponent(frc.id)}`,
        games: frc.games,
        gamesMask: makeMask(frc.games),
        isMultiGame: Boolean(frc.is_multi_game),
        dlc: frc.dlc,
        dlcs: frc.dlcs,
        rec: frc,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: foldKey(frc.symbol_or_medium || ""),
        paddedAlias: ` ${foldKey(frc.symbol_or_medium || "")} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const fac of FACTIONS) {
      const titleKey = foldKey(fac.name);
      const idKey = foldKey(fac.id.replace(/_/g, " "));
      const bodyRaw = `${fac.philosophy || ""} ${(fac.history || []).join(" ")}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "world",
        typeLabel: "Covenant, Kingdom & Order",
        id: fac.id,
        title: fac.name,
        subtitle: fac.headquarters || "Order",
        excerpt: fac.philosophy || (fac.history && fac.history[0]) || "",
        href: `#world?tab=factions&id=${encodeURIComponent(fac.id)}`,
        games: fac.games,
        gamesMask: makeMask(fac.games),
        isMultiGame: Boolean(fac.is_multi_game),
        dlc: fac.dlc,
        dlcs: fac.dlcs,
        rec: fac,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: foldKey((fac.leaders || []).join(" ")),
        paddedAlias: ` ${foldKey((fac.leaders || []).join(" "))} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }

    for (const reg of REGIONS) {
      const titleKey = foldKey(reg.name);
      const idKey = foldKey(reg.id.replace(/_/g, " "));
      const subNames = (reg.subregions || []).map(s => `${s.name} ${s.lore}`).join(" ");
      const bodyRaw = `${reg.era_character || ""} ${(reg.overview || []).join(" ")} ${subNames}`;
      const bodyFold = foldText(bodyRaw);
      const bodyKey = foldKey(bodyRaw);
      SEARCH_DOCS.push({
        type: "world",
        typeLabel: "Geographic Region",
        id: reg.id,
        title: reg.name,
        subtitle: reg.era_character || reg.game,
        excerpt: (reg.overview && reg.overview[0]) || reg.era_character || "",
        href: `#world?tab=regions&id=${encodeURIComponent(reg.id)}`,
        games: reg.games,
        gamesMask: makeMask(reg.games),
        isMultiGame: Boolean(reg.is_multi_game),
        dlc: reg.dlc,
        dlcs: reg.dlcs,
        rec: reg,
        idKey,
        paddedId: ` ${idKey} `,
        titleKey,
        titleNoThe: stripLeadingThe(titleKey),
        paddedTitle: ` ${titleKey} `,
        aliasKey: foldKey(subNames),
        paddedAlias: ` ${foldKey(subNames)} `,
        bodyFold,
        bodyKey,
        allFold: `${titleKey} ${idKey} ${bodyKey} ${bodyFold}`
      });
    }
  })();

  const DERIVATIVE_ITEM_PREFIX_RE = /^(?:soul|cinders|ashes|crown|armor|armour|helm|gauntlets|leggings|set|robe|hood|mask|greatsword|sword|blade|spear|halberd|hammer|axe|bow|catalyst|staff|talisman|chime|shield|greatshield|ring|key|mirror|bone)\s+of\b/;
  const DERIVATIVE_ITEM_SUFFIX_RE = /\b(?:ashes|soul|cinders|set|armor|armour|helm|hood|mask|crown|robe|vest|garb|gauntlets|gloves|leggings|trousers|boots|ring|catalyst|talisman|chime|scroll|tome|key)$/;

  /**
   * Executes global search in <20 ms with primary-title & ID weights (1350–2845 pts)
   * strictly dominating alias & body weights (<= 470 pts).
   */
  function runGlobalSearch(rawQuery, gameScope = state.gameScope, dlcScope = state.dlcScope, typeFilter = "all") {
    const t0 = performance.now();
    const qTrim = String(rawQuery || "").trim();
    if (!qTrim) {
      return { results: [], elapsedMs: 0 };
    }
    const qFold = foldText(qTrim);
    const qKey = foldKey(qTrim);
    const qNoThe = stripLeadingThe(qKey);
    const qWords = qKey.split(" ").filter(Boolean);
    if (!qWords.length) {
      return { results: [], elapsedMs: 0 };
    }

    const activeMask = gameScope === "all" ? 7 : (GAME_BIT[gameScope] || 7);
    const firstWord = qWords[0];
    const paddedQ = ` ${qKey} `;
    const matches = [];

    for (let i = 0, len = SEARCH_DOCS.length; i < len; i++) {
      const doc = SEARCH_DOCS[i];
      if ((doc.gamesMask & activeMask) === 0) continue;
      if (typeFilter !== "all" && doc.type !== typeFilter) continue;
      if (dlcScope !== "all" && !matchesScope(doc.rec, "all", dlcScope)) continue;

      // Fast short-circuit
      if (doc.allFold.indexOf(firstWord) === -1) continue;
      let allPresent = true;
      for (let w = 1; w < qWords.length; w++) {
        if (doc.allFold.indexOf(qWords[w]) === -1) {
          allPresent = false;
          break;
        }
      }
      if (!allPresent) continue;

      const typeBoost = doc.type === "character" ? 220 : (doc.type === "dialogue" ? -40 : 80);
      const multiBoost = doc.isMultiGame ? 25 : 0;
      let score = 0;

      // Primary Title & Canonical ID Tiers (1350 - 2845 pts)
      if (doc.titleKey === qKey || (qNoThe.length >= 4 && doc.titleNoThe === qNoThe)) {
        score = 2600 + typeBoost + multiBoost;
      } else if (doc.idKey === qKey) {
        score = 2450 + typeBoost + multiBoost;
      } else if (doc.paddedTitle.indexOf(paddedQ) !== -1) {
        const startsBonus = doc.paddedTitle.indexOf(paddedQ) === 0 ? 45 : 0;
        const isDerivItem = doc.type === "item" && (
          doc.hasPossessiveTitle ||
          (DERIVATIVE_ITEM_PREFIX_RE.test(doc.titleKey) && !DERIVATIVE_ITEM_PREFIX_RE.test(qKey)) ||
          (DERIVATIVE_ITEM_SUFFIX_RE.test(doc.titleKey) && !DERIVATIVE_ITEM_SUFFIX_RE.test(qKey))
        );
        const derivPen = isDerivItem ? 160 : 0;
        score = 1900 + startsBonus + typeBoost + multiBoost - derivPen + Math.max(0, 70 - doc.titleKey.length);
      } else if (doc.paddedId.indexOf(paddedQ) !== -1) {
        score = 1720 + typeBoost + multiBoost;
      } else {
        // Check if all query words are whole words in primary title or ID
        let allInTitle = true;
        let allInId = true;
        for (let w = 0; w < qWords.length; w++) {
          const pw = ` ${qWords[w]} `;
          if (doc.paddedTitle.indexOf(pw) === -1) allInTitle = false;
          if (doc.paddedId.indexOf(pw) === -1) allInId = false;
        }
        if (allInTitle) {
          score = 1610 + typeBoost + multiBoost;
        } else if (allInId) {
          score = 1480 + typeBoost + multiBoost;
        } else if (qKey.length >= 4 && doc.titleKey.indexOf(qKey) !== -1) {
          score = 1360 + (typeBoost >> 1);
        } else if (doc.aliasKey && doc.aliasKey === qKey) {
          // Alias & Body Tiers (strictly <= 470 pts!)
          score = 465 + (doc.type === "character" ? 5 : 0);
        } else if (doc.paddedAlias.indexOf(paddedQ) !== -1) {
          score = 435;
        } else if (qKey.length >= 4 && doc.aliasKey.indexOf(qKey) !== -1) {
          score = 370;
        } else if (doc.bodyFold.indexOf(qFold) !== -1 || doc.bodyKey.indexOf(qKey) !== -1) {
          score = 445 + (doc.type === "dialogue" ? 15 : 0);
        } else {
          score = 185;
        }
      }

      matches.push({ doc, score });
    }

    matches.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
    const elapsedMs = performance.now() - t0;
    return { results: matches, elapsedMs };
  }

  // Expose search benchmark helper for automated E2E verification
  window.DS_CODEX = {
    runGlobalSearch,
    resolveEntityChip,
    getMedia,
    openMediaLightbox,
    setGameScope: (g) => {
      state.gameScope = g;
      updateScopeBarUI();
      resetScope();
    },
    setDlcScope: (d) => {
      state.dlcScope = d;
      updateScopeBarUI();
      resetScope();
    },
    openItemDrawer: (id, compare) => navigate(urlFor("items", {item:id, compare:compare ? "1" : ""})),
    state
  };

  // --------------------------------------------------------------------------
  // Primary-Source & Cross-Trilogy Continuity Slide-Over Drawer
  // --------------------------------------------------------------------------
  const drawerEl = document.getElementById("source-drawer");
  const drawerBackdropEl = document.getElementById("drawer-backdrop");
  const drawerBadgesEl = document.getElementById("drawer-badges");
  const drawerBodyEl = document.getElementById("drawer-body");

  function syncDialogState() {
    // The spoiler gate can conceal an otherwise open inspector. Never block
    // the gate, its controls, or the shared reader’s native modal dialog.
    const visible = !drawerEl.hidden && !drawerEl.classList.contains("ar-hidden");
    document.body.classList.toggle("inspecting", visible);
    for (const node of document.querySelectorAll("#site-header,#app-main,.site-footer,.ar-bar,#ar-exit")) {
      node.inert = visible;
    }
    if (visible) document.getElementById("drawer-close-btn").focus({preventScroll:true});
  }

  new MutationObserver(() => {
    if (!drawerEl.hidden && document.body.classList.contains("inspecting") === drawerEl.classList.contains("ar-hidden")) syncDialogState();
  }).observe(drawerEl, {attributes:true, attributeFilter:["class"]});

  function hideDrawer() {
    drawerEl.hidden = true;
    drawerEl.classList.remove("is-wide");
    drawerBackdropEl.hidden = true;
    drawerBodyEl.replaceChildren();
    syncDialogState();
  }

  function revealDrawer() {
    drawerEl.hidden = drawerBackdropEl.hidden = false;
    drawerBodyEl.scrollTop = 0;
    syncDialogState();
  }

  function closeDrawer() {
    if (history.state?.sourceReturn) return history.back();
    delete state.params.item;
    delete state.params.loading;
    delete state.params.compare;
    hideDrawer();
    saveRoute();
    document.getElementById("app-main").focus({preventScroll:true});
  }

  function openItemDrawer(itemId, compareMode = false) {
    const item = IDX.itemById.get(itemId);
    if (!item || !drawerEl) return;
    state.drawerCompareAll = Boolean(compareMode);

    const cgKey = item.continuity_group;
    const siblingIds = (cgKey && CONTINUITY_GROUPS[cgKey]) ? CONTINUITY_GROUPS[cgKey] : [];
    const siblings = siblingIds.map((id) => IDX.itemById.get(id)).filter(Boolean);
    const hasContinuity = siblings.length >= 2;
    const distinctGames = new Set(siblings.map((s) => s.game));

    drawerEl.classList.toggle("is-wide", hasContinuity && state.drawerCompareAll);
    drawerBadgesEl.innerHTML = `
      <div class="badge-row">
        ${renderGameBadges(item)}
        <span class="badge badge-cat">${escHtml(item.category)}</span>
        ${item.fmg_id !== null && item.fmg_id !== undefined ? `<span class="badge badge-fmg">FMG #${escHtml(item.fmg_id)}</span>` : ""}
      </div>
    `;

    let continuityHtml = "";
    if (hasContinuity) {
      const switcherLabel = distinctGames.size >= 2
        ? "Cross-Trilogy Artifact Evolution (Lordran ↔ Drangleic ↔ Lothric)"
        : "Same-Game Distinct Primary-Source Variants";
      continuityHtml = `
        <div class="continuity-box">
          <div class="continuity-header">
            <span class="continuity-title">${escHtml(switcherLabel)}</span>
            <button type="button" class="continuity-btn ${state.drawerCompareAll ? "is-active" : ""}" data-toggle-compare="${escHtml(item.id)}">
              ${state.drawerCompareAll ? "Single Relic View" : `Compare All ${siblings.length} Versions Side-by-Side`}
            </button>
          </div>
          <div class="continuity-switcher variant-switcher" role="tablist" aria-label="Cross-Trilogy Continuity Switcher">
            ${siblings.map((sib) => {
              const gShort = GAME_SHORT[sib.game] || sib.game;
              const vSuffix = sib.variant_label ? ` · ${sib.variant_label}` : (sib.name !== item.name ? ` · ${sib.name}` : "");
              const activeCls = sib.id === item.id ? "is-active" : "";
              return `<button type="button" class="continuity-btn ${activeCls}" data-switch-item="${escHtml(sib.id)}">${escHtml(gShort)}${escHtml(vSuffix)}</button>`;
            }).join("")}
          </div>
          ${state.drawerCompareAll ? `
            <div class="continuity-compare-grid">
              ${siblings.map((sib) => {
                const sibIcon = getMedia("items", sib.id)[0] || null;
                return `
                  <div class="continuity-col">
                    ${sibIcon ? `
                      <div class="compare-item-icon-wrap">
                        <button type="button" class="compare-item-icon" data-lightbox-section="items" data-lightbox-id="${escHtml(sib.id)}" data-lightbox-index="0" aria-label="Inspect icon for ${escHtml(sib.name)} (${escHtml(sib.game)})">
                          <img src="${escHtml(sibIcon.file)}" alt="${escHtml(sibIcon.alt || sib.name)}" loading="lazy" decoding="async"${mediaDimsAttrs(sibIcon)}>
                          <span class="media-expand-hint" aria-hidden="true">&#10530;</span>
                        </button>
                      </div>
                    ` : ""}
                    <div class="badge-row" style="margin-bottom:6px">${renderGameBadges(sib)}</div>
                    <h4 style="margin:0 0 6px;color:var(--accent-gold-bright);font-family:var(--font-display)">${escMd(sib.name)}${sib.variant_label ? ` <small>(${escMd(sib.variant_label)})</small>` : ""}</h4>
                    ${sib.info ? `<p style="font-size:0.8rem;color:var(--text-muted);margin:0 0 8px">${formatFmgText(sib.info, sib.game)}</p>` : ""}
                    <div style="font-size:0.85rem;color:var(--text-primary)">
                      ${sib.caption.split(/\n\s*\n/).map((p) => `<p style="margin:0 0 8px">${formatFmgText(p, sib.game)}</p>`).join("")}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          ` : ""}
        </div>
      `;
    }

    const linkedCharIds = (XREF.item_to_chars && XREF.item_to_chars[item.id]) || [];
    const linkedChars = linkedCharIds.map((cid) => IDX.charById.get(cid)).filter(Boolean);
    const itemMedia = getMedia("items", item.id);
    const primaryItemIcon = itemMedia[0] || null;

    const paragraphs = String(item.caption || "").split(/\n\s*\n/).filter(Boolean);
    const drawerHeaderHtml = primaryItemIcon ? `
      <div class="drawer-item-head">
        <button type="button" class="drawer-item-specimen" data-lightbox-section="items" data-lightbox-id="${escHtml(item.id)}" data-lightbox-index="0" aria-label="Inspect full icon: ${escHtml(primaryItemIcon.alt || item.name)}">
          <img src="${escHtml(primaryItemIcon.file)}" alt="${escHtml(primaryItemIcon.alt || item.name)}" loading="eager" decoding="async"${mediaDimsAttrs(primaryItemIcon)}>
          <span class="media-expand-hint" aria-hidden="true">&#10530;</span>
        </button>
        <div class="drawer-item-head-info">
          <h2 class="drawer-title" id="drawer-title" data-archive-item="${escHtml(item.id)}">${escMd(item.name)}${item.variant_label ? ` <span style="font-size:0.75em;color:var(--text-secondary)">(${escMd(item.variant_label)})</span>` : ""}</h2>
          <div class="drawer-item-sub">
            <strong>${escHtml(item.game)}</strong>${item.subcategory ? ` · ${escHtml(item.subcategory)}` : ""}
          </div>
        </div>
      </div>
    ` : `
      <h2 class="drawer-title" id="drawer-title" data-archive-item="${escHtml(item.id)}">${escMd(item.name)}${item.variant_label ? ` <span style="font-size:0.75em;color:var(--text-secondary)">(${escMd(item.variant_label)})</span>` : ""}</h2>
      <div style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:10px">
        <strong>${escHtml(item.game)}</strong>${item.subcategory ? ` · ${escHtml(item.subcategory)}` : ""}
      </div>
    `;
    drawerBodyEl.innerHTML = `
      ${drawerHeaderHtml}
      ${continuityHtml}
      ${item.info ? `<div class="reader-summary" style="margin-bottom:12px">${formatFmgText(item.info, item.game)}</div>` : ""}
      <div class="section-kicker">Verbatim FMG Item Caption</div>
      <div class="verbatim-caption-box">
        ${paragraphs.map((p) => `<p>${formatFmgText(p, item.game)}</p>`).join("")}
      </div>
      ${linkedChars.length ? `
        <div style="margin-top:18px">
          <div class="section-kicker">Linked Character Dossiers (${linkedChars.length})</div>
          <div class="chip-list">
            ${linkedChars.map((c) => `<a class="entity-chip" href="#characters?id=${encodeURIComponent(c.id)}" data-close-drawer="1">${escMd(c.name)}</a>`).join("")}
          </div>
        </div>
      ` : ""}
    `;

    revealDrawer();
  }

  function openLoadingDrawer(loadId) {
    const ld = IDX.loadingById.get(loadId);
    if (!ld || !drawerEl) return;
    drawerEl.classList.remove("is-wide");
    drawerBadgesEl.innerHTML = `
      <div class="badge-row">
        ${renderGameBadges(ld)}
        <span class="badge badge-cat">Classes, Gifts &amp; Loading Lore</span>
        ${ld.fmg_id !== null && ld.fmg_id !== undefined ? `<span class="badge badge-fmg">FMG #${escHtml(ld.fmg_id)}</span>` : ""}
      </div>
    `;
    const paragraphs = String(ld.text || "").split(/\n\s*\n/).filter(Boolean);
    const ldIcon = getMedia("items", ld.id)[0] || null;
    drawerBodyEl.innerHTML = `
      ${ldIcon ? `
        <div class="drawer-item-head">
          <button type="button" class="drawer-item-specimen" data-lightbox-section="items" data-lightbox-id="${escHtml(ld.id)}" data-lightbox-index="0" aria-label="Inspect full image: ${escHtml(ldIcon.alt || ld.title)}">
            <img src="${escHtml(ldIcon.file)}" alt="${escHtml(ldIcon.alt || ld.title)}" loading="eager" decoding="async"${mediaDimsAttrs(ldIcon)}>
            <span class="media-expand-hint" aria-hidden="true">&#10530;</span>
          </button>
          <div class="drawer-item-head-info">
            <h2 class="drawer-title" id="drawer-title" data-archive-item="${escHtml(ld.id)}">${escMd(ld.title)}</h2>
            <div class="drawer-item-sub"><strong>${escHtml(ld.game)}</strong></div>
          </div>
        </div>
      ` : `<h2 class="drawer-title" id="drawer-title" data-archive-item="${escHtml(ld.id)}">${escMd(ld.title)}</h2>`}
      <div class="section-kicker" style="margin-top:14px">Verbatim Menu &amp; Loading Screen Text</div>
      <div class="verbatim-caption-box">
        ${paragraphs.map((p) => `<p>${formatFmgText(p, ld.game)}</p>`).join("")}
      </div>
    `;
    revealDrawer();
  }

  // --------------------------------------------------------------------------
  // View 1: #overview — Dashboard, Balanced Epigraph, 1-Row CTAs & Continuity
  // --------------------------------------------------------------------------
  function renderOverview(container) {
    const ov = STORY.overview || {};
    const epQuote = stripOuterQuotesIfWhole(ov.epigraph_quote || "In the Age of Ancients the world was unformed, shrouded by fog. A land of gray crags, Archtrees and Everlasting Dragons. But then there was Fire, and with fire came disparity.");
    const epAttr = String(ov.epigraph_attribution || "Opening Prologue of Dark Souls").replace(/^[\s\u2014\u2013\-]+/, "").trim();

    const scopedChars = CHARACTERS.filter((c) => matchesScope(c));
    const scopedMultiChars = scopedChars.filter((c) => c.is_multi_game);
    const scopedItems = ITEMS.filter((i) => matchesScope(i));
    const scopedLoading = LOADING_SCREENS.filter((l) => matchesScope(l));
    const scopedSpeakers = SPEAKERS.filter((s) => matchesScope(s));
    const scopedLines = scopedSpeakers.reduce((acc, s) => acc + (s.line_count || 0), 0);
    const scopedChapters = ERAS.flatMap((e) => e.chapters || []).filter((c) => matchesScope(c));
    const scopedMysteries = MYSTERIES.filter((m) => matchesScope(m));
    const scopedEndings = ENDINGS.filter((e) => matchesScope(e));
    const continuityCount = new Set(scopedItems.filter(i => i.has_continuity).map(i => i.continuity_group)).size;

    // Pick iconic cross-trilogy artifacts & figures to showcase
    const featuredRelics = ["Moonlight Greatsword", "Sunlight Medal", "Elite Knight Armor", "Estus Flask", "Havel's Ring", "Chaos Blade"]
      .map((nm) => {
        const list = IDX.itemsByNameFold.get(foldKey(nm)) || [];
        return list.find((i) => matchesScope(i));
      })
      .filter(Boolean);

    const featuredMultiFigures = ["gwyn_lord_of_cinder", "knight_artorias", "unbreakable_patches", "dark_sun_gwyndolin", "andre_of_astora", "nameless_king", "manus_father_of_the_abyss", "aldia_scholar_of_the_first_sin", "slave_knight_gael"]
      .map((id) => IDX.charById.get(id))
      .filter((c) => c && matchesScope(c))
      .slice(0, 8);

    container.innerHTML = `
      <section class="hero-panel">
        <div class="hero-emblem-row">
          <svg width="42" height="42"><use href="#icon-lordvessel"></use></svg>
          <svg width="54" height="54"><use href="#icon-darksign"></use></svg>
          <svg width="42" height="42"><use href="#icon-bonfire"></use></svg>
        </div>
        <h1 class="hero-title">${escMd(ov.title || "The First Flame Codex: Complete Unified History of the Dark Souls Trilogy")}</h1>
        <p class="hero-subtitle">${escMd(ov.subtitle || "From the Gray Crags of the Age of Ancients through Lordran, Drangleic, and Lothric to the Blood of the Dark Soul at World's End")}</p>
        <blockquote class="hero-epigraph">
          <p class="epigraph-text">\u201c${escMd(epQuote)}\u201d</p>
          <cite class="epigraph-cite">\u2014 ${escMd(epAttr)}</cite>
        </blockquote>
        <div class="hero-ctas">
          <a href="#story" class="btn btn-primary"><svg width="16" height="16"><use href="#icon-story"></use></svg>Read Unified Chronicle</a>
          <a href="#characters" class="btn"><svg width="16" height="16"><use href="#icon-characters"></use></svg>Explore ${scopedChars.length} Dossiers</a>
          <a href="#lineage" class="btn"><svg width="16" height="16"><use href="#icon-lineage"></use></svg>Trilogy Lineage Graph</a>
          <a href="#items" class="btn"><svg width="16" height="16"><use href="#icon-items"></use></svg>Inspect ${scopedItems.length.toLocaleString()} Relics</a>
        </div>
      </section>

      <section class="stats-grid" aria-label="Live Trilogy Corpus Statistics">
        <a href="#characters" class="stat-card">
          <span class="stat-value">${scopedChars.length.toLocaleString()}</span>
          <span class="stat-label">Character Dossiers</span>
          <span class="stat-sub">${scopedMultiChars.length} cross-trilogy figures</span>
        </a>
        <a href="#items" class="stat-card">
          <span class="stat-value">${(scopedItems.length + scopedLoading.length).toLocaleString()}</span>
          <span class="stat-label">Items &amp; related texts</span>
          <span class="stat-sub">${scopedItems.length.toLocaleString()} items + ${scopedLoading.length} loading/origins</span>
        </a>
        <a href="#dialogue" class="stat-card">
          <span class="stat-value">${scopedLines.toLocaleString()}</span>
          <span class="stat-label">Dialogue &amp; other lines</span>
          <span class="stat-sub">${scopedSpeakers.length} speakers &amp; monuments</span>
        </a>
        <a href="#story" class="stat-card">
          <span class="stat-value">${scopedChapters.length}</span>
          <span class="stat-label">Historical Chapters</span>
          <span class="stat-sub">Across ${ERAS.filter((e) => matchesScope(e)).length} chronological eras</span>
        </a>
        <a href="#mysteries" class="stat-card">
          <span class="stat-value">${scopedMysteries.length} / ${scopedEndings.length}</span>
          <span class="stat-label">Mysteries &amp; conclusions</span>
          <span class="stat-sub">${scopedMysteries.length} essays · ${scopedEndings.length} endings &amp; epilogues</span>
        </a>
        <a href="#items?cat=__continuity__" class="stat-card">
          <span class="stat-value">${continuityCount.toLocaleString()}</span>
          <span class="stat-label">Continuity Groups</span>
          <span class="stat-sub">DS1 ↔ DS2 ↔ DS3 relic evolution</span>
        </a>
      </section>

      <div class="overview-two-col">
        <article class="card prose-block">
          <div class="section-kicker">Historical Synthesis</div>
          <h2 class="section-title" style="font-size:1.45rem">One Fire Across Three Ages: Lordran, Drangleic &amp; Lothric</h2>
          ${(ov.introduction && ov.introduction.length
            ? ov.introduction
            : ["Across Dark Souls, Dark Souls II: Scholar of the First Sin, and Dark Souls III, every kingdom rises upon the cooling ash of Gwyn's First Sin — the branding of mankind with the Seal of Fire and the unnatural yoking of time to a fading Flame."]
          ).map((p) => `<p>${escMd(p)}</p>`).join("")}

          ${ov.canon_note && ov.canon_note.length ? `
            <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle)">
              <div class="section-kicker">How to read the evidence</div>
              ${ov.canon_note.map((p) => `<p style="font-size:0.9rem;color:var(--text-secondary)">${escMd(p)}</p>`).join("")}
            </div>
          ` : ""}
        </article>

        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="card">
            <div class="section-kicker">Interpretation · The great souls</div>
            <h3 style="margin:0 0 8px;font-family:var(--font-display);color:var(--accent-gold-bright)">The Four Great Souls Across the Cycles</h3>
            <p style="margin:0;font-size:0.86rem;color:var(--text-secondary)">One possible reading follows the themes of four souls through later ages. The arrows mark parallels as well as transfers of power.</p>
            <div class="lord-souls-grid">
              <div class="lord-soul-card">
                <h4>Light Soul — Gwyn</h4>
                <p>Lord of Sunlight → Old Iron King's Ineffable Soul → Lords of Cinder &amp; Soul of Cinder.</p>
              </div>
              <div class="lord-soul-card">
                <h4>Life Soul — Izalith</h4>
                <p>Witch of Izalith &amp; Bed of Chaos → The Lost Sinner's Old Witch Soul → Smoldering Demon Kind.</p>
              </div>
              <div class="lord-soul-card">
                <h4>Death Soul — Nito</h4>
                <p>First of the Dead → The Rotten's Old Dead One Soul → Aldrich &amp; Deep Stagnation.</p>
              </div>
              <div class="lord-soul-card">
                <h4>Dark Soul — Pygmy</h4>
                <p>Furtive Pygmy &amp; Ringed City → Manus &amp; Daughters of Abyss → Slave Knight Gael's Blood.</p>
              </div>
            </div>
          </section>

          <section class="card">
            <div class="section-kicker">Cross-Trilogy Continuity</div>
            <h3 style="margin:0 0 8px;font-family:var(--font-display);color:var(--accent-gold-bright)">Compare Recurring Relics (DS1 ↔ DS2 ↔ DS3)</h3>
            <p style="margin:0 0 10px;font-size:0.85rem;color:var(--text-secondary)">${featuredRelics.length ? "Select a relic to compare its descriptions across games." : "Choose All releases to see recurring relics."}</p>
            <div class="chip-list">
              ${featuredRelics.map((it) => `<button type="button" class="entity-chip" data-open-item="${escHtml(it.id)}" data-open-compare="1">${escMd(it.name)}</button>`).join("")}
            </div>
            ${featuredMultiFigures.length ? `
              <div class="section-kicker" style="margin-top:16px">Key Figures in Active Scope</div>
              <div class="chip-list">
                ${featuredMultiFigures.map((c) => `<a class="entity-chip" href="#characters?id=${encodeURIComponent(c.id)}">${escMd(c.name)}</a>`).join("")}
              </div>
            ` : ""}
          </section>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // View 2: #story — 9-Era Unified Historical Chronicle & Primary Citations
  // --------------------------------------------------------------------------
  function renderStory(container) {
    const filteredEras = ERAS.map((era) => ({
      ...era,
      filteredChapters: (era.chapters || []).filter((ch) => matchesScope(ch))
    })).filter((era) => era.filteredChapters.length > 0);

    if (!filteredEras.length) {
      delete state.params.chapter;
      container.innerHTML = `<div class="empty-state">No Chronicle chapters match the selected Game / Release filter.</div>`;
      return;
    }

    const allVisibleChapters = filteredEras.flatMap((e) => e.filteredChapters);
    const activeChapter = allVisibleChapters.find(ch => ch.id === state.params.chapter)
      || filteredEras.find(era => era.id === state.params.era)?.filteredChapters[0]
      || allVisibleChapters[0];
    state.params.chapter = activeChapter.id;

    const activeIdx = allVisibleChapters.findIndex((c) => c.id === activeChapter.id);
    const prevChap = activeIdx > 0 ? allVisibleChapters[activeIdx - 1] : null;
    const nextChap = activeIdx >= 0 && activeIdx < allVisibleChapters.length - 1 ? allVisibleChapters[activeIdx + 1] : null;

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Chronicle · Editorial reading</div>
        <h1 class="section-title">The Nine Eras of Fire, Disparity &amp; Ash</h1>
        <p class="section-subtitle">${allVisibleChapters.length} chapters across ${filteredEras.length} eras. Bracketed numbers lead to source text.</p>
      </div>
      <div class="split-layout">
        <aside class="sidebar-rail" aria-label="Era and Chapter Timeline">
          ${filteredEras.map((era) => `
            <div class="rail-group-title">${escMd(era.title)}</div>
            ${era.filteredChapters.map((ch) => `
              <button type="button" class="rail-item-btn ${ch.id === activeChapter.id ? "is-active" : ""}" data-nav-hash="#story?chapter=${encodeURIComponent(ch.id)}">
                <div class="badge-row">${renderGameBadges(ch, false)}</div>
                <span class="rail-item-title">${escMd(ch.title)}</span>
              </button>
            `).join("")}
          `).join("")}
        </aside>

        <article class="reader-card" data-archive-chapter="${escHtml(activeChapter.id)}">
          <div class="badge-row">
            ${renderGameBadges(activeChapter)}
            <span class="badge badge-cat">${escHtml(activeChapter.era_title || "")}</span>
          </div>
          <h2 class="reader-title">${escMd(activeChapter.title)}</h2>
          ${activeChapter.summary ? `<div class="reader-summary">${escMd(activeChapter.summary)}</div>` : ""}
          ${evidenceJump(activeChapter.citations)}
          ${renderEssay(activeChapter.narrative, activeChapter.citations)}

          <div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border-subtle)">
            <div class="section-kicker">Key Historical Figures</div>
            ${renderFigureChips(activeChapter.key_figures || [])}
          </div>

          ${activeChapter.key_locations && activeChapter.key_locations.length ? `
            <div style="margin-top:16px">
              <div class="section-kicker">Key Locations &amp; Realms</div>
              ${renderLocationChips(activeChapter.key_locations)}
            </div>
          ` : ""}

          ${activeChapter.citations && activeChapter.citations.length ? `
            <div style="margin-top:22px;padding-top:18px;border-top:1px solid var(--border-subtle)">
              <div class="section-kicker">Sources (${activeChapter.citations.length})</div>
              <div class="citations-grid" id="sources" tabindex="-1">
                ${activeChapter.citations.map(renderCitationCardHtml).join("")}
              </div>
            </div>
          ` : ""}

          <div style="display:flex;justify-content:space-between;gap:12px;margin-top:26px;padding-top:18px;border-top:1px solid var(--border-subtle)">
            ${prevChap ? `<a class="btn" href="#story?chapter=${encodeURIComponent(prevChap.id)}">← ${escMd(prevChap.title)}</a>` : `<span></span>`}
            ${nextChap ? `<a class="btn btn-primary" href="#story?chapter=${encodeURIComponent(nextChap.id)}">${escMd(nextChap.title)} →</a>` : `<span></span>`}
          </div>
        </article>
      </div>
    `;
  }

  function evidenceJump(cards) {
    return cards?.length ? `<button type="button" class="entity-chip evidence-jump" data-evidence>
      View ${cards.length} sources ↓</button>` : "";
  }

  function renderEssay(paragraphs, cards = []) {
    const used = new Set();
    return `<div class="prose-block">${paragraphs.map(p => {
      // Keep sentence order and source numbers stable. Add a reference beside
      // the first explicit mention of a source or a quotation from it.
      const parts = [];
      for (const sentence of p.split(/(?<=[.?!])\s+(?=[A-Z“‘])/u)) {
        const last = parts.length - 1;
        if (last < 0 || (parts[last].length >= 260 && parts[last].length + sentence.length > 530)) parts.push(sentence);
        else parts[last] += " " + sentence;
      }
      return parts.map(text => {
        const key = " " + foldKey(text) + " ";
        const refs = cards.map((card, index) => {
          const label = foldKey(card.source || card.source_name);
          const passage = foldKey(card.quote).split(" ").slice(0, 7).join(" ");
          if (used.has(index) || !((label.length > 6 && key.includes(" " + label + " ")) ||
              (passage.length > 20 && key.includes(" " + passage + " ")))) return "";
          used.add(index);
          return ` <button type="button" class="inline-source" data-evidence="${index + 1}"
            title="${escHtml(card.source || card.source_name)}" aria-label="Read source ${index + 1}, ${escHtml(card.source || card.source_name)}">[${index + 1}]</button>`;
        }).join("");
        return `<p>${escMd(text)}${refs}</p>`;
      }).join("");
    }).join("")}</div>`;
  }

  function renderCitationCardHtml(card, index) {
    const {game, kind, record_id: id, line_start: first, line_end: last} = card;
    const label = card.source || card.speaker || card.source_name;
    const code = kind === "dialogue" ? ` · #${first}${last !== first ? "–" + last : ""}` : "";
    const hash = kind === "item" ? `#items?item=${encodeURIComponent(id)}`
      : `#dialogue?speaker=${encodeURIComponent(id)}&line=${first}&end=${last}&at=${card.line_index}`;
    return `
      <a class="citation-card is-clickable" href="${escHtml(hash)}" data-source-id="${escHtml(id)}"
         data-line-start="${first ?? ""}" data-line-end="${last ?? ""}">
        <div class="badge-row">
          <span class="badge ${GAME_BADGE_CLASS[game]}">${GAME_SHORT[game]}</span>
          <span class="badge badge-cat">${kind}${code}</span>
          ${card.is_cut ? '<span class="badge badge-dlc">Cut / unused text</span>' : ""}
        </div>
        <strong>${index + 1}. ${escMd(label)}${card.variant ? " · " + escMd(card.variant) : ""}</strong>
        <p class="citation-quote">${renderQuotedHtml(card.quote, game)}</p>
        ${card.insight || card.context ? `<p class="citation-insight">${card.insight ? "<b>Reading</b> · " : ""}${escMd(card.insight || card.context)}</p>` : ""}
        <span class="source-go">View ${kind === "item" ? "item" : "passage"} →</span>
      </a>
    `;
  }

  // --------------------------------------------------------------------------
  // View 3: #mysteries — 12 Cross-Trilogy Mystery Synthesis Essays
  // --------------------------------------------------------------------------
  function renderMysteries(container) {
    const visible = MYSTERIES.filter((m) => matchesScope(m));
    if (!visible.length) {
      delete state.params.id;
      container.innerHTML = `<div class="empty-state">No Mystery essays match the active Game / Release filter.</div>`;
      return;
    }
    let active = IDX.mysteryById.get(state.params.id);
    if (!active || !visible.some((m) => m.id === active.id)) {
      active = visible[0];
    }
    state.params.id = active.id;
    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Essays across the trilogy</div>
        <h1 class="section-title">Mysteries of the First Flame</h1>
        <p class="section-subtitle">Read the evidence, the argument and another possible reading.</p>
      </div>
      <div class="split-layout">
        <aside class="sidebar-rail" aria-label="Mysteries Directory">
          ${visible.map(m => `
            <button type="button" class="rail-item-btn ${m.id === active.id ? "is-active" : ""}" data-nav-hash="#mysteries?id=${encodeURIComponent(m.id)}">
              <div class="badge-row">${renderGameBadges(m, false)}</div>
              <span class="rail-item-title">${escMd(m.title)}</span>
            </button>
          `).join("")}
        </aside>

        <article class="reader-card" data-archive-mystery="${escHtml(active.id)}">
          <div class="badge-row">${renderGameBadges(active)}</div>
          <h2 class="reader-title">${escMd(active.title)}</h2>
          <div class="reader-summary"><strong>${escHtml(active.evidence)}</strong> · ${escMd(active.answer_short)}</div>
          <blockquote class="lead-quote">
            ${renderQuotedHtml(active.primary_proofs[active.lead_source - 1].quote, active.primary_proofs[active.lead_source - 1].game)}
            <button type="button" class="entity-chip" data-evidence="${active.lead_source}">${escHtml(active.primary_proofs[active.lead_source - 1].source_name)} [${active.lead_source}]</button>
          </blockquote>
          <p><strong>Another reading</strong> · ${escMd(active.counterpoint)}</p>
          ${evidenceJump(active.primary_proofs)}
          <h3>${escMd(active.question)}</h3>
          ${renderEssay(active.synthesis, active.primary_proofs)}
          <div class="chip-list">${CHARACTERS.filter(c => XREF.char_to_mysteries?.[c.id]?.includes(active.id)).map(c =>
            `<a class="entity-chip" href="#characters?id=${encodeURIComponent(c.id)}">${escHtml(c.name)}</a>`).join("")}</div>
          ${active.primary_proofs && active.primary_proofs.length ? `
            <div style="margin-top:24px;padding-top:18px;border-top:1px solid var(--border-subtle)">
              <div class="section-kicker">Primary sources (${active.primary_proofs.length})</div>
              <div class="citations-grid" id="sources" tabindex="-1">
                ${active.primary_proofs.map(renderCitationCardHtml).join("")}
              </div>
            </div>
          ` : ""}
        </article>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // View 4: #characters — Merged ~295+ Dossiers & 5 Scholarly Sub-Tabs
  // --------------------------------------------------------------------------
  function renderCharacters(container) {
    const scopeChars = CHARACTERS.filter((c) => matchesScope(c));
    const categories = Array.from(new Set(scopeChars.map((c) => c.category))).filter(Boolean);
    if (state.charCategory !== "all" && state.charCategory !== "__multi__" && !categories.includes(state.charCategory)) {
      state.charCategory = "all";
      delete state.params.cat;
    }

    const qFold = foldKey(state.charSearch);
    const filtered = scopeChars.filter((c) => {
      if (state.charCategory === "__multi__" && !c.is_multi_game) return false;
      if (state.charCategory !== "all" && state.charCategory !== "__multi__" && c.category !== state.charCategory) return false;
      if (qFold) {
        const hay = foldKey(`${c.name} ${(c.aliases || []).join(" ")} ${c.category} ${c.summary}`);
        if (!hay.includes(qFold)) return false;
      }
      return true;
    });

    let activeChar = state.params.id ? IDX.charById.get(state.params.id) : null;
    if (activeChar && !filtered.includes(activeChar)) {
      activeChar = filtered[0] || null;
    }
    if (!activeChar && filtered.length) {
      activeChar = filtered[0];
    }
    if (activeChar) state.params.id = activeChar.id;
    else delete state.params.id;
    const activeTab = state.params.tab || "bio";

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Characters</div>
        <h1 class="section-title">People &amp; powers of the trilogy</h1>
        <p class="section-subtitle">Showing ${filtered.length} of ${scopeChars.length} dossiers in active scope.</p>
      </div>

      <div class="filter-toolbar">
        <input type="search" id="char-filter-input" class="search-input" placeholder="Filter characters by name, epithet, alias, or role…" value="${escHtml(state.charSearch)}" aria-label="Filter characters">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${state.charCategory === "all" ? "is-active" : ""}" data-char-cat="all">All (${scopeChars.length})</button>
          <button type="button" class="pill-tab ${state.charCategory === "__multi__" ? "is-active" : ""}" data-char-cat="__multi__">Cross-Trilogy (${scopeChars.filter((c) => c.is_multi_game).length})</button>
          ${categories.map((cat) => `
            <button type="button" class="pill-tab ${state.charCategory === cat ? "is-active" : ""}" data-char-cat="${escHtml(cat)}">${escHtml(cat)}</button>
          `).join("")}
        </div>
      </div>

      ${!filtered.length ? `<div class="empty-state">No character dossiers match your filter.</div>` : `
        <div class="split-layout">
          <aside class="sidebar-rail" aria-label="Character Directory">
            ${filtered.map((c) => `
              <button type="button" class="rail-item-btn ${activeChar && c.id === activeChar.id ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(c.id)}&tab=${encodeURIComponent(activeTab)}">
                <div class="badge-row">${renderGameBadges(c, false)}</div>
                <span class="rail-item-title">${escMd(c.name)}</span>
              </button>
            `).join("")}
          </aside>

          ${activeChar ? renderCharacterDossierHtml(activeChar, activeTab) : ""}
        </div>
      `}
    `;

    const inp = document.getElementById("char-filter-input");
    if (inp) {
      inp.addEventListener("input", (e) => {
        if (e.isComposing) return;
        state.params.q = state.charSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderViewInPlace();
        const nextInp = document.getElementById("char-filter-input");
        if (nextInp) {
          nextInp.focus({preventScroll:true});
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }
  }

  function renderCharacterDossierHtml(ch, activeTab) {
    const linkedItemIds = (XREF.char_to_items && XREF.char_to_items[ch.id]) || [];
    const linkedItems = linkedItemIds.map((id) => IDX.itemById.get(id)).filter((i) => i && matchesScope(i));
    const linkedSpeakerIds = (XREF.char_to_speakers && XREF.char_to_speakers[ch.id]) || [];
    const linkedSpeakers = linkedSpeakerIds.map((id) => IDX.speakerById.get(id)).filter((s) => s && matchesScope(s));
    const linkedChaps = ((XREF.char_to_chapters && XREF.char_to_chapters[ch.id]) || []).map((id) => IDX.chapterById.get(id)).filter(Boolean);
    const linkedMys = ((XREF.char_to_mysteries && XREF.char_to_mysteries[ch.id]) || []).map((id) => IDX.mysteryById.get(id)).filter(Boolean);
    const linkedEnds = ((XREF.char_to_endings && XREF.char_to_endings[ch.id]) || []).map((id) => IDX.endingById.get(id)).filter(Boolean);
    const relatedBonds = ((XREF.char_to_related_chars && XREF.char_to_related_chars[ch.id]) || [])
      .map((b) => ({ ...b, target: IDX.charById.get(b.id) }))
      .filter((b) => b.target);
    const hasLineageNode = (LINEAGE.nodes || []).some((n) => n.id === ch.id);

    const renderConnectedFiguresBlock = () => {
      if (!relatedBonds.length) return "";
      return `
        <div style="margin:14px 0 18px;padding:12px 14px;background:var(--bg-card-alt);border:1px solid var(--border-subtle);border-radius:var(--radius-sm)">
          <div class="section-kicker" style="margin-bottom:6px">Connected Figures &amp; Cross-Trilogy Lineage Bonds (${relatedBonds.length})</div>
          <div class="chip-list" style="margin-top:4px">
            ${relatedBonds.map((b) => {
              const gTag = (b.target.games || []).map((g) => GAME_SHORT[g] || g).join("·");
              const arrow = b.dir === "out" ? "→ " : (b.dir === "in" ? "← " : "");
              const relNote = b.relation ? ` · ${b.relation}` : "";
              return `<a class="entity-chip" href="#characters?id=${encodeURIComponent(b.target.id)}">${escHtml(arrow)}${escMd(b.target.name)} <small style="opacity:0.8">[${escHtml(gTag)}${escHtml(relNote)}]</small></a>`;
            }).join("")}
          </div>
        </div>
      `;
    };

    let tabBody = "";
    if (activeTab === "quest") {
      tabBody = `
        <div class="prose-block">
          <h3 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin-top:0">Questline Progression, Boss Encounter &amp; Legacy</h3>
          ${(ch.quest_or_encounter || []).map((p) => `<p>${escMd(p)}</p>`).join("")}
          ${ch.locations && ch.locations.length ? `
            <div style="margin-top:18px">
              <div class="section-kicker">Encounter Locations</div>
              ${renderLocationChips(ch.locations)}
            </div>
          ` : ""}
        </div>
      `;
    } else if (activeTab === "dialogue") {
      tabBody = linkedSpeakers.length ? linkedSpeakers.map((sp) => `
        <div style="margin-bottom:22px">
          <div class="badge-row" style="margin-bottom:6px">
            ${renderGameBadges(sp)}
            <span class="badge badge-cat">${escHtml(sp.line_count)} lines</span>
            <a class="entity-chip" href="#dialogue?speaker=${encodeURIComponent(sp.speaker_id)}">Open in Dialogue Archive →</a>
          </div>
          <h3 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin:4px 0 10px">${escMd(sp.speaker_name)}</h3>
          ${(sp.sections || []).map((sec) => `
            <div class="card" style="padding:14px;margin-bottom:10px;background:var(--bg-card-alt)">
              <div style="font-weight:700;color:var(--accent-gold);margin-bottom:4px">${escMd(sec.section_title)}</div>
              ${sec.context ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:8px">${escMd(sec.context)}</div>` : ""}
              ${(sec.lines || []).map((ln) => `
                <div class="dialogue-line-row">
                  <span class="dialogue-fmg-meta">${escHtml(ln.source_fmg || "TalkMsg")}${ln.fmg_id ? ` #${escHtml(ln.fmg_id)}` : ""}</span>
                  <div class="dialogue-line-text">${formatFmgText(ln.text, sp.game)}</div>
                </div>
              `).join("")}
            </div>
          `).join("")}
        </div>
      `).join("") : `
        <div class="empty-state">
          No direct spoken dialogue table in active scope for ${escMd(ch.name)}. See <strong>Lore Biography</strong> and <strong>Linked Items</strong> for verbatim item &amp; monument records.
        </div>
      `;
    } else if (activeTab === "items") {
      tabBody = `
        ${ch.associated_items && ch.associated_items.length ? `
          <div style="margin-bottom:18px">
            <div class="section-kicker">Signature Relics &amp; Souls</div>
            ${renderItemChips(ch.associated_items, ch.primary_game, ch)}
          </div>
        ` : ""}
        <div class="section-kicker">All Cross-Referenced Relics in Scope (${linkedItems.length})</div>
        ${linkedItems.length ? `
          <div class="cards-grid" style="margin-top:10px">
            ${linkedItems.map((it) => {
              const icon = getMedia("items", it.id)[0] || null;
              return `
                <a class="item-card" href="#items?item=${encodeURIComponent(it.id)}">
                  ${icon ? `
                    <div class="item-card-head">
                      <img class="item-card-icon" src="${escHtml(icon.file)}" alt="${escHtml(icon.alt || it.name)}" loading="lazy" decoding="async"${mediaDimsAttrs(icon)}>
                      <div class="item-card-head-text">
                        <div class="badge-row">${renderGameBadges(it)}</div>
                        <h4 class="item-card-title">${escMd(it.name)}${it.variant_label ? ` <small>(${escMd(it.variant_label)})</small>` : ""}</h4>
                      </div>
                    </div>
                  ` : `
                    <div class="badge-row">${renderGameBadges(it)}</div>
                    <h4 class="item-card-title">${escMd(it.name)}${it.variant_label ? ` <small>(${escMd(it.variant_label)})</small>` : ""}</h4>
                  `}
                  <p class="item-card-excerpt">${formatFmgText(it.caption, it.game)}</p>
                </a>
              `;
            }).join("")}
          </div>
        ` : `<div class="empty-state">No linked items in active scope.</div>`}
      `;
    } else if (activeTab === "story") {
      tabBody = `
        ${hasLineageNode ? `
          <div style="margin-bottom:18px">
            <a class="btn btn-primary" href="#lineage?focus=${encodeURIComponent(ch.id)}"><svg width="16" height="16"><use href="#icon-lineage"></use></svg>Inspect in Cross-Trilogy Lineage Graph</a>
          </div>
        ` : ""}
        ${renderConnectedFiguresBlock()}
        <div class="section-kicker">Chronicle Chapters (${linkedChaps.length})</div>
        ${linkedChaps.length ? `<div class="chip-list" style="margin-bottom:18px">${linkedChaps.map((c) => `<a class="entity-chip" href="#story?chapter=${encodeURIComponent(c.id)}">${escMd(c.title)}</a>`).join("")}</div>` : `<p class="text-muted">No direct chapter tags.</p>`}

        <div class="section-kicker">Central Mysteries (${linkedMys.length})</div>
        ${linkedMys.length ? `<div class="chip-list" style="margin-bottom:18px">${linkedMys.map((m) => `<a class="entity-chip" href="#mysteries?id=${encodeURIComponent(m.id)}">${escMd(m.title)}</a>`).join("")}</div>` : `<p class="text-muted">No direct mystery appearances.</p>`}

        <div class="section-kicker">Related Endings &amp; Epilogues (${linkedEnds.length})</div>
        ${linkedEnds.length ? `<div class="chip-list">${linkedEnds.map((e) => `<a class="entity-chip" href="#endings?id=${encodeURIComponent(e.id)}">${escMd(e.name)}</a>`).join("")}</div>` : `<p class="text-muted">No direct ending appearances.</p>`}
      `;
    } else {
      // Default: Lore Biography
      tabBody = `
        ${ch.lineage ? `<div class="reader-summary" style="margin-bottom:12px"><strong>Lineage &amp; Soul Continuity:</strong> ${escMd(ch.lineage)}</div>` : ""}
        ${renderConnectedFiguresBlock()}
        <p style="font-size:1.02rem;color:var(--text-primary);margin-bottom:18px">${escMd(ch.summary)}</p>
        <div class="prose-block">
          ${(ch.biography || []).map((sec) => `
            <h3 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin:20px 0 8px">${escMd(sec.heading)}</h3>
            ${(sec.paragraphs || []).map((p) => `<p>${escMd(p)}</p>`).join("")}
          `).join("")}
        </div>
        ${ch.iconic_quotes && ch.iconic_quotes.length ? `
          <div style="margin-top:22px;padding-top:16px;border-top:1px solid var(--border-subtle)">
            <div class="section-kicker">Verbatim Primary-Source Quotes</div>
            <div class="citations-grid">
              ${ch.iconic_quotes.map(renderCitationCardHtml).join("")}
            </div>
          </div>
        ` : ""}
      `;
    }

    const charMedia = getMedia("characters", ch.id);
    const primaryCharImg = charMedia[0] || null;
    const headerMetaHtml = `
      <div class="badge-row">
        ${renderGameBadges(ch)}
        <span class="badge badge-cat">${escHtml(ch.category)}</span>
      </div>
      <h2 class="reader-title">${escMd(ch.name)}</h2>
      ${ch.aliases && ch.aliases.length ? `<div style="font-size:0.86rem;color:var(--text-muted);margin-bottom:8px">Also known as: ${ch.aliases.map(escMd).join(" · ")}</div>` : ""}
      ${ch.affiliations && ch.affiliations.length ? `<div style="margin-bottom:6px">${renderAffiliationChips(ch.affiliations)}</div>` : ""}
    `;
    let dossierTopHtml = headerMetaHtml;
    if (primaryCharImg) {
      const { label: pLabel, cap: pCap } = getPortraitCaptionParts(primaryCharImg);
      dossierTopHtml = `
        <div class="dossier-header-grid">
          <div class="dossier-header-info">
            ${headerMetaHtml}
          </div>
          <figure class="dossier-portrait-card" data-media-switcher="characters" data-entity-id="${escHtml(ch.id)}">
            <button type="button" class="dossier-portrait-trigger${primaryCharImg.kind === "emblem" ? " is-emblem" : ""}" data-lightbox-section="characters" data-lightbox-id="${escHtml(ch.id)}" data-lightbox-index="0" aria-label="Inspect full image: ${escHtml(primaryCharImg.alt || ch.name)}">
              <img class="dossier-portrait-img" src="${escHtml(primaryCharImg.file)}" alt="${escHtml(primaryCharImg.alt || ch.name)}" loading="lazy" decoding="async" style="object-position:${safeObjectPosition(primaryCharImg.position, "50% 20%")}"${mediaDimsAttrs(primaryCharImg)}>
              <span class="media-emblem-pill"${primaryCharImg.kind === "emblem" ? "" : " hidden"}>Emblematic Relic</span>
              <span class="media-expand-hint" aria-hidden="true">&#10530;</span>
            </button>
            <figcaption class="dossier-portrait-caption">
              <span class="dossier-portrait-label"${pLabel ? "" : " hidden"}>${escHtml(pLabel)}</span>
              <span class="dossier-portrait-captext"${pCap ? "" : " hidden"}>${escHtml(pCap)}</span>
            </figcaption>
            ${charMedia.length > 1 ? `
              <div class="dossier-thumb-strip" role="group" aria-label="Switch character portrait">
                ${charMedia.map((im, idx) => `
                  <button type="button" class="dossier-thumb-btn${idx === 0 ? " is-active" : ""}" data-switch-media-index="${idx}" aria-pressed="${idx === 0 ? "true" : "false"}" title="${escHtml(im.label || im.game || `View ${idx + 1}`)}">
                    <img src="${escHtml(im.file)}" alt="${escHtml(im.label || im.alt || `View ${idx + 1}`)}" loading="lazy" decoding="async" style="object-position:${safeObjectPosition(im.position, "50% 20%")}">
                    ${im.label ? `<span class="dossier-thumb-tag">${escHtml(im.label)}</span>` : ""}
                  </button>
                `).join("")}
              </div>
            ` : ""}
          </figure>
        </div>
      `;
    }

    return `
      <article class="reader-card">
        ${dossierTopHtml}

        <div class="sub-tabs" role="tablist">
          <button type="button" class="sub-tab-btn ${activeTab === "bio" ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(ch.id)}&tab=bio">Lore Biography</button>
          <button type="button" class="sub-tab-btn ${activeTab === "quest" ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(ch.id)}&tab=quest">Questline &amp; Encounter</button>
          <button type="button" class="sub-tab-btn ${activeTab === "dialogue" ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(ch.id)}&tab=dialogue">Verbatim Dialogue (${linkedSpeakers.length})</button>
          <button type="button" class="sub-tab-btn ${activeTab === "items" ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(ch.id)}&tab=items">Linked Items (${linkedItems.length})</button>
          <button type="button" class="sub-tab-btn ${activeTab === "story" ? "is-active" : ""}" data-nav-hash="#characters?id=${encodeURIComponent(ch.id)}&tab=story">Story &amp; Endings</button>
        </div>

        ${tabBody}
      </article>
    `;
  }

  // --------------------------------------------------------------------------
  // View 5: #lineage — Interactive Pan/Zoom 56-Node Cross-Trilogy SVG Graph
  //   - gapY = 140 (>= 128)
  //   - Idle edge labels opacity="0" (0 visible idle edge labels), revealed on hover
  //   - Fixed 42px zero-CLS #lineage-inspector bar
  //   - 100% SVG node click-through to character dossiers
  // --------------------------------------------------------------------------
  const GROUP_COLORS = {
    "gods_anor_londo": { fill: "#211c12", stroke: "#d8a657", label: "Anor Londo & Gods of Sunlight" },
    "chaos_izalith": { fill: "#241512", stroke: "#e06b2d", label: "Izalith, Chaos & Pyromancy" },
    "abyss_pygmy_shards": { fill: "#181423", stroke: "#a47ae8", label: "Furtive Pygmy, Abyss & Shards of Manus" },
    "drangleic_crowns": { fill: "#12211e", stroke: "#64b89c", label: "Drangleic, Aldia & The Lost Crowns" },
    "lothric_irithyll": { fill: "#161b26", stroke: "#6da4e0", label: "Lothric, Irithyll & Lords of Cinder" },
    "painted_world_end": { fill: "#23141a", stroke: "#e06b8b", label: "Painted Worlds & World's End" }
  };

  function renderLineage(container) {
    const nodes = LINEAGE.nodes || [];
    const edges = LINEAGE.edges || [];
    if (!nodes.length) {
      container.innerHTML = `<div class="empty-state">Lineage graph contains no nodes.</div>`;
      return;
    }

    const activeGroup = state.params.group || "all";
    const focusNodeId = state.params.focus || "";

    // Group nodes by tier with gapY = 140 (>= 128 requirement!)
    const tierMap = new Map();
    for (const n of nodes) {
      const t = Number.isFinite(Number(n.tier)) ? Number(n.tier) : 0;
      if (!tierMap.has(t)) tierMap.set(t, []);
      tierMap.get(t).push(n);
    }
    const sortedTiers = Array.from(tierMap.keys()).sort((a, b) => a - b);
    const groupOrder = Object.keys(GROUP_COLORS);

    const gapY = 140;
    const gapX = 238;
    const nodeW = 210;
    const nodeH = 52;
    const padX = 140;
    const padY = 90;

    let maxInTier = 1;
    for (const t of sortedTiers) {
      const arr = tierMap.get(t);
      arr.sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group) || a.label.localeCompare(b.label));
      if (arr.length > maxInTier) maxInTier = arr.length;
    }

    const totalWidth = Math.max(1500, maxInTier * gapX + padX * 2);
    const totalHeight = Math.max(720, (sortedTiers.length - 1) * gapY + padY * 2 + nodeH);

    const posById = new Map();
    sortedTiers.forEach((tierVal, tierIdx) => {
      const arr = tierMap.get(tierVal);
      const rowWidth = (arr.length - 1) * gapX;
      const startX = totalWidth / 2 - rowWidth / 2;
      const cy = padY + tierIdx * gapY;
      arr.forEach((nd, idx) => {
        posById.set(nd.id, { cx: startX + idx * gapX, cy, node: nd });
      });
    });

    const groupsPresent = Array.from(new Set(nodes.map((n) => n.group)));

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Genealogy, Soul Reincarnation &amp; Covenants</div>
        <h1 class="section-title">Unified Cross-Trilogy Lineage &amp; Continuity Graph</h1>
        <p class="section-subtitle">${nodes.length} interconnected figures &amp; ${edges.length} primary-source bonds across Lordran, Drangleic, and Lothric. Click any node to open its full dossier.</p>
      </div>

      <div class="lineage-shell">
        <div class="lineage-toolbar">
          <div class="pill-tabs">
            <button type="button" class="pill-tab ${activeGroup === "all" ? "is-active" : ""}" data-nav-hash="#lineage?group=all">All Houses (${nodes.length})</button>
            ${groupsPresent.map((g) => {
              const meta = GROUP_COLORS[g] || { stroke: "#d8a657", label: g };
              return `<button type="button" class="pill-tab ${activeGroup === g ? "is-active" : ""}" data-nav-hash="#lineage?group=${encodeURIComponent(g)}"><span class="pill-dot" style="background:${meta.stroke};margin-right:5px"></span>${escHtml(meta.label)}</button>`;
            }).join("")}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="pill-tab" id="lineage-zoom-in" title="Zoom In">+</button>
            <button type="button" class="pill-tab" id="lineage-zoom-out" title="Zoom Out">−</button>
            <button type="button" class="pill-tab" id="lineage-zoom-reset">Fit Graph</button>
          </div>
        </div>

        <div id="lineage-inspector" aria-live="polite">
          <span>Focus a name to see connections. Dashed lines mark interpretations.</span>
        </div>

        <div class="lineage-viewport" id="lineage-viewport">
          <svg id="lineage-svg" class="lineage-svg" viewBox="0 0 ${totalWidth} ${totalHeight}" role="group" aria-label="Dark Souls Trilogy Interactive Lineage Graph">
            <g id="lineage-edges-layer">
              ${edges.map((ed, idx) => {
                const p1 = posById.get(ed.source);
                const p2 = posById.get(ed.target);
                if (!p1 || !p2) return "";
                const y1 = p1.cy + (p2.cy >= p1.cy ? nodeH / 2 : -nodeH / 2);
                const y2 = p2.cy + (p2.cy >= p1.cy ? -nodeH / 2 : nodeH / 2);
                const midY = (y1 + y2) / 2;
                const d = `M ${p1.cx} ${y1} C ${p1.cx} ${midY}, ${p2.cx} ${midY}, ${p2.cx} ${y2}`;
                return `<path class="lineage-edge" ${ed.disputed ? 'stroke-dasharray="7 5" data-disputed="true"' : ""} data-edge-idx="${idx}" data-source="${escHtml(ed.source)}" data-target="${escHtml(ed.target)}" d="${d}"></path>`;
              }).join("")}
            </g>

            <g id="lineage-nodes-layer">
              ${nodes.map((nd) => {
                const p = posById.get(nd.id);
                if (!p) return "";
                const colors = GROUP_COLORS[nd.group] || GROUP_COLORS.gods_anor_londo;
                const inScope = matchesScope(nd) && (activeGroup === "all" || nd.group === activeGroup);
                const dimCls = !inScope ? "is-dimmed" : (focusNodeId && focusNodeId === nd.id ? "is-highlighted" : "");
                const gBadges = (nd.games || []).map((g) => GAME_SHORT[g] || g).join("·");
                const lblShort = nd.label.length > 25 ? nd.label.slice(0, 24) + "…" : nd.label;
                const maxTitleLen = gBadges.length >= 11 ? 15 : (gBadges.length >= 7 ? 19 : 24);
                const rawTitle = nd.title || "";
                const titleShort = rawTitle.length > maxTitleLen ? rawTitle.slice(0, maxTitleLen - 1) + "…" : rawTitle;
                return `
                  <g class="lineage-node ${dimCls}" data-node-id="${escHtml(nd.id)}" transform="translate(${p.cx - nodeW / 2}, ${p.cy - nodeH / 2})" tabindex="0" role="link" aria-label="${escHtml(nd.label)}">
                    <rect width="${nodeW}" height="${nodeH}" rx="7" fill="${colors.fill}" stroke="${colors.stroke}" stroke-width="1.7"></rect>
                    <text x="10" y="21" fill="#f5efe6" font-size="12.2" font-weight="700">${escHtml(lblShort)}</text>
                    <text x="10" y="38" fill="#b7aea2" font-size="10.0">${escHtml(titleShort)}</text>
                    <text x="${nodeW - 8}" y="38" text-anchor="end" fill="${colors.stroke}" font-size="9.5" font-weight="700">${escHtml(gBadges)}</text>
                  </g>
                `;
              }).join("")}
            </g>

            <g id="lineage-labels-layer">
              ${edges.map((ed, idx) => {
                const p1 = posById.get(ed.source);
                const p2 = posById.get(ed.target);
                if (!p1 || !p2) return "";
                const lx = (p1.cx + p2.cx) / 2;
                const ly = (p1.cy + p2.cy) / 2;
                return `<text class="lineage-edge-label" opacity="0" paint-order="stroke" stroke="#0a0a0d" stroke-width="4" stroke-linejoin="round" data-label-edge="${idx}" data-source="${escHtml(ed.source)}" data-target="${escHtml(ed.target)}" x="${lx}" y="${ly}" text-anchor="middle">${ed.disputed ? "Interpretation · " : ""}${escHtml(ed.relation)}</text>`;
              }).join("")}
            </g>
          </svg>
        </div>
      </div>
    `;

    setupLineageInteractions(totalWidth, totalHeight, nodes, edges);
  }

  function setupLineageInteractions(fullW, fullH, nodes, edges) {
    const svg = document.getElementById("lineage-svg");
    const viewport = document.getElementById("lineage-viewport");
    const inspector = document.getElementById("lineage-inspector");
    if (!svg || !viewport) return;

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    let vb = { x: 0, y: 0, w: fullW, h: fullH };
    const applyVb = () => svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);

    const focus = Array.from(svg.querySelectorAll(".lineage-node")).find(el => el.dataset.nodeId === state.params.focus);
    if (focus) {
      const box = focus.getBBox();
      const transform = focus.transform.baseVal.consolidate().matrix;
      vb = { x:transform.e + box.width / 2 - 370, y:transform.f + box.height / 2 - 225, w:740, h:450 };
      applyVb();
    }
    const zoomBy = (factor) => {
      const nw = Math.min(fullW * 1.35, Math.max(480, vb.w * factor));
      const nh = Math.min(fullH * 1.35, Math.max(260, vb.h * factor));
      vb.x += (vb.w - nw) / 2;
      vb.y += (vb.h - nh) / 2;
      vb.w = nw;
      vb.h = nh;
      applyVb();
    };

    document.getElementById("lineage-zoom-in")?.addEventListener("click", () => zoomBy(0.8));
    document.getElementById("lineage-zoom-out")?.addEventListener("click", () => zoomBy(1.25));
    document.getElementById("lineage-zoom-reset")?.addEventListener("click", () => {
      vb = { x: 0, y: 0, w: fullW, h: fullH };
      applyVb();
    });

    viewport.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoomBy(e.deltaY > 0 ? 1.12 : 0.89);
    }, { passive: false });

    let isDown = false;
    let dragDist = 0;
    let startClientX = 0;
    let startClientY = 0;
    let startVbX = 0;
    let startVbY = 0;

    viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      isDown = true;
      dragDist = 0;
      startClientX = e.clientX;
      startClientY = e.clientY;
      startVbX = vb.x;
      startVbY = vb.y;
    });

    viewport.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startClientX;
      const dy = e.clientY - startClientY;
      dragDist = Math.hypot(dx, dy);
      if (dragDist > 6) {
        viewport.setPointerCapture(e.pointerId);
        viewport.classList.add("is-panning");
        const rect = viewport.getBoundingClientRect();
        vb.x = startVbX - (dx / Math.max(1, rect.width)) * vb.w;
        vb.y = startVbY - (dy / Math.max(1, rect.height)) * vb.h;
        applyVb();
      }
    });

    const finishPan = () => {
      isDown = false;
      viewport.classList.remove("is-panning");
    };
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      viewport.addEventListener(type, finishPan);
    }

    // Hover highlight & fixed-height 42px zero-CLS inspector update
    const allEdges = Array.from(svg.querySelectorAll(".lineage-edge"));
    const allLabels = Array.from(svg.querySelectorAll(".lineage-edge-label"));
    const allNodes = Array.from(svg.querySelectorAll(".lineage-node"));

    const clearHover = () => {
      allEdges.forEach((el) => el.classList.remove("is-highlighted", "is-dimmed"));
      allLabels.forEach((el) => {
        el.classList.remove("is-visible");
        el.setAttribute("opacity", "0");
      });
      if (inspector) {
        inspector.innerHTML = `<span>Focus a name to see connections. Dashed lines mark interpretations.</span>`;
      }
    };

    allNodes.forEach((nodeEl) => {
      const nid = nodeEl.dataset.nodeId;
      nodeEl.addEventListener("mouseenter", () => {
        const nd = nodeMap.get(nid);
        const relDescriptions = [];
        allEdges.forEach((edEl) => {
          const hit = edEl.dataset.source === nid || edEl.dataset.target === nid;
          edEl.classList.toggle("is-highlighted", hit);
          edEl.classList.toggle("is-dimmed", !hit);
        });
        allLabels.forEach((lblEl) => {
          const hit = lblEl.dataset.source === nid || lblEl.dataset.target === nid;
          lblEl.classList.toggle("is-visible", hit);
          lblEl.setAttribute("opacity", hit ? "1" : "0");
        });
        edges.forEach((ed) => {
          if (ed.source === nid) {
            const tgt = nodeMap.get(ed.target);
            if (tgt) relDescriptions.push(`→ ${tgt.label} (${ed.disputed ? "Interpretation · " : ""}${ed.relation})`);
          } else if (ed.target === nid) {
            const src = nodeMap.get(ed.source);
            if (src) relDescriptions.push(`← ${src.label} (${ed.disputed ? "Interpretation · " : ""}${ed.relation})`);
          }
        });
        if (inspector && nd) {
          inspector.innerHTML = `<strong style="color:var(--accent-gold-bright)">${escHtml(nd.label)}</strong> <span>· ${escHtml(relDescriptions.slice(0, 4).join("  |  ") || nd.title || "Click to inspect dossier")}</span>`;
        }
      });

      nodeEl.addEventListener("focus", () => nodeEl.dispatchEvent(new MouseEvent("mouseenter")));
      nodeEl.addEventListener("blur", clearHover);
      nodeEl.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigate(`#characters?id=${encodeURIComponent(nid)}`,nodeEl);
        }
      });
      nodeEl.addEventListener("mouseleave", clearHover);
    });

    // Distinguish taps from drags.
    svg.addEventListener("click", (e) => {
      if (dragDist > 8) return;
      const nodeEl = e.target.closest(".lineage-node");
      if (!nodeEl) return;
      const nid = nodeEl.dataset.nodeId;
      if (nid && IDX.charById.has(nid)) {
        navigate(`#characters?id=${encodeURIComponent(nid)}`,nodeEl);
      }
    });
  }

  // --------------------------------------------------------------------------
  // View 6: #endings — All 11 Endings Matrix, Checklists, Transcripts & EN/JP
  // --------------------------------------------------------------------------
  function getChecklistState(key) {
    try {
      return localStorage.getItem("ds_codex_chk_" + key) === "1";
    } catch (_) {
      return false;
    }
  }

  function setChecklistState(key, val) {
    try {
      if (val) localStorage.setItem("ds_codex_chk_" + key, "1");
      else localStorage.removeItem("ds_codex_chk_" + key);
    } catch (_) {}
  }

  function renderEndings(container) {
    const visible = ENDINGS.filter((e) => matchesScope(e));
    if (!visible.length) {
      delete state.params.id;
      container.innerHTML = `<div class="empty-state">No Endings &amp; Epilogues match the active Game / Release filter.</div>`;
      return;
    }

    let active = state.params.id ? IDX.endingById.get(state.params.id) : null;
    if (!active || !visible.some((e) => e.id === active.id)) {
      active = visible[0];
    }
    state.params.id = active.id;
    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Outcomes of the Cycle</div>
        <h1 class="section-title">Endings &amp; epilogues (${visible.length})</h1>
        <p class="section-subtitle">Comparative matrix, unlock checklists, verbatim cutscene transcripts, and English vs. Japanese localization philology.</p>
      </div>

      <div class="matrix-table-wrap">
        <table class="matrix-table">
          <thead>
            <tr>
              <th>Game</th>
              <th>Ending / Conclusion</th>
              <th>Age Ushered</th>
              <th>Patron / Architect</th>
              <th>Key Catalyst</th>
              <th>Classification</th>
            </tr>
          </thead>
          <tbody>
            ${visible.map((e) => `
              <tr class="is-clickable" style="${e.id === active.id ? "background:rgba(224,107,45,0.15)" : ""}" data-nav-hash="#endings?id=${encodeURIComponent(e.id)}">
                <td>${renderGameBadges(e, false)}</td>
                <td><a href="#endings?id=${encodeURIComponent(e.id)}" style="color:var(--accent-gold-bright)">${escMd(e.name)}</a></td>
                <td>${escMd(e.age_ushered)}</td>
                <td>${escMd(e.patron_or_architect)}</td>
                <td>${escMd(e.key_catalyst)}</td>
                <td><span class="badge badge-cat">${escHtml(e.classification)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <article class="reader-card" data-archive-ending="${escHtml(active.id)}">
        <div class="badge-row">
          ${renderGameBadges(active)}
          <span class="badge badge-cat">${escHtml(active.classification)}</span>
        </div>
        <h2 class="reader-title">${escMd(active.name)}</h2>
        <div class="reader-summary">${escMd(active.summary)}</div>

        <div class="overview-two-col">
          <div>
            <div class="section-kicker">Interactive Unlock Checklist</div>
            <div class="card" style="background:var(--bg-card-alt);padding:14px 16px;margin-bottom:16px">
              ${(active.unlock_steps || []).map((step, idx) => {
                const chkKey = `${active.id}_${idx}`;
                const checked = getChecklistState(chkKey) ? "checked" : "";
                return `
                  <label class="checklist-item">
                    <input type="checkbox" data-end-check="${escHtml(chkKey)}" ${checked}>
                    <span>${escMd(step)}</span>
                  </label>
                `;
              }).join("")}
            </div>

            ${active.points_of_no_return && active.points_of_no_return.length ? `
              <div class="section-kicker" style="color:#ff9b82">Points of No Return &amp; Fail Conditions</div>
              <div class="card" style="background:rgba(200,75,49,0.09);border-color:rgba(200,75,49,0.38);padding:13px 16px">
                <ul style="margin:0;padding-left:18px;color:var(--text-primary);font-size:0.88rem">
                  ${active.points_of_no_return.map((pt) => `<li style="margin-bottom:6px">${escMd(pt)}</li>`).join("")}
                </ul>
              </div>
            ` : ""}
          </div>

          <div>
            <div class="section-kicker">Verbatim Cutscene &amp; Ending Transcript</div>
            <div class="card" style="background:var(--bg-card-alt);padding:14px 16px">
              ${(active.verbatim_transcript || []).map((tr) => `
                <div class="dialogue-line-row">
                  <span class="dialogue-fmg-meta"><strong>${escMd(tr.speaker)}</strong>${tr.fmg_id ? `<br>#${escHtml(tr.fmg_id)}` : ""}</span>
                  <div class="dialogue-line-text">${renderQuotedHtml(tr.line, active.game)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="prose-block" style="margin-top:20px">
          <div class="section-kicker">Cross-Trilogy Lore Analysis</div>
          ${(active.lore_analysis || []).map((p) => `<p>${escMd(p)}</p>`).join("")}
        </div>

        ${active.localization_notes && active.localization_notes.length ? `
          <div class="prose-block" style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle)">
            <div class="section-kicker">English vs. Japanese (TalkMsg) Localization Analysis</div>
            ${active.localization_notes.map((p) => `<p style="color:var(--text-secondary)">${escMd(p)}</p>`).join("")}
          </div>
        ` : ""}
      </article>
    `;

    container.querySelectorAll("[data-end-check]").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        setChecklistState(cb.dataset.endCheck, e.target.checked);
      });
    });
  }

  // --------------------------------------------------------------------------
  // View 7: #dialogue — Full 3-Game Verbatim Dialogue & Quote Search Archive
  // --------------------------------------------------------------------------
  function inEdition(record) {
    const cut = !!record.is_cut || /cut|unused|alpha|network test/i.test(record.variant_label || "");
    return state.params.edition === "cut" ? cut : state.params.edition === "ordinary" ? !cut : true;
  }

  function editionPicker() {
    return `<label class="edition-label">Text source
      <select class="dlc-select" id="edition">
        ${[["all","All records"],["ordinary","Exclude marked cut text"],["cut","Cut, unused and test text only"]].map(([value, title]) =>
          `<option value="${value}" ${state.params.edition === value ? "selected" : ""}>${title}</option>`).join("")}
      </select></label>`;
  }

  function renderDialogue(container) {
    const scopeSpeakers = SPEAKERS.filter(s => matchesScope(s) && inEdition(s));
    const qRaw = state.params.q !== undefined ? state.params.q : state.dialogueSearch;
    const qFold = foldText(qRaw);

    const quoteHits = [];
    if (qFold) {
      for (const sp of scopeSpeakers) {
        for (const sec of sp.sections || []) {
          for (const ln of sec.lines || []) {
            if (foldText(ln.text).includes(qFold) || foldText(sp.speaker_name).includes(qFold)) {
              quoteHits.push({ sp, sec, ln });

            }
          }

        }

      }
    }

    let activeSp = state.params.speaker ? IDX.speakerById.get(state.params.speaker) : null;
    if (!activeSp || !scopeSpeakers.includes(activeSp)) {
      for (const key of ["line", "end", "at", "speaker"]) delete state.params[key];
      activeSp = scopeSpeakers[0] || null;
    }
    if (!qFold && activeSp) state.params.speaker = activeSp.speaker_id;
    const flat = activeSp?.sections.flatMap(sec => sec.lines) || [];
    let first = flat.findIndex(line => String(line.fmg_id) === state.params.line);
    const offset = Number(state.params.at);
    if (Number.isInteger(offset) && flat[offset] && String(flat[offset].fmg_id) === state.params.line) first = offset;
    const last = flat.findIndex((line, i) => i >= first && String(line.fmg_id) === state.params.end);
    const selection = new Set(first >= 0 ? flat.slice(first, Math.max(first, last) + 1) : []);
    const limit = resultLimit(120);
    const spMedia = activeSp && activeSp.character_id ? getMedia("characters", activeSp.character_id) : [];
    let spMediaIdx = 0;
    if (spMedia.length > 1 && activeSp && activeSp.game) {
      const matchIdx = spMedia.findIndex((im) => im.game === activeSp.game);
      if (matchIdx >= 0) spMediaIdx = matchIdx;
    }
    const spAvatar = spMedia[spMediaIdx] || null;
    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Source archive</div>
        <h1 class="section-title">Dialogue, cutscenes &amp; inscriptions</h1>
        <p class="section-subtitle">${scopeSpeakers.length} speakers and ${scopeSpeakers.reduce((a, s) => a + (s.line_count || 0), 0).toLocaleString()} lines. Totals include notes and any selected unused material.</p>
      </div>

      <div class="filter-toolbar">
        ${editionPicker()}
        <input type="search" id="dialogue-search-input" class="search-input" placeholder="Search verbatim dialogue quotes across active game scope (e.g., 'Praise the Sun', 'First Sin', 'Fear not, the dark')…" value="${escHtml(qRaw)}" aria-label="Search verbatim dialogue quotes">
        ${qRaw ? `<button type="button" class="pill-tab" id="dialogue-clear-q">Clear Quote Search</button>` : ""}
      </div>

      ${!scopeSpeakers.length ? `<div class="empty-state">No dialogue speakers match the active Game / Release filter.</div>` : `
        <div class="split-layout">
          <aside class="sidebar-rail" aria-label="Speakers Directory">
            ${scopeSpeakers.map((sp) => `
              <button type="button" class="rail-item-btn ${activeSp && sp.speaker_id === activeSp.speaker_id && !qFold ? "is-active" : ""}" data-select-speaker="${escHtml(sp.speaker_id)}">
                <div class="badge-row">
                  ${renderGameBadges(sp, false)}
                  <span class="badge badge-fmg">${escHtml(sp.line_count)} lines</span>
                </div>
                <span class="rail-item-title">${escMd(sp.speaker_name)}</span>
              </button>
            `).join("")}
          </aside>

          <article class="reader-card">
            ${qFold ? `
              <div class="section-kicker">Matches (${quoteHits.length})</div>
              <h2 class="reader-title" style="font-size:1.45rem">Matching lines for “${escHtml(qRaw)}”</h2>
              ${quoteHits.length ? quoteHits.slice(0, limit).map(({ sp, sec, ln }) => `
                <div class="card" style="background:var(--bg-card-alt);padding:13px 15px;margin-bottom:10px">
                  <div class="badge-row" style="margin-bottom:6px">
                    ${renderGameBadges(sp)}
                    <a class="entity-chip" href="#dialogue?speaker=${encodeURIComponent(sp.speaker_id)}&line=${ln.fmg_id}">${escMd(sp.speaker_name)} →</a>
                    <span class="badge badge-fmg">${escHtml(ln.source_fmg || "TalkMsg")}${ln.fmg_id ? ` #${escHtml(ln.fmg_id)}` : ""}</span>
                  </div>
                  <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:5px">${escMd(sec.section_title)}</div>
                  <div class="dialogue-line-text">${formatFmgText(ln.text, sp.game)}</div>
                </div>
              `).join("") + moreResults(quoteHits.length, 120) : `<div class="empty-state">No dialogue lines contain \u201c${escHtml(qRaw)}\u201d in the active scope.</div>`}
            ` : activeSp ? `
              <div class="badge-row">
                ${renderGameBadges(activeSp)}
                <span class="badge badge-cat">${escHtml(activeSp.line_count)} verbatim lines</span>
              </div>
              ${spAvatar ? `
                <div class="dialogue-speaker-head">
                  <button type="button" class="dialogue-speaker-avatar" data-lightbox-section="characters" data-lightbox-id="${escHtml(activeSp.character_id)}" data-lightbox-index="${spMediaIdx}" aria-label="Inspect portrait of ${escHtml(activeSp.speaker_name)}">
                    <img src="${escHtml(spAvatar.file)}" alt="${escHtml(spAvatar.alt || activeSp.speaker_name)}" loading="lazy" decoding="async" style="object-position:${safeObjectPosition(spAvatar.position, "50% 20%")}"${mediaDimsAttrs(spAvatar)}>
                  </button>
                  <div class="dialogue-speaker-meta">
                    <h2 class="reader-title">${escMd(activeSp.speaker_name)}</h2>
                    ${activeSp.role ? `<p class="dialogue-speaker-role">${escMd(activeSp.role)}</p>` : ""}
                  </div>
                </div>
              ` : `
                <h2 class="reader-title">${escMd(activeSp.speaker_name)}</h2>
                ${activeSp.role ? `<p style="color:var(--text-secondary);margin:0 0 12px">${escMd(activeSp.role)}</p>` : ""}
              `}
              <div class="chip-list" style="margin-bottom:18px">
                ${activeSp.character_id && IDX.charById.has(activeSp.character_id) ? `<a class="entity-chip" href="#characters?id=${encodeURIComponent(activeSp.character_id)}">Open Character Dossier →</a>` : ""}
                ${(activeSp.regions || []).map((r) => `<span class="badge badge-dlc">${escHtml(r)}</span>`).join("")}
              </div>

              ${(activeSp.sections || []).map((sec) => `
                <section class="card" style="background:var(--bg-card-alt);padding:15px 18px;margin-bottom:14px">
                  <h3 style="margin:0 0 4px;font-family:var(--font-display);font-size:1.1rem;color:var(--accent-gold-bright)">${escMd(sec.section_title)}</h3>
                  ${sec.context ? `<div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:10px">${escMd(sec.context)}</div>` : ""}
                  ${(sec.lines || []).map((ln) => `
                    <div class="dialogue-line-row ${selection.has(ln) ? "cited-line" : ""}" data-archive-line="${ln.fmg_id}" data-archive-speaker="${escHtml(activeSp.speaker_id)}">
                      <a class="dialogue-fmg-meta" href="#dialogue?speaker=${encodeURIComponent(activeSp.speaker_id)}&line=${ln.fmg_id}">${escHtml(ln.source_fmg || "TalkMsg")} #${ln.fmg_id}</a>
                      <div class="dialogue-line-text">${formatFmgText(ln.text, activeSp.game)}</div>
                    </div>
                  `).join("")}
                </section>
              `).join("")}
            ` : ""}
          </article>
        </div>
      `}
    `;

    const dInp = document.getElementById("dialogue-search-input");
    if (dInp) {
      dInp.addEventListener("input", (e) => {
        if (e.isComposing) return;
        state.params.q = state.dialogueSearch = e.target.value;
        delete state.params.limit;
        const pos = e.target.selectionStart;
        renderViewInPlace();
        const nextInp = document.getElementById("dialogue-search-input");
        if (nextInp) {
          nextInp.focus({preventScroll:true});
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }
    document.getElementById("dialogue-clear-q")?.addEventListener("click", () => {
      state.dialogueSearch = "";
      delete state.params.q;
      renderViewInPlace();
    });
    container.querySelectorAll("[data-select-speaker]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigate(`#dialogue?speaker=${encodeURIComponent(btn.dataset.selectSpeaker)}`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // View 8: #items — 3-Game Item Compendium + Classes, Gifts & Loading Lore
  // --------------------------------------------------------------------------
  function getContinuityEvoLabel(it) {
    if (!it || !it.is_cross_trilogy) return "";
    const cg = it.continuity_group;
    const ids = (cg && CONTINUITY_GROUPS[cg]) || [];
    const seen = new Set();
    for (const id of ids) {
      const sib = IDX.itemById.get(id);
      if (sib && sib.game) seen.add(sib.game);
    }
    const ordered = ["Dark Souls", "Dark Souls II", "Dark Souls III"]
      .filter((g) => seen.has(g))
      .map((g) => GAME_SHORT[g]);
    return ordered.length >= 2 ? `${ordered.join("↔")} EVO` : "";
  }

  function renderItems(container) {
    const scopeItems = ITEMS.filter(i => matchesScope(i) && inEdition(i));
    const scopeLoading = LOADING_SCREENS.filter(l => matchesScope(l) && inEdition(l));
    const activeCat = state.params.cat || state.itemCategory || "all";
    state.itemCategory = activeCat;

    const categories = Array.from(new Set(scopeItems.map((i) => i.category))).filter(Boolean);
    const continuityItems = scopeItems.filter((i) => i.has_continuity);
    const qFold = foldText(state.itemSearch);

    const isLoadingMode = activeCat === "__loading__";
    let filteredList = [];
    if (isLoadingMode) {
      filteredList = scopeLoading.filter((ld) => !qFold || foldText(`${ld.title} ${ld.text}`).includes(qFold));
    } else {
      filteredList = scopeItems.filter((it) => {
        if (activeCat === "__continuity__" && !it.has_continuity) return false;
        if (activeCat !== "all" && activeCat !== "__continuity__" && it.category !== activeCat) return false;
        if (qFold && !foldText(`${it.name} ${it.variant_label || ""} ${it.subcategory || ""} ${it.caption}`).includes(qFold)) {
          return false;
        }
        return true;
      });
    }

    const visibleSlice = filteredList.slice(0, state.itemRenderLimit);

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Source archive</div>
        <h1 class="section-title">Items, spells &amp; related texts</h1>
        <p class="section-subtitle">${scopeItems.length.toLocaleString()} items &amp; spells + ${scopeLoading.length} Character Creation Classes, Burial Gifts &amp; Loading Screen records in active scope.</p>
      </div>

      <div class="filter-toolbar">
        ${editionPicker()}
        <input type="search" id="items-filter-input" class="search-input" placeholder="Search items, weapons, rings, spells, souls, or verbatim descriptions…" value="${escHtml(state.itemSearch)}" aria-label="Filter items">
        <div class="pill-tabs">
          <button type="button" class="pill-tab ${activeCat === "all" ? "is-active" : ""}" data-item-cat="all">All Items (${scopeItems.length.toLocaleString()})</button>
          <button type="button" class="pill-tab ${activeCat === "__continuity__" ? "is-active" : ""}" data-item-cat="__continuity__">Cross-Trilogy &amp; Variants (${continuityItems.length.toLocaleString()})</button>
          <button type="button" class="pill-tab ${activeCat === "__loading__" ? "is-active" : ""}" data-item-cat="__loading__">Classes, Gifts &amp; Loading Lore (${scopeLoading.length})</button>
          ${categories.map((cat) => `
            <button type="button" class="pill-tab ${activeCat === cat ? "is-active" : ""}" data-item-cat="${escHtml(cat)}">${escHtml(cat)}</button>
          `).join("")}
        </div>
      </div>

      ${!visibleSlice.length ? `<div class="empty-state">No records match the current filter in active game scope.</div>` : `
        <div class="cards-grid">
          ${isLoadingMode ? visibleSlice.map((ld) => {
            const icon = getMedia("items", ld.id)[0] || null;
            return `
              <a class="item-card" href="#items?loading=${encodeURIComponent(ld.id)}">
                ${icon ? `
                  <div class="item-card-head">
                    <img class="item-card-icon" src="${escHtml(icon.file)}" alt="${escHtml(icon.alt || ld.title)}" loading="lazy" decoding="async"${mediaDimsAttrs(icon)}>
                    <div class="item-card-head-text">
                      <div class="badge-row">
                        ${renderGameBadges(ld)}
                        <span class="badge badge-cat">Loading / Origin Lore</span>
                      </div>
                      <h3 class="item-card-title">${escMd(ld.title)}</h3>
                    </div>
                  </div>
                ` : `
                  <div class="badge-row">
                    ${renderGameBadges(ld)}
                    <span class="badge badge-cat">Loading / Origin Lore</span>
                  </div>
                  <h3 class="item-card-title">${escMd(ld.title)}</h3>
                `}
                <p class="item-card-excerpt">${formatFmgText(ld.text, ld.game)}</p>
              </a>
            `;
          }).join("") : visibleSlice.map((it) => {
            const icon = getMedia("items", it.id)[0] || null;
            return `
              <a class="item-card" href="#items?item=${encodeURIComponent(it.id)}">
                ${icon ? `
                  <div class="item-card-head">
                    <img class="item-card-icon" src="${escHtml(icon.file)}" alt="${escHtml(icon.alt || it.name)}" loading="lazy" decoding="async"${mediaDimsAttrs(icon)}>
                    <div class="item-card-head-text">
                      <div class="badge-row">
                        ${renderGameBadges(it)}
                        ${it.is_cross_trilogy ? `<span class="badge badge-trilogy">${escHtml(getContinuityEvoLabel(it))}</span>` : ""}
                      </div>
                      <h3 class="item-card-title">${escMd(it.name)}${it.variant_label ? ` <small style="color:var(--text-secondary)">(${escMd(it.variant_label)})</small>` : ""}</h3>
                      <div style="font-size:0.76rem;color:var(--text-muted)">${escHtml(it.category)}${it.subcategory ? ` · ${escHtml(it.subcategory)}` : ""}</div>
                    </div>
                  </div>
                ` : `
                  <div class="badge-row">
                    ${renderGameBadges(it)}
                    ${it.is_cross_trilogy ? `<span class="badge badge-trilogy">${escHtml(getContinuityEvoLabel(it))}</span>` : ""}
                  </div>
                  <h3 class="item-card-title">${escMd(it.name)}${it.variant_label ? ` <small style="color:var(--text-secondary)">(${escMd(it.variant_label)})</small>` : ""}</h3>
                  <div style="font-size:0.76rem;color:var(--text-muted)">${escHtml(it.category)}${it.subcategory ? ` · ${escHtml(it.subcategory)}` : ""}</div>
                `}
                <p class="item-card-excerpt">${formatFmgText(it.caption, it.game)}</p>
              </a>
            `;
          }).join("")}
        </div>

        ${filteredList.length > state.itemRenderLimit ? `
          <div style="text-align:center;margin-top:22px">
            <button type="button" class="btn btn-primary" id="items-load-more">Show More (${visibleSlice.length} of ${filteredList.length.toLocaleString()})</button>
          </div>
        ` : ""}
      `}
    `;

    if (state.params.item && IDX.loadingById.has(state.params.item)) {
      state.params.loading = state.params.item;
      delete state.params.item;
    }
    if (state.params.item) openItemDrawer(state.params.item, state.params.compare === "1");
    else if (state.params.loading) openLoadingDrawer(state.params.loading);

    const inp = document.getElementById("items-filter-input");
    if (inp) {
      inp.addEventListener("input", (e) => {
        if (e.isComposing) return;
        state.params.q = state.itemSearch = e.target.value;
        delete state.params.limit;
        state.itemRenderLimit = 120;
        const pos = e.target.selectionStart;
        renderViewInPlace();
        const nextInp = document.getElementById("items-filter-input");
        if (nextInp) {
          nextInp.focus({preventScroll:true});
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }
    document.getElementById("items-load-more")?.addEventListener("click", () => {
      state.itemRenderLimit += 180;
      state.params.limit = state.itemRenderLimit;
      renderViewInPlace();
    });
  }

  // --------------------------------------------------------------------------
  // View 9: #world — Cosmic Forces, Covenants & Kingdoms, Regions & Gazetteer
  // --------------------------------------------------------------------------
  function renderWorld(container) {
    const activeTab = state.params.tab || "forces";
    const targetId = state.params.id || "";

    const visForces = FORCES.filter((f) => matchesScope(f));
    const visFactions = FACTIONS.filter((f) => matchesScope(f));
    const visRegions = REGIONS.filter((r) => matchesScope(r));
    const visBonfires = (GAZETTEER.bonfires || []).filter((b) => matchesScope(b));
    const visPlaces = (GAZETTEER.places || []).filter((p) => matchesScope(p));
    const visNpcs = (GAZETTEER.npcs || []).filter((n) => matchesScope(n));

    let bodyHtml = "";
    if (activeTab === "factions") {
      bodyHtml = visFactions.length ? `
        <div style="display:flex;flex-direction:column;gap:16px">
          ${visFactions.map((fac) => `
            <article class="card" id="world-entity-${escHtml(fac.id)}" style="${fac.id === targetId ? "border-color:var(--accent-ember-bright);box-shadow:0 0 0 2px rgba(224,107,45,0.28)" : ""}">
              <div class="badge-row">${renderGameBadges(fac)}</div>
              <h2 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin:8px 0 4px">${escMd(fac.name)}</h2>
              ${fac.headquarters ? `<div style="font-size:0.86rem;color:var(--text-muted);margin-bottom:10px"><strong>Seat / Headquarters:</strong> ${escMd(fac.headquarters)}</div>` : ""}
              ${fac.philosophy ? `<div class="reader-summary">${escMd(fac.philosophy)}</div>` : ""}
              <div class="prose-block">${(fac.history || []).map((p) => `<p>${escMd(p)}</p>`).join("")}</div>
              ${fac.leaders && fac.leaders.length ? `<div style="margin-top:14px"><div class="section-kicker">Sovereigns, Founders &amp; Leaders</div>${renderFigureChips(fac.leaders)}</div>` : ""}
              ${fac.key_items && fac.key_items.length ? `<div style="margin-top:12px"><div class="section-kicker">Covenant Relics &amp; Regalia</div>${renderItemChips(fac.key_items, (fac.games || [])[0])}</div>` : ""}
            </article>
          `).join("")}
        </div>
      ` : `<div class="empty-state">No Covenants or Kingdoms match the active Game / Release filter.</div>`;
    } else if (activeTab === "regions") {
      bodyHtml = visRegions.length ? `
        <div style="display:flex;flex-direction:column;gap:16px">
          ${visRegions.map((reg) => {
            const regMedia = getMedia("places", reg.id);
            const firstVista = regMedia[0] || null;
            const vistaHtml = firstVista ? `
              <div class="region-vista-wrap" data-media-switcher="places" data-entity-id="${escHtml(reg.id)}">
                <button type="button" class="region-vista-trigger" data-lightbox-section="places" data-lightbox-id="${escHtml(reg.id)}" data-lightbox-index="0" aria-label="Inspect full vista: ${escHtml(firstVista.alt || reg.name)}">
                  <img class="region-vista-img" src="${escHtml(firstVista.file)}" alt="${escHtml(firstVista.alt || reg.name)}" loading="lazy" decoding="async" style="object-position:${safeObjectPosition(firstVista.position, "50% 45%")}"${mediaDimsAttrs(firstVista)}>
                  <span class="region-vista-vignette" aria-hidden="true"></span>
                  <span class="region-vista-badge">
                    <span class="region-vista-caption">${escHtml(firstVista.label || firstVista.caption || reg.name)}</span>
                    <span class="region-vista-expand" aria-hidden="true">&#10530;</span>
                  </span>
                </button>
                ${regMedia.length > 1 ? `
                  <div class="region-vista-pills" role="group" aria-label="Switch region vista">
                    ${regMedia.map((im, idx) => `
                      <button type="button" class="region-vista-pill${idx === 0 ? " is-active" : ""}" data-switch-media-index="${idx}" aria-pressed="${idx === 0 ? "true" : "false"}">${escHtml(im.label || `View ${idx + 1}`)}</button>
                    `).join("")}
                  </div>
                ` : ""}
              </div>
            ` : "";
            return `
              <article class="card${firstVista ? " has-vista" : ""}" id="world-entity-${escHtml(reg.id)}" style="${reg.id === targetId ? "border-color:var(--accent-ember-bright);box-shadow:0 0 0 2px rgba(224,107,45,0.28)" : ""}">
                ${vistaHtml}
                <div class="badge-row">${renderGameBadges(reg)}</div>
                <h2 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin:8px 0 4px">${escMd(reg.name)}</h2>
                ${reg.era_character ? `<div style="font-size:0.88rem;color:var(--accent-gold);margin-bottom:10px">${escMd(reg.era_character)}</div>` : ""}
                <div class="prose-block">${(reg.overview || []).map((p) => `<p>${escMd(p)}</p>`).join("")}</div>
                ${reg.subregions && reg.subregions.length ? `
                  <div style="margin-top:14px">
                    <div class="section-kicker">Subregions &amp; Landmarks (${reg.subregions.length})</div>
                    <div class="citations-grid">
                      ${reg.subregions.map((sr) => `
                        <div class="citation-card">
                          <strong style="color:var(--accent-gold-bright)">${escMd(sr.name)}</strong>
                          <p class="citation-insight">${escMd(sr.lore)}</p>
                        </div>
                      `).join("")}
                    </div>
                  </div>
                ` : ""}
                ${reg.key_bosses_and_npcs && reg.key_bosses_and_npcs.length ? `<div style="margin-top:14px"><div class="section-kicker">Key Bosses &amp; Residents</div>${renderFigureChips(reg.key_bosses_and_npcs)}</div>` : ""}
              </article>
            `;
          }).join("")}
        </div>
      ` : `<div class="empty-state">No Regions match the active Game / Release filter.</div>`;
    } else if (activeTab === "gazetteer") {
      const gType = state.gazetteerType;
      const gList = gType === "places" ? visPlaces : (gType === "npcs" ? visNpcs : visBonfires);
      const qFold = foldText(state.gazetteerSearch);
      const gFiltered = gList.filter((row) => !qFold || foldText(`${row.name} ${row.region || ""}`).includes(qFold));

      bodyHtml = `
        <div class="filter-toolbar">
          <input type="search" id="gaz-filter-input" class="search-input" placeholder="Filter FMG gazetteer entries…" value="${escHtml(state.gazetteerSearch)}" aria-label="Filter gazetteer">
          <div class="pill-tabs">
            <button type="button" class="pill-tab ${gType === "bonfires" ? "is-active" : ""}" data-gaz-type="bonfires">Bonfires (${visBonfires.length})</button>
            <button type="button" class="pill-tab ${gType === "places" ? "is-active" : ""}" data-gaz-type="places">PlaceName.fmg (${visPlaces.length})</button>
            <button type="button" class="pill-tab ${gType === "npcs" ? "is-active" : ""}" data-gaz-type="npcs">NpcName.fmg (${visNpcs.length})</button>
          </div>
        </div>
        <div class="matrix-table-wrap">
          <table class="matrix-table">
            <thead>
              <tr><th>Game</th><th>FMG ID</th><th>Verbatim Name</th><th>Release / Region</th></tr>
            </thead>
            <tbody>
              ${gFiltered.slice(0, 350).map((row) => `
                <tr>
                  <td>${renderGameBadges(row, false)}</td>
                  <td><span class="badge badge-fmg">${row.fmg_id !== null && row.fmg_id !== undefined ? "#" + escHtml(row.fmg_id) : "—"}</span></td>
                  <td><strong style="color:var(--text-primary)">${escMd(row.name)}</strong></td>
                  <td>${escHtml(row.region || row.dlc || "Base Game")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      // Cosmic Forces & Lord Souls
      bodyHtml = visForces.length ? `
        <div style="display:flex;flex-direction:column;gap:16px">
          ${visForces.map((frc) => `
            <article class="card" id="world-entity-${escHtml(frc.id)}" style="${frc.id === targetId ? "border-color:var(--accent-ember-bright);box-shadow:0 0 0 2px rgba(224,107,45,0.28)" : ""}">
              <div class="badge-row">${renderGameBadges(frc)}</div>
              <h2 style="font-family:var(--font-display);color:var(--accent-gold-bright);margin:8px 0 4px">${escMd(frc.name)}</h2>
              <div style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:12px">
                ${frc.domain ? `<strong>Domain:</strong> ${escMd(frc.domain)}` : ""}
                ${frc.symbol_or_medium ? ` · <strong>Medium:</strong> ${escMd(frc.symbol_or_medium)}` : ""}
              </div>
              <div class="prose-block">${(frc.lore || []).map((p) => `<p>${escMd(p)}</p>`).join("")}</div>
              ${frc.champions_and_vassals && frc.champions_and_vassals.length ? `<div style="margin-top:14px"><div class="section-kicker">Bearers, Champions &amp; Vessels</div>${renderFigureChips(frc.champions_and_vassals)}</div>` : ""}
              ${frc.sacred_relics && frc.sacred_relics.length ? `<div style="margin-top:12px"><div class="section-kicker">Sacred Relics &amp; Manifestations</div>${renderItemChips(frc.sacred_relics, (frc.games || [])[0])}</div>` : ""}
              ${frc.citations.length ? `<details><summary>Sources (${frc.citations.length})</summary>
                <div class="citations-grid">${frc.citations.map(renderCitationCardHtml).join("")}</div></details>` : ""}
            </article>
          `).join("")}
        </div>
      ` : `<div class="empty-state">No Cosmic Forces match the active Game / Release filter.</div>`;
    }

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Metaphysics, Institutions &amp; Geography</div>
        <h1 class="section-title">Cosmology, Covenants, Kingdoms &amp; Atlas of the Cycle</h1>
      </div>

      <div class="sub-tabs">
        <button type="button" class="sub-tab-btn ${activeTab === "forces" ? "is-active" : ""}" data-nav-hash="#world?tab=forces">Cosmic Forces &amp; Lord Souls (${visForces.length})</button>
        <button type="button" class="sub-tab-btn ${activeTab === "factions" ? "is-active" : ""}" data-nav-hash="#world?tab=factions">Covenants &amp; Kingdoms (${visFactions.length})</button>
        <button type="button" class="sub-tab-btn ${activeTab === "regions" ? "is-active" : ""}" data-nav-hash="#world?tab=regions">Regions &amp; Realms (${visRegions.length})</button>
        <button type="button" class="sub-tab-btn ${activeTab === "gazetteer" ? "is-active" : ""}" data-nav-hash="#world?tab=gazetteer">Bonfire &amp; FMG Gazetteer</button>
      </div>

      ${bodyHtml}
    `;

    if (targetId) {
      const targetEl = document.getElementById("world-entity-" + targetId);
      if (targetEl) targetEl.scrollIntoView({ block: "center" });
    }

    const gazInp = document.getElementById("gaz-filter-input");
    if (gazInp) {
      gazInp.addEventListener("input", (e) => {
        if (e.isComposing) return;
        state.params.q = state.gazetteerSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderViewInPlace();
        const nextInp = document.getElementById("gaz-filter-input");
        if (nextInp) {
          nextInp.focus({preventScroll:true});
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }
  }

  // --------------------------------------------------------------------------
  // View 10: #search — <20 ms Primary-Title-Weighted Global Trilogy Search
  // --------------------------------------------------------------------------
  const BENCHMARK_SUGGESTIONS = [
    "Gwyn", "Artorias", "Solaire", "Manus", "Vendrick", "Aldia", "Lucatiel",
    "Raime", "Slave Knight Gael", "Sister Friede", "Nameless King",
    "Pontiff Sulyvahn", "Patches", "Moonlight Greatsword", "Fear not, the dark"
  ];

  function renderSearch(container) {
    const query = state.params.q || "";
    const typeFilter = state.params.type || "all";
    const { results } = query ? runGlobalSearch(query, state.gameScope, state.dlcScope, typeFilter) : { results: [], elapsedMs: 0 };

    container.innerHTML = `
      <div class="section-header">
        <div class="section-kicker">Search the archive</div>
        <h1 class="section-title">Search Dark Souls I–III</h1>
        <p class="section-subtitle">Search ${SEARCH_DOCS.length.toLocaleString()} entries, including the expansions. Use the game and release filters to narrow results.</p>
      </div>

      <div class="filter-toolbar" style="flex-direction:column;align-items:stretch;gap:12px">
        <div style="display:flex;gap:10px;align-items:center">
          <input type="search" id="global-search-input" class="search-input" style="font-size:1.02rem;padding:11px 15px" placeholder="Search any character, boss, item, spell, ring, covenant, mystery, or verbatim quote…" value="${escHtml(query)}" aria-label="Global Trilogy Search">
          <span class="badge badge-fmg" aria-live="polite" id="search-latency-badge">${query ? results.length.toLocaleString() + " hits" : ""}</span>
        </div>

        <div class="pill-tabs">
          ${[
            ["all", "All Types"],
            ["character", "Characters"],
            ["item", "Items & Spells"],
            ["dialogue", "Dialogue & Quotes"],
            ["story", "Chronicle"],
            ["mystery", "Mysteries"],
            ["ending", "Endings"],
            ["world", "World & Covenants"]
          ].map(([val, lbl]) => `
            <button type="button" class="pill-tab ${typeFilter === val ? "is-active" : ""}" data-search-type="${val}">${escHtml(lbl)}</button>
          `).join("")}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <span class="scope-label">TRY:</span>
          ${BENCHMARK_SUGGESTIONS.map((s) => `<button type="button" class="entity-chip" data-try-query="${escHtml(s)}">${escHtml(s)}</button>`).join("")}
        </div>
      </div>

      <div id="search-results-region">
        ${renderSearchResultsListHtml(query, results)}
      </div>
    `;

    const sInp = document.getElementById("global-search-input");
    if (sInp) {
      if (!query) sInp.focus({preventScroll:true});
      sInp.addEventListener("input", (e) => {
        const val = e.target.value;
        state.params.q = val;
        delete state.params.limit;
        saveRoute();
        const { results: liveRes } = val ? runGlobalSearch(val, state.gameScope, state.dlcScope, state.params.type || "all") : { results: [], elapsedMs: 0 };
        const reg = document.getElementById("search-results-region");
        if (reg) reg.innerHTML = renderSearchResultsListHtml(val, liveRes);
        const badge = document.getElementById("search-latency-badge");
        if (badge) badge.textContent = val ? `${liveRes.length.toLocaleString()} hits` : "";
      });
    }
  }

  function extractMatchingSnippet(doc, query) {
    if (query && ["story","mystery"].includes(doc.type)) {
      const parts = doc.rec.narrative || doc.rec.synthesis;
      const hit = parts?.find(text => foldText(text).includes(foldText(query)));
      if (hit) {
        const pos = Math.max(0, foldText(hit).indexOf(foldText(query)) - 45);
        return (pos ? "…" : "") + hit.slice(pos, pos + 186) + (pos + 186 < hit.length ? "…" : "");
      }
    }
    if (doc.type === "dialogue" && doc.rawLines && query) {
      const qf = foldText(query);
      const hitLine = doc.rawLines.find((ln) => foldText(ln).includes(qf));
      if (hitLine) return hitLine;
    }
    return doc.excerpt || "";
  }

  function renderSearchResultsListHtml(query, results) {
    if (!query.trim()) {
      return `<div class="empty-state">Enter a name, relic, place, or verbatim quote above — or click any suggested query pill.</div>`;
    }
    if (!results.length) {
      return `<div class="empty-state">No records matched \u201c${escHtml(query)}\u201d inside the active Game / Release filter. Try switching <strong>Game Scope</strong> to <strong>All Trilogy</strong>.</div>`;
    }
    return `
      <div class="cards-grid">
        ${results.slice(0, resultLimit(80)).map(({ doc }) => {
          const snippet = extractMatchingSnippet(doc, query);
          const gameForFmg = (doc.games && doc.games[0]) || "Dark Souls";
          let hash = doc.href;
          if (doc.type === "dialogue") {
            const hit = doc.rec.sections.flatMap(sec => sec.lines).find(line => foldText(line.text).includes(foldText(query)));
            if (hit) hash += `&line=${hit.fmg_id}`;
          }
          return `
            <a class="item-card search-result-card" data-result-type="${escHtml(doc.type)}" data-result-id="${escHtml(doc.id)}" href="${escHtml(hash)}">
              <div class="badge-row">
                ${renderGameBadges(doc)}
                <span class="badge badge-cat">${escHtml(doc.typeLabel)}</span>
              </div>
              <h3 class="item-card-title">${escMd(doc.title)}</h3>
              ${doc.subtitle ? `<div style="font-size:0.77rem;color:var(--text-muted)">${escMd(doc.subtitle)}</div>` : ""}
              <p class="item-card-excerpt">${formatFmgText(snippet, gameForFmg)}</p>
            </a>
          `;
        }).join("")}
      </div>${moreResults(results.length, 80)}
    `;
  }

  // --------------------------------------------------------------------------
  // Hash Router, Event Delegation & Global Keyboard Shortcuts
  // --------------------------------------------------------------------------
  const VALID_ROUTES = new Set([
    "overview", "story", "mysteries", "characters", "lineage",
    "endings", "dialogue", "items", "world", "search"
  ]);

  function parseHash(hash = location.hash) {
    const [route, ...rest] = hash.replace(/^#/, "").split("?");
    const params = Object.fromEntries(new URLSearchParams(rest.join("?")));
    return { route: VALID_ROUTES.has(route) ? route : "overview", params };
  }

  function resultLimit(initial) {
    return Math.min(20000, Math.max(initial, parseInt(state.params.limit, 10) || initial));
  }

  function moreResults(total, amount) {
    const shown = resultLimit(amount);
    return shown < total ? `<button type="button" class="btn" data-more="${shown + amount}">
      Show more · ${shown} of ${total}</button>` : "";
  }

  function urlFor(route, params) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value == null || value === "" || (value === "all" && ["game","dlc","type","cat","edition"].includes(key))) continue;
      query.set(key, value);
    }
    return "#" + route + (query.size ? "?" + query.toString().replace(/\+/g,"%20") : "");
  }

  function saveRoute() {
    const params = state.params;
    params.game = state.gameScope;
    params.dlc = state.dlcScope;
    const url = urlFor(state.route, params);
    if (url !== location.hash) history.replaceState(history.state, "", url);
    const name = !drawerEl.hidden ? document.getElementById("drawer-title") :
      state.route === "world" && params.id ? document.getElementById("world-entity-" + params.id)?.querySelector("h2") :
      document.querySelector("#app-main .reader-title, #app-main h1");
    const detail = state.route === "search" && params.q ? `Search “${params.q}”` :
      name?.textContent.replace(name.querySelector(".ar-source")?.textContent || "", "").trim();
    document.title = detail && detail !== "The First Flame Codex"
      ? `${detail} · The First Flame Codex` : "The First Flame Codex · Dark Souls I–III";
  }

  function returnPoint(opener) {
    const trigger = opener?.closest("a,button,[role=link]");
    const controls = document.querySelectorAll("#app-main a,#app-main button,#app-main [role=link]");
    return { y:window.scrollY, index:Array.from(controls).indexOf(trigger), marker:trigger?.dataset.sourceId,
      rail:document.querySelector(".sidebar-rail")?.scrollTop || 0 };
  }

  function navigate(hash, opener = document.activeElement) {
    const {route, params} = parseHash(hash);
    // Exact citations can cross a game or release boundary. Never silently
    // replace their target with the first available entry under that filter.
    const exact = opener?.closest(".citation-card") || params.line || params.item || params.loading;
    if (!exact) {
      params.game ??= state.gameScope;
      params.dlc ??= state.dlcScope;
    }
    if (route === "items" && state.route === "items") {
      for (const key of ["cat", "limit", "game", "dlc", "q", "edition"]) params[key] ??= state.params[key];
    }
    if (route === "dialogue" && state.route === "dialogue") {
      params.edition ??= state.params.edition;
    }
    if (route === "characters" && state.route === "characters" && opener?.closest(".sidebar-rail,.sub-tabs")) {
      params.q = state.params.q;
      params.cat = state.params.cat;
    }
    const next = urlFor(route,params);
    if (next === location.hash) {
      toggleMenu(false);
      document.querySelector(".reader-card")?.scrollIntoView();
      return;
    }
    const oldURL = location.href;
    history.replaceState({...history.state, dsPosition:returnPoint(opener)}, "", location.href);
    history.pushState({sourceReturn:!!(params.item || params.loading)}, "", next);
    window.dispatchEvent(new HashChangeEvent("hashchange", {oldURL, newURL:location.href}));
  }

  const menu = document.getElementById("menu-button");
  const header = document.getElementById("site-header");
  const compact = matchMedia("(max-width: 1040px)");

  function toggleMenu(open) {
    header.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
    if (!open) header.scrollTop = 0;
  }

  function adaptLayout() {
    toggleMenu(false);
    document.querySelectorAll(".contents,.choice-list").forEach(el => el.open = !compact.matches);
  }
  compact.addEventListener("change", adaptLayout);
  menu.addEventListener("click", () => toggleMenu(!header.classList.contains("menu-open")));

  function renderViewInPlace() {
    renderCurrentRoute();
    saveRoute();
  }

  function finishView(main) {
    for (const list of main.querySelectorAll(".sidebar-rail,.filter-toolbar .pill-tabs")) {
      const nav = list.classList.contains("sidebar-rail");
      const details = document.createElement("details");
      details.className = nav ? "contents" : "choice-list";
      details.open = !compact.matches;
      const summary = document.createElement("summary");
      summary.textContent = nav ? (state.route === "story" ? "Contents" : list.getAttribute("aria-label"))
        : "Filter · " + (list.querySelector(".is-active")?.textContent || "All");
      list.before(details);
      details.append(summary, list);
    }
    for (const group of main.querySelectorAll(".matrix-table-wrap")) {
      group.tabIndex = 0;
      group.setAttribute("role","region");
      group.setAttribute("aria-label","Scrollable table");
      if (group.scrollWidth > group.clientWidth) group.insertAdjacentHTML("beforebegin",
        '<p class="table-hint">Scroll sideways to see all columns →</p>');
    }
    for (const button of main.querySelectorAll(".pill-tab,.sub-tab-btn")) {
      button.setAttribute("aria-pressed",String(button.classList.contains("is-active")));
    }
    for (const el of document.querySelectorAll(".primary-nav .nav-link")) {
      if (el.classList.contains("is-active")) el.setAttribute("aria-current","page");
      else el.removeAttribute("aria-current");
    }
  }

  function renderCurrentRoute() {
    const main = document.getElementById("app-main");
    if (!main) return;

    document.querySelectorAll("#primary-nav .nav-link").forEach((a) => {
      a.classList.toggle("is-active", a.dataset.route === state.route);
    });

    updateScopeBarUI();

    switch (state.route) {
      case "story": renderStory(main); break;
      case "mysteries": renderMysteries(main); break;
      case "characters": renderCharacters(main); break;
      case "lineage": renderLineage(main); break;
      case "endings": renderEndings(main); break;
      case "dialogue": renderDialogue(main); break;
      case "items": renderItems(main); break;
      case "world": renderWorld(main); break;
      case "search": renderSearch(main); break;
      default: renderOverview(main); break;
    }
    finishView(main);
  }

  history.scrollRestoration = "manual";
  function onHashChange() {
    toggleMenu(false);
    if (mediaLightboxEl && mediaLightboxEl.open) mediaLightboxEl.close();
    if (!drawerEl.hidden) hideDrawer();
    const {route, params} = parseHash();
    const directEnding = route === "endings" && params.id;
    state.route = route;
    state.params = params;
    state.gameScope = Object.hasOwn(DLC_OPTIONS_BY_GAME, params.game) ? params.game : "all";
    state.dlcScope = params.dlc || "all";
    state.charSearch = state.itemSearch = state.dialogueSearch = state.gazetteerSearch = params.q || "";
    state.charCategory = state.itemCategory = params.cat || "all";
    state.gazetteerType = params.list || "bonfires";
    state.itemRenderLimit = resultLimit(120);
    const position = history.state?.dsPosition;
    renderViewInPlace();
    if (!drawerEl.hidden) return;
    const main = document.getElementById("app-main");
    const target = main.querySelector(".cited-line") ||
      (directEnding ? main.querySelector("[data-archive-ending]") : null);
    if (!position && !target && !(route === "world" && params.id)) window.scrollTo({top:0,behavior:"instant"});
    const current = location.hash;
    // The reader decorates headings and transcript rows on the next frame.
    // Restore position once, after those controls have acquired their height.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (location.hash !== current || !drawerEl.hidden || main.classList.contains("ar-hidden")) return;
      if (route === "dialogue" || (route === "world" && params.id)) saveRoute();
      if (position) {
        const controls = main.querySelectorAll("a, button, [role=link]");
        let focus = controls[position.index];
        if (position.marker) focus = Array.from(main.querySelectorAll("[data-source-id]")).find(c => c.dataset.sourceId === position.marker && c === focus) ||
          Array.from(main.querySelectorAll("[data-source-id]")).find(c => c.dataset.sourceId === position.marker);
        focus?.closest("details")?.setAttribute("open","");
        focus?.focus({preventScroll:true});
        const rail = main.querySelector(".sidebar-rail");
        if (rail) rail.scrollTop = position.rail;
        window.scrollTo({top:position.y,behavior:"instant"});
      } else if (target) {
        target.tabIndex = -1;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:"start",behavior:"instant"});
      }
    }));
  }

  // Global Event Delegation
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const switchMediaBtn = target.closest("[data-switch-media-index]");
    if (switchMediaBtn) {
      const switcher = switchMediaBtn.closest("[data-media-switcher]");
      if (switcher) {
        switchMediaInPlace(switcher, Number(switchMediaBtn.dataset.switchMediaIndex));
      }
      return;
    }
    const lbTrigger = target.closest("[data-lightbox-section][data-lightbox-id]");
    if (lbTrigger) {
      const section = lbTrigger.dataset.lightboxSection;
      const id = lbTrigger.dataset.lightboxId;
      const idx = parseInt(lbTrigger.dataset.lightboxIndex, 10) || 0;
      openMediaLightbox(section, id, idx, lbTrigger);
      return;
    }
    const link = target.closest('a[href^="#"]');
    if (link && !target.closest("dialog") && VALID_ROUTES.has(link.hash.slice(1).split("?")[0])) {
      e.preventDefault();
      navigate(link.hash,link);
      return;
    }
    if (target.closest("[data-evidence]")) {
      const index = Number(target.closest("[data-evidence]").dataset.evidence);
      const sources = document.getElementById("sources");
      const card = sources.querySelectorAll(".citation-card")[index - 1] || sources;
      card.focus({preventScroll:true});
      card.scrollIntoView({block:"start"});
      return;
    }
    const more = target.closest("[data-more]");
    if (more) {
      const prior = more.parentElement.querySelectorAll(".search-result-card,.dialogue-line-text").length;
      state.params.limit = Number(more.dataset.more);
      renderViewInPlace();
      const next = document.querySelectorAll("#app-main .search-result-card,#app-main .reader-card .card .entity-chip")[prior];
      next?.focus({preventScroll:true});
      return;
    }
    const gameBtn = target.closest("[data-game-scope]");
    if (gameBtn) {
      state.gameScope = gameBtn.dataset.gameScope;
      resetScope();
      return;
    }
    const open = target.closest("[data-open-item]");
    if (open) {
      navigate(urlFor("items",{item:open.dataset.openItem,compare:open.dataset.openCompare}),open);
      return;
    }
    const variant = target.closest("[data-switch-item],[data-toggle-compare]");
    if (variant) {
      state.params.item = variant.dataset.switchItem || variant.dataset.toggleCompare;
      state.params.compare = (variant.dataset.toggleCompare ? !state.drawerCompareAll : state.drawerCompareAll) ? "1" : "";
      openItemDrawer(state.params.item, state.params.compare === "1");
      saveRoute();
      const selector = variant.dataset.toggleCompare ? "[data-toggle-compare]" : "[data-switch-item].is-active";
      drawerEl.querySelector(selector)?.focus();
      return;
    }
    if (target.closest("#copy-source")) {
      copyLink(target.closest("#copy-source"));
      return;
    }
    if (target === drawerBackdropEl || target.closest("#drawer-close-btn")) {
      closeDrawer();
      return;
    }
    const nav = target.closest("[data-nav-hash]");
    if (nav) {
      navigate(nav.dataset.navHash,nav);
      return;
    }

    const charCatBtn = e.target.closest("[data-char-cat]");
    if (charCatBtn) {
      state.params.cat = state.charCategory = charCatBtn.dataset.charCat;
      renderViewInPlace();
      return;
    }

    const itemCatBtn = e.target.closest("[data-item-cat]");
    if (itemCatBtn) {
      state.itemCategory = itemCatBtn.dataset.itemCat;
      state.params.cat = state.itemCategory;
      state.itemRenderLimit = 120;
      delete state.params.limit;
      renderViewInPlace();
      return;
    }

    const gazTypeBtn = e.target.closest("[data-gaz-type]");
    if (gazTypeBtn) {
      state.params.list = state.gazetteerType = gazTypeBtn.dataset.gazType;
      renderViewInPlace();
      return;
    }

    const searchTypeBtn = e.target.closest("[data-search-type]");
    if (searchTypeBtn) {
      state.params.type = searchTypeBtn.dataset.searchType;
      delete state.params.limit;
      renderViewInPlace();
      return;
    }

    const tryQueryBtn = e.target.closest("[data-try-query]");
    if (tryQueryBtn) {
      const q = tryQueryBtn.dataset.tryQuery;
      navigate(`#search?q=${encodeURIComponent(q)}`, tryQueryBtn);
      return;
    }

    if (e.target.closest("#quick-search-trigger")) {
      if (state.route === "search") {
        toggleMenu(false);
        document.getElementById("global-search-input")?.focus();
      } else {
        navigate("#search");
      }
    }
  });

  document.addEventListener("change", e => {
    if (e.target.id !== "edition") return;
    state.params.edition = e.target.value;
    for (const key of ["line", "end", "at", "limit", "cat"]) delete state.params[key];
    state.itemRenderLimit = 120;
    state.itemCategory = "all";
    renderViewInPlace();
    document.getElementById("edition")?.focus({preventScroll:true});
  });

  document.getElementById("global-dlc-filter")?.addEventListener("change", (e) => {
    state.dlcScope = e.target.value;
    resetScope();
  });
  function resetScope() {
    state.itemRenderLimit = 120;
    delete state.params.limit;
    delete state.params.line;
    delete state.params.end;
    delete state.params.at;
    if (state.route === "items") {
      delete state.params.cat;
      state.itemCategory = "all";
    }
    syncDlcDropdownOptions();
    renderViewInPlace();
    toggleMenu(false);
    window.scrollTo({top:0, behavior:"instant"});
  }

  async function copyLink(button) {
    try {
      await navigator.clipboard.writeText(location.href);
      button.textContent = "Link copied";
      setTimeout(() => { button.textContent = "Copy source link"; }, 1800);
    } catch {
      window.prompt("Copy source link",location.href);
    }
  }

  document.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") {
      if (document.body.classList.contains("inspecting")) closeDrawer();
      else if (header.classList.contains("menu-open")) {
        toggleMenu(false);
        menu.focus();
      }
      return;
    }
    if (document.body.classList.contains("inspecting")) {
      if (e.key === "Tab") {
        const controls = [...drawerEl.querySelectorAll('button:not([disabled]),a[href],[tabindex="0"],input,select,textarea')]
          .filter(el => el.getClientRects().length);
        if (controls.length && document.activeElement === (e.shiftKey ? controls[0] : controls.at(-1))) {
          e.preventDefault();
          (e.shiftKey ? controls.at(-1) : controls[0]).focus();
        }
      }
      return;
    }
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const inInput = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (state.route !== "search") {
        navigate("#search");
      } else {
        toggleMenu(false);
        document.getElementById("global-search-input")?.focus();
      }
      return;
    }
    if (!inInput && e.key === "/") {
      e.preventDefault();
      if (state.route !== "search") {
        navigate("#search");
      } else {
        toggleMenu(false);
        document.getElementById("global-search-input")?.focus();
      }
    }
  });

  window.addEventListener("hashchange", onHashChange);
  onHashChange();
})();
